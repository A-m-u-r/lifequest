import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { Button } from "@repo/ui/atoms/button";
import { Chip } from "@repo/ui/atoms/chip";
import { Icon } from "@repo/ui/atoms/icon";
import { spheresQuery, templatesQuery } from "@/entities/catalog";
import {
  readOnboardingDraft,
  saveOnboardingDraft,
} from "@/features/onboarding-draft";
import { destinationLink } from "@/shared/lib/navigation";
import { QueryState } from "@/shared/ui/query-state";
import { ScreenHeading } from "@/shared/ui/screen";
import { QuestSuggestions, RewardExample } from "../QuestSuggestions";
import { OnboardingBack } from "../OnboardingBack";
import css from "../Onboarding.module.css";

/** Выбор жизненных сфер для стартовых квестов. */
export default function SetupSpheresPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect");
  const heroLink = destinationLink("/onboarding/select-hero", redirect);
  const catalog = useQuery(spheresQuery);
  const templates = useQuery(templatesQuery);
  const [selected, setSelected] = useState(() =>
    readOnboardingDraft("spheres"),
  );
  if (!readOnboardingDraft("hero").length)
    return <Navigate replace to={heroLink} />;

  return (
    <main className={css.page}>
      <OnboardingBack
        to={heroLink}
        onBack={() => saveOnboardingDraft("spheres", selected)}
      />
      <ScreenHeading
        title="С чего начнём сегодня?"
        description="Отметь важные сферы, и мы сразу подберём первые квесты."
      />
      <QueryState query={catalog}>
        {(spheres) => {
          const available = spheres
            .filter(({ id }) => selected.includes(id))
            .map(({ id }) => id);
          return (
            <>
              <div className={css.chips} aria-label="Жизненные сферы">
                {spheres.map(({ id, name, icon }) => (
                  <Chip
                    size="md"
                    variant="outline"
                    tone={selected.includes(id) ? "primary" : "neutral"}
                    key={id}
                    data-testid={`onboarding-sphere-chip-${id}`}
                    selected={selected.includes(id)}
                    aria-pressed={selected.includes(id)}
                    onClick={() =>
                      setSelected((previous) =>
                        previous.includes(id)
                          ? previous.filter((item) => item !== id)
                          : [...previous, id],
                      )
                    }
                  >
                    <Icon name={icon} size={16} />
                    {name}
                  </Chip>
                ))}
              </div>
              {!spheres.length && <p role="status">Сферы пока недоступны.</p>}
              {templates.data && available.length > 0 && (
                <QuestSuggestions
                  quests={templates.data.filter(({ sphereId }) =>
                    available.includes(sphereId),
                  )}
                />
              )}
              <RewardExample />
              <footer className={css.footer}>
                <Button
                  variant="success"
                  fullWidth
                  size="lg"
                  className={css.next}
                  disabled={!available.length}
                  data-testid="onboarding-spheres-next"
                  onClick={() => {
                    saveOnboardingDraft("spheres", available);
                    navigate(
                      destinationLink("/onboarding/first-quests", redirect),
                    );
                  }}
                >
                  Выбрать первые квесты
                </Button>
              </footer>
            </>
          );
        }}
      </QueryState>
    </main>
  );
}

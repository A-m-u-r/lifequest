import { useQuery } from "@tanstack/react-query";
import { heroQuery } from "@/entities/hero";
import { QueryState } from "@/shared/ui/query-state";
import { Screen, ScreenHeading } from "@/shared/ui/screen";
import { HeroProfile } from "@/widgets/hero-profile";

/** Профиль текущего спутника. */
export default function HeroPage() {
  const profile = useQuery(heroQuery);
  return (
    <Screen>
      <ScreenHeading title="Мой герой" />
      <QueryState query={profile}>
        {(hero) => <HeroProfile hero={hero} />}
      </QueryState>
    </Screen>
  );
}

import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import type { Completion } from "@/shared/api";
import { AchievementBadge } from "./AchievementBadge";
import css from "./CompletionModal.module.css";

const plurals = new Intl.PluralRules("ru");

function coinsLabel(value: number) {
  switch (plurals.select(value)) {
    case "one":
      return "монета";
    case "few":
      return "монеты";
    default:
      return "монет";
  }
}

/** Показывает полученную от API награду и завершение дня. */
export function CompletionModal({
  result,
  showModal,
  dismiss,
}: {
  result?: Completion;
  showModal?: "level" | "day";
  dismiss: () => void;
}) {
  const bonus = showModal === "level" ? result?.levelUp : undefined;
  const remaining = result?.coinsToReward;
  const title = bonus
    ? `Новый уровень · ${bonus.level}`
    : "Все дела на сегодня выполнены";
  return (
    <Modal
      className={css.dialog}
      data-testid={`completion-${showModal}-modal`}
      isOpen={Boolean(showModal && result)}
      onClose={dismiss}
      aria-label={title}
    >
      {showModal && result && (
        <>
          <Modal.Body className={css.body}>
            <AchievementBadge variant={showModal} />
            <h2>{title}</h2>
            <p className={css.caption}>
              {bonus
                ? `За квест «${result.task.title}»`
                : `${result.hero.name} гордится тобой!`}
            </p>
            {bonus && (
              <div className={css.rewards}>
                <strong>
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      d="M14 2 4 14h7l-1 8 10-13h-7Z"
                      fill="#4977ff"
                      stroke="#2655e6"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                  </svg>
                  +{bonus.xp} XP
                </strong>
                <strong>
                  <Icon name="lq-coin" size={24} />+{bonus.coins}{" "}
                  {coinsLabel(bonus.coins)}
                </strong>
              </div>
            )}
            {remaining !== undefined && (
              <p className={css.hint}>
                {remaining > 0 ? (
                  <>
                    До награды{" "}
                    {plurals.select(remaining) === "one"
                      ? "осталась"
                      : "осталось"}{" "}
                    <b>
                      {remaining} {coinsLabel(remaining)}
                    </b>
                  </>
                ) : (
                  "Закреплённая награда уже доступна."
                )}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer className={css.footer}>
            <Button
              fullWidth
              size="lg"
              onClick={dismiss}
              data-testid="completion-continue"
            >
              Продолжить
            </Button>
          </Modal.Footer>
        </>
      )}
    </Modal>
  );
}

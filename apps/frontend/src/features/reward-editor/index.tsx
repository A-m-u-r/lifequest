import { useMatch, useNavigate } from "react-router";
import type { ReactNode } from "react";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { Icon } from "@repo/ui/atoms/icon";
import { Button } from "@repo/ui/atoms/button";
import type { RewardInput } from "@/entities/reward";
import { RewardForm } from "./ui/RewardForm";
import css from "./reward-editor.module.css";

interface AddRewardButtonProps {
  /** Текст на кнопке в не-иконочном режиме (например, в пустом состоянии). */
  children?: ReactNode;
  className?: string;
  initial?: Pick<RewardInput, "title" | "icon" | "cost">;
}

/** Кнопка и модалка создания личной награды. */
export function AddRewardButton({
  children,
  className,
  initial,
}: AddRewardButtonProps) {
  const dialog = useDisclosure();
  const navigate = useNavigate();
  const direct = Boolean(useMatch("/rewards/new")) && !initial;
  const isOpen = direct || dialog.isOpen;
  const onOpen = dialog.onOpen;
  const onClose = direct
    ? () => navigate("/rewards", { replace: true })
    : dialog.onClose;
  return (
    <>
      <Button
        size="sm"
        variant={initial ? "secondary" : "primary"}
        className={className}
        onClick={onOpen}
        data-testid={initial ? undefined : "reward-create-button"}
        disableRipple
      >
        {!initial && <Icon name="plus" />}
        {children ?? "Новая награда"}
      </Button>
      <Modal
        title="Новая награда"
        sub="Чем ты порадуешь себя за выполненные дела."
        isOpen={isOpen}
        onClose={onClose}
        className={css.dialog}
        data-testid="reward-dialog"
      >
        <Modal.Body className={css.body}>
          {isOpen && <RewardForm initial={initial} onSaved={onClose} />}
        </Modal.Body>
      </Modal>
    </>
  );
}

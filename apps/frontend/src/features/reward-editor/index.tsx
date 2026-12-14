import type { ReactNode } from "react";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import { Icon } from "@repo/ui/atoms/icon";
import { Button } from "@repo/ui/atoms/button";
import { RewardForm } from "./ui/RewardForm";
import css from "./reward-editor.module.css";

interface AddRewardButtonProps {
  /** Текст на кнопке в не-иконочном режиме (например, в пустом состоянии). */
  children?: ReactNode;
  className?: string;
}

/** Кнопка и модалка создания личной награды. */
export function AddRewardButton({ children, className }: AddRewardButtonProps) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  return (
    <>
      <Button
        size="sm"
        className={className}
        onClick={onOpen}
        data-testid="reward-create-button"
        disableRipple
      >
        <Icon name="plus" />
        {children ?? "Новая награда"}
      </Button>
      <Modal
        title="Новая награда"
        sub="Чем ты поратуешь себя за выполненные дела."
        isOpen={isOpen}
        onClose={onClose}
        className={css.dialog}
        data-testid="reward-dialog"
      >
        <Modal.Body className={css.body}>
          {isOpen && <RewardForm onSaved={onClose} />}
        </Modal.Body>
      </Modal>
    </>
  );
}

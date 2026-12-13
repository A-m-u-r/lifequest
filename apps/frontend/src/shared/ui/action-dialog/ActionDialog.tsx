import type { ReactNode } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Modal } from "@repo/ui/organisms/modal";
import type { ModalProps } from "@repo/ui/organisms/modal";

/** Диалог подтверждения с блокировкой на время операции. */
export function ActionDialog({
  title,
  isOpen,
  onClose,
  children,
  label,
  pending,
  destructive,
  confirm,
  confirmTestId = "action-dialog-confirm",
}: Pick<ModalProps, "title" | "isOpen" | "onClose"> & {
  children: ReactNode;
  label: string;
  pending: boolean;
  destructive?: boolean;
  confirm: () => void;
  /** data-testid кнопки подтверждения; по умолчанию общий action-dialog-confirm. */
  confirmTestId?: string;
}) {
  const close = () => {
    if (!pending) onClose();
  };
  return (
    <Modal title={title} isOpen={isOpen} onClose={close}>
      <Modal.Body>{children}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" disabled={pending} onClick={close}>
          Отмена
        </Button>
        <Button
          variant={destructive ? "destructive" : "primary"}
          data-testid={confirmTestId}
          isPending={pending}
          onClick={confirm}
        >
          {label}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

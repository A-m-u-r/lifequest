import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import type { ModalProps } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import type { Task, TaskKind } from "@/shared/api";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { screenCss as css } from "@/shared/ui/screen";
import { useDeleteTask } from "../model/useTaskEditor";
import { TaskForm } from "./TaskForm";

type DialogProps = Pick<ModalProps, "isOpen" | "onClose">;

/** Модальное создание разового дела. */
export function AddTaskModal({ isOpen, onClose }: DialogProps) {
  return (
    <Modal
      title="Новое дело"
      isOpen={isOpen}
      onClose={onClose}
      data-testid="task-dialog-quest"
    >
      <Modal.Body>{isOpen && <TaskForm onSaved={onClose} />}</Modal.Body>
    </Modal>
  );
}

/** Модальное создание повторяющейся привычки. */
export function CreateHabitModal({ isOpen, onClose }: DialogProps) {
  return (
    <Modal
      title="Новая привычка"
      isOpen={isOpen}
      onClose={onClose}
      data-testid="task-dialog-habit"
    >
      <Modal.Body>
        {isOpen && <TaskForm kind="habit" onSaved={onClose} />}
      </Modal.Body>
    </Modal>
  );
}

/** Редактор существующего дела. */
export function EditTaskModal({
  task,
  isOpen,
  onClose,
}: DialogProps & { task: Task }) {
  return (
    <Modal
      title="Изменить дело"
      isOpen={isOpen}
      onClose={onClose}
      data-testid="task-dialog-edit"
    >
      <Modal.Body>
        {isOpen && <TaskForm initial={task} onSaved={onClose} />}
      </Modal.Body>
    </Modal>
  );
}

/** Подтверждение удаления с пересчётом опыта и монет. */
export function ConfirmDeleteTaskModal({
  task,
  isOpen,
  onClose,
  onDeleted,
}: DialogProps & { task: Task; onDeleted?: () => void }) {
  const remove = useDeleteTask();
  return (
    <ActionDialog
      title="Удалить дело?"
      isOpen={isOpen}
      onClose={onClose}
      label="Удалить"
      confirmTestId="task-delete-confirm"
      destructive
      pending={remove.isPending}
      confirm={() =>
        remove.mutate(task.id, {
          onSuccess: () => {
            onClose();
            onDeleted?.();
          },
        })
      }
    >
      <p>
        «{task.title}» исчезнет из списка. Начисленные за это дело XP и монеты
        пересчитаются.
      </p>
    </ActionDialog>
  );
}

/** Кнопка открытия формы создания. */
export function AddTaskButton({ kind = "quest" }: { kind?: TaskKind }) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const Dialog = kind === "habit" ? CreateHabitModal : AddTaskModal;
  return (
    <>
      <Button
        size="sm"
        onClick={onOpen}
        data-testid={`task-add-button-${kind}`}
      >
        <Icon name="plus" />
        {kind === "habit" ? "Привычка" : "Добавить"}
      </Button>
      <Dialog isOpen={isOpen} onClose={onClose} />
    </>
  );
}

/** Действия с делом из списка или карточки. */
export function TaskActions({
  task,
  onDeleted,
}: {
  task: Task;
  onDeleted?: () => void;
}) {
  const edit = useDisclosure();
  const remove = useDisclosure();
  return (
    <div className={css.actions}>
      <Button
        variant="ghost"
        size="sm"
        className={css.iconControl}
        aria-label={`Изменить: ${task.title}`}
        data-testid={`task-edit-button-${task.id}`}
        onClick={edit.onOpen}
      >
        <Icon name="pencil" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={css.iconControl}
        aria-label={`Удалить: ${task.title}`}
        data-testid={`task-delete-button-${task.id}`}
        onClick={remove.onOpen}
      >
        <Icon name="trash" />
      </Button>
      <EditTaskModal task={task} isOpen={edit.isOpen} onClose={edit.onClose} />
      <ConfirmDeleteTaskModal
        task={task}
        isOpen={remove.isOpen}
        onClose={remove.onClose}
        onDeleted={onDeleted}
      />
    </div>
  );
}

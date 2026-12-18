import type { ReactNode } from "react";
import { Icon } from "@repo/ui/atoms/icon";
import { Button } from "@repo/ui/atoms/button";
import { Modal } from "@repo/ui/organisms/modal";
import type { ModalProps } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import type { Task, TaskKind } from "@/shared/api";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { useDeleteTask } from "../model/useTaskEditor";
import { TaskForm } from "./TaskForm";
import css from "./TaskDialogs.module.css";

type DialogProps = Pick<ModalProps, "isOpen" | "onClose">;

/** Модальное создание разового дела. */
export function AddTaskModal({
  isOpen,
  onClose,
  todayOnly,
}: DialogProps & { todayOnly?: boolean }) {
  return (
    <Modal
      title={todayOnly ? "Дело на сегодня" : "Новое дело"}
      sub={
        todayOnly
          ? "Появится в сегодняшнем плане."
          : "Разовое дело на выбранную дату."
      }
      isOpen={isOpen}
      onClose={onClose}
      className={css.dialog}
      data-testid="task-dialog-quest"
    >
      <Modal.Body className={css.body}>
        {isOpen && <TaskForm compact todayOnly={todayOnly} onSaved={onClose} />}
      </Modal.Body>
    </Modal>
  );
}

/** Модальное создание повторяющейся привычки. */
export function CreateHabitModal({
  isOpen,
  onClose,
  goalId,
  sphereId,
}: DialogProps & { goalId?: string; sphereId?: string }) {
  return (
    <Modal
      title="Новая привычка"
      data-habit="true"
      sub="Будет появляться в плане на выбранные дни."
      isOpen={isOpen}
      onClose={onClose}
      className={css.dialog}
      data-testid="task-dialog-habit"
    >
      <Modal.Body className={css.body}>
        {isOpen && (
          <TaskForm
            compact
            kind="habit"
            initialGoalId={goalId}
            initialSphereId={sphereId}
            onSaved={onClose}
          />
        )}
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
      title={task.kind === "habit" ? "Изменить привычку" : "Изменить дело"}
      sub={task.kind === "habit" ? "Редактирование параметров." : undefined}
      data-habit={task.kind === "habit"}
      isOpen={isOpen}
      onClose={onClose}
      className={css.dialog}
      data-testid="task-dialog-edit"
    >
      <Modal.Body className={css.body}>
        {isOpen && <TaskForm compact initial={task} onSaved={onClose} />}
      </Modal.Body>
    </Modal>
  );
}

/** Подтверждение удаления с сохранением опыта и монет. */
export function ConfirmDeleteTaskModal({
  task,
  isOpen,
  onClose,
  onDeleted,
}: DialogProps & { task: Task; onDeleted?: () => void }) {
  const remove = useDeleteTask();
  return (
    <ActionDialog
      title={task.kind === "habit" ? "Удалить привычку?" : "Удалить дело?"}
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
        сохранятся.
      </p>
    </ActionDialog>
  );
}

/** Кнопка открытия формы создания. */
export function AddTaskButton({
  kind = "quest",
  goalId,
  sphereId,
  label,
  todayOnly,
  variant = "primary",
}: {
  kind?: TaskKind;
  goalId?: string;
  sphereId?: string;
  label?: ReactNode;
  todayOnly?: boolean;
  variant?: "primary" | "secondary";
}) {
  const { isOpen, onOpen, onClose } = useDisclosure();
  return (
    <>
      <Button
        size="sm"
        variant={variant}
        aria-label={todayOnly ? "Дело на сегодня" : undefined}
        onClick={onOpen}
        data-testid={`task-add-button-${kind}`}
      >
        <Icon name="plus" />
        {label ?? (kind === "habit" ? "Привычка" : "Добавить")}
      </Button>
      {kind === "habit" ? (
        <CreateHabitModal
          isOpen={isOpen}
          onClose={onClose}
          goalId={goalId}
          sphereId={sphereId}
        />
      ) : (
        <AddTaskModal todayOnly={todayOnly} isOpen={isOpen} onClose={onClose} />
      )}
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
        className={css.iconButton}
        aria-label={`Изменить: ${task.title}`}
        data-testid={`task-edit-button-${task.id}`}
        onClick={edit.onOpen}
      >
        <Icon name="pencil" />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={css.iconButton}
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

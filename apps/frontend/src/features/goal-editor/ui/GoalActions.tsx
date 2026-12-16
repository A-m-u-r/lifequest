import { useRef, useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Icon } from "@repo/ui/atoms/icon";
import { Modal } from "@repo/ui/organisms/modal";
import { useDisclosure } from "@repo/ui/hooks/use-disclosure";
import type { Goal } from "@/shared/api";
import { ActionDialog } from "@/shared/ui/action-dialog";
import { useDeleteGoal } from "../model/useGoals";
import { GoalForm } from "./GoalForms";
import styles from "./GoalActions.module.css";

export function GoalActions({
  goal,
  onDeleted,
}: {
  goal: Goal;
  onDeleted: () => void;
}) {
  const edit = useDisclosure();
  const remove = useDisclosure();
  const deletion = useDeleteGoal();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <div
        className={styles.actions}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setOpen(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            setOpen(false);
            trigger.current?.focus();
          }
        }}
      >
        <button
          ref={trigger}
          type="button"
          className={styles.trigger}
          aria-label="Действия с целью"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          <Icon name="ellipsis" size={20} />
        </button>
        {open && (
          <div className={styles.menu}>
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false);
                edit.onOpen();
              }}
            >
              <Icon name="pencil" />
              Изменить цель
            </Button>
            <Button
              variant="ghost"
              className={styles.delete}
              onClick={() => {
                setOpen(false);
                remove.onOpen();
              }}
            >
              <Icon name="trash" />
              Удалить цель
            </Button>
          </div>
        )}
      </div>
      <Modal title="Изменить цель" isOpen={edit.isOpen} onClose={edit.onClose}>
        <Modal.Body>
          {edit.isOpen && <GoalForm initial={goal} onSaved={edit.onClose} />}
        </Modal.Body>
      </Modal>
      <ActionDialog
        title="Удалить цель?"
        isOpen={remove.isOpen}
        onClose={remove.onClose}
        label="Удалить цель"
        destructive
        pending={deletion.isPending}
        confirm={() =>
          deletion.mutate(goal.id, {
            onSuccess: () => {
              remove.onClose();
              onDeleted();
            },
          })
        }
      >
        <p>
          Этапы цели удалятся. Привычки останутся в разделе «Привычки»,
          полученные опыт и монеты сохранятся.
        </p>
      </ActionDialog>
    </>
  );
}

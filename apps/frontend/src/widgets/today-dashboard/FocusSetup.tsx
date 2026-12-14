import { useState } from "react";
import { Button } from "@repo/ui/atoms/button";
import { Input } from "@repo/ui/atoms/input";
import { Select } from "@repo/ui/atoms/select";
import { Modal } from "@repo/ui/organisms/modal";
import type { Task } from "@/entities/task";
import css from "./Focus.module.css";

export function FocusSetup({
  tasks,
  onClose,
  onStart,
}: {
  tasks: Task[];
  onClose: () => void;
  onStart: (taskId: string, minutes: number) => void;
}) {
  const [selected, setSelected] = useState(tasks[0]?.id);
  const [minutes, setMinutes] = useState("20");
  const task = tasks.find((t) => t.id === selected);
  const valid =
    Number.isInteger(Number(minutes)) &&
    Number(minutes) >= 1 &&
    Number(minutes) <= 180;
  return (
    <Modal title="Начать квест" isOpen onClose={onClose}>
      <Modal.Body>
        <form
          className={css.setup}
          onSubmit={(e) => {
            e.preventDefault();
            if (task && valid) onStart(task.id, Number(minutes));
          }}
        >
          <Select
            label="Квест"
            options={tasks.map((t) => ({ value: t.id, label: t.title }))}
            value={task?.id ?? ""}
            placeholder="Выбери квест"
            onChange={(e) => setSelected(e.target.value)}
          />
          <Input
            type="number"
            label="Длительность в минутах"
            fullWidth
            min={1}
            max={180}
            step={1}
            inputMode="numeric"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
            state={valid ? "default" : "error"}
            errorMessage={valid ? undefined : "Укажи от 1 до 180 целых минут"}
          />
          <div className={css.presets}>
            {[5, 15, 20, 25].map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={Number(minutes) === n ? "primary" : "secondary"}
                aria-pressed={Number(minutes) === n}
                onClick={() => setMinutes(String(n))}
              >
                {n} мин
              </Button>
            ))}
          </div>
          <Button type="submit" fullWidth size="lg" disabled={!valid || !task}>
            Запустить таймер
          </Button>
        </form>
      </Modal.Body>
    </Modal>
  );
}

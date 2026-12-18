import { useNavigate } from "react-router";
import { Icon } from "@repo/ui/atoms/icon";
import { Segment } from "@repo/ui/molecules/segment";
import { Skeleton } from "@repo/ui/atoms/skeleton";
import { AddTaskButton } from "@/features/task-editor";
import { ScreenHeading, screenCss } from "@/shared/ui/screen";
import css from "./TaskIntro.module.css";

export function TaskIntro({
  habits,
  loading = false,
}: {
  habits: boolean;
  loading?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <>
      <ScreenHeading
        title="Дела"
        description="Все задачи и привычки в одном месте."
      />
      <Segment
        aria-label="Тип дела"
        size="lg"
        selectedKey={habits ? "/habits" : "/tasks"}
        onSelectionChange={(key) => navigate(String(key), { replace: true })}
      >
        <Segment.Item id="/tasks" className={screenCss.segmentItem}>
          <Icon name="list-checks" size={17} />
          Разовые
        </Segment.Item>
        <Segment.Item id="/habits" className={screenCss.segmentItem}>
          <Icon name="repeat" size={17} />
          Привычки
        </Segment.Item>
      </Segment>
      <div className={css.add}>
        {loading ? (
          <Skeleton width={habits ? 184 : 148} height={36} border="99px" />
        ) : (
          <AddTaskButton
            kind={habits ? "habit" : "quest"}
            label={habits ? "Добавить привычку" : "Добавить дело"}
          />
        )}
      </div>
    </>
  );
}

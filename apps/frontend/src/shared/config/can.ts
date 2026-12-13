import type { TRole } from "@/shared/api";

/** Общие разделы доступны обеим ролям, расширения — действующему PRO. */
export function can(role: TRole, action: "view", subject: "workspace" | "pro") {
  return (
    action === "view" &&
    (role === "USER_PRO" || (role === "USER_FREE" && subject === "workspace"))
  );
}

import type { TRole } from "@/shared/config/router/router-configs";

type Action = "view" | "create" | "edit" | "delete" | "ping";
type Subject = "somePerm1" | "somePerm2" | "somePerm3"

const permissions: Record<TRole, Partial<Record<Subject, Action[]>>> = {
  USER_FREE: { somePerm1: ["view"] },
  USER_PRO: { somePerm1: ["view", "edit"], somePerm2: ["view"], somePerm3: ["view"] },
};

export const can = (role: TRole, action: Action, subject: Subject): boolean => {
  return permissions[role]?.[subject]?.includes(action) ?? false;
};

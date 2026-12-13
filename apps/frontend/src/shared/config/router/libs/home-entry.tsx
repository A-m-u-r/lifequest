import { Navigate } from "react-router";
import type { TRole } from "../router-configs/routes-configs";
import { roleHomePath } from "../router-configs/role-home";

/** Отправляет авторизованного пользователя к делам, гостя — на приветствие. */
export function HomeEntry({ role }: { role?: TRole }) {
  return <Navigate replace to={role ? roleHomePath[role] : "/welcome"} />;
}

import { Route } from "react-router";
import type { TRouterNode } from "../router-configs/routes-configs";

export function renderRoutes(routes: readonly TRouterNode[]) {
  return routes.map((route, index) => (
    <Route
      key={route.path ?? `layout-${index}`}
      path={route.path}
      element={route.element}
    >
      {route.children ? renderRoutes(route.children) : null}
    </Route>
  ));
}

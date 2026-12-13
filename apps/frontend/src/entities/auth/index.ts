import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { authService } from "@/shared/api";
import type { User } from "@/shared/api";

const sessionKey = ["session"] as const;

function removePersonalQueries(client: QueryClient) {
  client.removeQueries({
    predicate: (query) =>
      !["session", "catalog", "legal", "plans"].includes(
        String(query.queryKey[0]),
      ),
  });
}

export const sessionQuery = queryOptions({
  queryKey: sessionKey,
  queryFn: async ({ client }) => {
    const user = await authService.me();
    const previous = client.getQueryData<User | null>(sessionKey);
    if (previous && previous.id !== user?.id) removePersonalQueries(client);
    return user;
  },
  retry: false,
  staleTime: 0,
});

/** Сессия подтверждается ответом /auth/me. */
export function useSession() {
  return useQuery(sessionQuery);
}

/** Удаляет кэш предыдущей сессии и заново запрашивает текущую. */
export function useRefreshSession() {
  const client = useQueryClient();
  return async () => {
    await client.cancelQueries();
    removePersonalQueries(client);
    await client.invalidateQueries({
      queryKey: sessionKey,
      refetchType: "none",
    });
    return client.fetchQuery(sessionQuery);
  };
}

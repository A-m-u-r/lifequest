import type { QueryClient } from "@tanstack/react-query";

type Reaction = "TaskSuccess" | "LevelUp" | "BuySuccess";
const key = ["hero-reaction"] as const;

// Действия происходят вне профиля. До загрузки модели помним только
// последнее подтверждённое событие в кэше текущей сессии.
export function rememberReaction(
  client: QueryClient,
  reaction: Reaction | null,
) {
  if (reaction) client.setQueryData(key, reaction);
  else client.removeQueries({ queryKey: key });
}

export function takeReaction(client: QueryClient) {
  const reaction = client.getQueryData<Reaction>(key);
  client.removeQueries({ queryKey: key });
  return reaction;
}

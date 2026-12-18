import { skipToken, useQuery, type QueryClient } from "@tanstack/react-query";

type Reaction = "TaskSuccess" | "LevelUp" | "StreakReward" | "BuySuccess";
const key = ["hero-reaction"] as const;

// Событие дожидается ближайшей видимой сцены, даже если модель ещё грузится.
export function usePendingReaction() {
  return useQuery<Reaction | null>({ queryKey: key, queryFn: skipToken }).data;
}

export function rememberReaction(
  client: QueryClient,
  reaction: Reaction | null,
) {
  client.setQueryData(key, reaction);
}

export function takeReaction(client: QueryClient) {
  const reaction = client.getQueryData<Reaction>(key);
  if (reaction) rememberReaction(client, null);
  return reaction ?? undefined;
}

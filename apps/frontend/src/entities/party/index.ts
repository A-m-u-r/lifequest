import { queryOptions } from "@tanstack/react-query";
import { api } from "@/shared/api/api-instance";
import type { Party } from "@/shared/api/party";

export const partyQuery = queryOptions({
  queryKey: ["party"],
  queryFn: async () => (await api.get<Party>("/party")).data,
  refetchInterval: 30_000,
  staleTime: 10_000,
});

export function invitations(party: Party) {
  const friends = party.friends.filter((f) => f.status === "incoming");
  const challenges = party.challenges.filter((c) => !c.accepted);
  return { friends, challenges, count: friends.length + challenges.length };
}

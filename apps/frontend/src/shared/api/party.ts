export type PartyCommand =
  | { action: "friend"; email: string }
  | { action: "respond"; id: string; accept: boolean }
  | { action: "create"; title: string }
  | { action: "invite"; id: string; friendId: string }
  | { action: "join" | "leave"; id: string };
export interface Party {
  friends: {
    id: string;
    friendId: string;
    name: string;
    status: "incoming" | "outgoing" | "accepted";
  }[];
  challenges: {
    id: string;
    title: string;
    organizer: boolean;
    accepted: boolean;
    members: { id: string; name: string; accepted: boolean }[];
  }[];
}

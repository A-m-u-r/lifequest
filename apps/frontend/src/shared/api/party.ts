export type ChallengeMode = "coop" | "race";
export type PartyCommand =
  | { action: "friend"; email: string }
  | { action: "unfriend"; id: string }
  | { action: "respond"; id: string; accept: boolean }
  | {
      action: "create";
      title: string;
      mode: ChallengeMode;
      days: number;
      target: number;
    }
  | { action: "check"; id: string; day: string; done: boolean }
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
    mode: ChallengeMode;
    days: number;
    target: number;
    zone: string;
    startedOn: string | null;
    day: string;
    end: string | null;
    finished: boolean;
    done: boolean;
    total: number;
    accepted: boolean;
    members: { id: string; name: string; accepted: boolean; score: number }[];
  }[];
}

export type Challenge = Party["challenges"][number];

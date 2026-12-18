import { localDate, shiftDate } from "@/shared/lib/calendar";
import { DemoError, requireItem, type Store } from "./store";
import type { PartyCommand, Party } from "../party";
export interface PartyData {
  links: { id: string; sender: string; recipient: string; accepted: boolean }[];
  groups: {
    id: string;
    title: string;
    owner: string;
    mode?: "coop" | "race";
    days?: number;
    target?: number;
    startedOn?: string;
    seats: { id: string; accepted: boolean; hidden?: boolean }[];
  }[];
}
export function demoParty(
  store: Store,
  userId: string,
  command?: PartyCommand,
): Party | { changed: boolean } | undefined {
  const data: PartyData = (store.party ??= { links: [], groups: [] });
  const links = data.links.filter(
    (l) => l.sender === userId || l.recipient === userId,
  );
  const other = (l: PartyData["links"][number]) =>
    l.sender === userId ? l.recipient : l.sender;
  const name = (id: string) =>
    store.accounts.find((a) => a.user.id === id)?.user.name ??
    "Удалённый аккаунт";
  const day = localDate();
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const key = (id: string) => "challenge:" + id + ":";
  const account = requireItem(store.accounts.find((a) => a.user.id === userId));
  if (!command)
    return {
      friends: links.map((l) => ({
        id: l.id,
        friendId: other(l),
        name: name(other(l)),
        status: l.accepted
          ? "accepted"
          : l.sender === userId
            ? "outgoing"
            : "incoming",
      })),
      challenges: data.groups
        .filter((c) => c.seats.some((s) => s.id === userId && !s.hidden))
        .flatMap((c) => {
          const days = c.days ?? 7;
          const accepted = c.seats.some((s) => s.id === userId && s.accepted);
          const startedOn = c.startedOn ?? null;
          const end = startedOn ? shiftDate(startedOn, days - 1) : null;
          const finished = !!end && day > end;
          if (!accepted && finished) return [];
          const scores = new Map(
            store.accounts.map((a) => [
              a.user.id,
              accepted
                ? Object.keys(a.ledger).filter((k) => k.startsWith(key(c.id)))
                    .length
                : 0,
            ]),
          );
          return [
            {
              id: c.id,
              title: c.title,
              organizer: c.owner === userId,
              accepted,
              mode: c.mode ?? "coop",
              days,
              target: c.target ?? days,
              startedOn,
              day,
              end,
              zone,
              finished,
              total: [...scores.values()].reduce((a, b) => a + b, 0),
              done: !!account.ledger[key(c.id) + day],
              members: c.seats
                .filter((s) => s.accepted || (!finished && c.owner === userId))
                .map((s) => ({
                  ...s,
                  name: name(s.id),
                  score: s.accepted ? (scores.get(s.id) ?? 0) : 0,
                })),
            },
          ];
        }),
    };
  if (command.action === "friend") {
    const recipient = store.accounts.find(
      (a) => a.user.email === command.email.trim().toLowerCase(),
    )?.user.id;
    if (!recipient || recipient === userId)
      throw new DemoError(404, "Укажи почту другого пользователя LifeQuest");
    if (!links.some((l) => other(l) === recipient))
      data.links.push({
        id: crypto.randomUUID(),
        sender: userId,
        recipient,
        accepted: false,
      });
  } else if (command.action === "unfriend") {
    const link = requireItem(
      links.find((l) => l.id === command.id && l.accepted),
    );
    const friendId = other(link);
    data.links = data.links.filter((l) => l !== link);
    data.groups = data.groups.filter((group) => {
      if (group.startedOn && day >= shiftDate(group.startedOn, group.days ?? 7))
        return true;
      const mine = group.seats.find((s) => s.id === userId);
      const theirs = group.seats.find((s) => s.id === friendId);
      if (!mine || !theirs) return true;
      const together = mine.accepted && theirs.accepted;
      if (!together && group.owner !== userId && group.owner !== friendId)
        return true;
      if (
        together &&
        group.startedOn &&
        group.seats.filter((s) => s.accepted).length === 2
      )
        return false;
      const departing = group.owner === userId ? friendId : userId;
      group.seats = group.seats.filter((s) => s.id !== departing);
      return true;
    });
  } else if (command.action === "respond") {
    const link = requireItem(
      links.find(
        (l) => l.id === command.id && l.recipient === userId && !l.accepted,
      ),
    );
    if (command.accept) link.accepted = true;
    else data.links = data.links.filter((l) => l !== link);
  } else if (command.action === "create") {
    data.groups.push({
      id: crypto.randomUUID(),
      owner: userId,
      mode: command.mode,
      days: command.days,
      target: command.target,
      title: command.title.trim(),
      seats: [{ id: userId, accepted: true }],
    });
  } else {
    const group = requireItem(data.groups.find((g) => g.id === command.id));
    const seat = requireItem(group.seats.find((s) => s.id === userId));
    if (group.startedOn && day >= shiftDate(group.startedOn, group.days ?? 7)) {
      if (command.action === "leave") {
        seat.hidden = true;
        return;
      }
      throw new DemoError(409, "Челлендж завершён.");
    }
    if (command.action === "check") {
      if (!seat.accepted || !group.startedOn || day !== command.day)
        throw new DemoError(409, "Отметка недоступна.");
      const k = key(group.id) + day;
      const changed = !!account.ledger[k] !== command.done;
      if (command.done) account.ledger[k] ??= { xp: 20, coins: 10, date: day };
      else delete account.ledger[k];
      return { changed };
    }
    if (command.action === "invite") {
      if (
        group.owner !== userId ||
        !links.some((l) => l.accepted && other(l) === command.friendId)
      )
        throw new DemoError(404, "Друг недоступен");
      if (!group.seats.some((s) => s.id === command.friendId))
        group.seats.push({ id: command.friendId, accepted: false });
    } else if (command.action === "join") {
      seat.accepted = true;
      if (userId !== group.owner) group.startedOn ??= day;
    } else if (group.owner === userId)
      data.groups = data.groups.filter((g) => g !== group);
    else group.seats = group.seats.filter((s) => s !== seat);
  }
}

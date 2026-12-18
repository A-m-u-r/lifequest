import { DemoError, requireItem, type Store } from "./store";
import type { PartyCommand, Party } from "../party";
export interface PartyData {
  links: { id: string; sender: string; recipient: string; accepted: boolean }[];
  groups: {
    id: string;
    title: string;
    owner: string;
    seats: { id: string; accepted: boolean }[];
  }[];
}
export function demoParty(
  store: Store,
  userId: string,
  command?: PartyCommand,
): Party | undefined {
  const data: PartyData = (store.party ??= { links: [], groups: [] });
  const links = data.links.filter(
    (l) => l.sender === userId || l.recipient === userId,
  );
  const other = (l: PartyData["links"][number]) =>
    l.sender === userId ? l.recipient : l.sender;
  const name = (id: string) =>
    store.accounts.find((a) => a.user.id === id)?.user.name ??
    "Удалённый аккаунт";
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
        .filter((c) => c.seats.some((s) => s.id === userId))
        .map((c) => ({
          id: c.id,
          title: c.title,
          organizer: c.owner === userId,
          accepted: c.seats.some((s) => s.id === userId && s.accepted),
          members: c.seats
            .filter((s) => s.accepted || c.owner === userId)
            .map((s) => ({ ...s, name: name(s.id) })),
        })),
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
      title: command.title.trim(),
      seats: [{ id: userId, accepted: true }],
    });
  } else {
    const group = requireItem(data.groups.find((g) => g.id === command.id));
    const seat = requireItem(group.seats.find((s) => s.id === userId));
    if (command.action === "invite") {
      if (
        group.owner !== userId ||
        !links.some((l) => l.accepted && other(l) === command.friendId)
      )
        throw new DemoError(404, "Друг недоступен");
      if (!group.seats.some((s) => s.id === command.friendId))
        group.seats.push({ id: command.friendId, accepted: false });
    } else if (command.action === "join") seat.accepted = true;
    else if (group.owner === userId)
      data.groups = data.groups.filter((g) => g !== group);
    else group.seats = group.seats.filter((s) => s !== seat);
  }
}

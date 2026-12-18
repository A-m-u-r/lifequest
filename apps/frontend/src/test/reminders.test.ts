import { afterEach, expect, it, vi } from "vitest";
import { authService, settingsService } from "@/shared/api";
import { deliver, permission } from "@/features/account-settings/reminders";

const settings = {
  morning: true,
  morningTime: "07:00",
  evening: false,
  eveningTime: "19:00",
};
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});
it("повторно проверяет время, отключение, выход и смену пользователя до отправки", async () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 18, 7, 0));
  const notification = Object.assign(
    vi.fn(function Notification() {}),
    { permission: "granted" },
  );
  vi.stubGlobal("Notification", notification);
  const me = vi.spyOn(authService, "me");
  const active = { id: "one" } as NonNullable<
    Awaited<ReturnType<typeof authService.me>>
  >;
  me.mockResolvedValue(active);
  const read = vi.spyOn(settingsService, "notifications");
  const run = () => deliver("one", settings, () => true);
  read.mockResolvedValue({ ...settings, morningTime: "07:01" });
  await run();
  read.mockResolvedValue({ ...settings, morning: false });
  await run();
  read.mockResolvedValue(settings);
  me.mockResolvedValue(null);
  await run();
  me.mockResolvedValue({ ...active, id: "two" });
  await run();
  me.mockResolvedValue(active);
  await deliver("one", settings, () => false);
  notification.permission = "denied";
  expect(permission()).toBe("denied");
  await run();
  expect(notification).not.toHaveBeenCalled();
  notification.permission = "granted";
  await run();
  await run();
  expect(notification).toHaveBeenCalledTimes(1);
  vi.setSystemTime(new Date(2026, 11, 19, 7, 0));
  await run();
  expect(notification).toHaveBeenCalledTimes(2);
});

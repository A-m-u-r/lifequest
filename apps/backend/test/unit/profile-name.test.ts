import { expect, it, vi } from "vitest";
import type { FastifyRequest } from "fastify";
import type { SettingsService } from "@modules/settings/settings.service";
import { UserDataController } from "@modules/user-data/user-data.controller";

it("обновляет только имя текущего пользователя", async () => {
  const rename = vi.fn();
  const controller = new UserDataController({
    rename,
  } as unknown as SettingsService);
  const request = (name: string) =>
    ({
      currentUser: { id: "current" },
      body: { name, id: "another", role: "USER_PRO" },
    }) as FastifyRequest;
  await controller.rename(request("  Анна  "));
  expect(rename).toHaveBeenCalledWith("current", "Анна");
  await expect(controller.rename(request("  Я  "))).rejects.toThrow();
  await expect(controller.rename(request("а".repeat(61)))).rejects.toThrow();
  expect(rename).toHaveBeenCalledTimes(1);
});

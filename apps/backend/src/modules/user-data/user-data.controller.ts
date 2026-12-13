import { z } from "zod";
import { registrationSchema } from "@repo/schemas";
import type { FastifyRequest } from "fastify";
import { SettingsService } from "../settings/settings.service";

const renameSchema = z.object({
  name: z.string().trim().pipe(registrationSchema.shape.name),
});

/** HTTP-слой настроек, экспорта и удаления аккаунта. */
export class UserDataController {
  constructor(private settingsService: SettingsService) {}

  rename = async (request: FastifyRequest) => {
    const { name } = renameSchema.parse(request.body);
    await this.settingsService.rename(request.currentUser!.id, name);
    return {};
  };

  export = async (request: FastifyRequest) =>
    this.settingsService.export(request.currentUser!.id);

  remove = async (request: FastifyRequest) => {
    await this.settingsService.deleteAccount(request.currentUser!.id);
    return {};
  };
}

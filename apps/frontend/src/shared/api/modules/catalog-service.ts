import { api } from "../api-instance";
import type { HeroOption, Sphere, Template } from "../contracts";

/** Публичные справочники онбординга и форм. */
export const catalogService = {
  heroes: async () => (await api.get<HeroOption[]>("/catalog/heroes")).data,
  spheres: async () => (await api.get<Sphere[]>("/catalog/spheres")).data,
  templates: async () => (await api.get<Template[]>("/catalog/templates")).data,
};

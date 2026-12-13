import { db, heroes, spheres, templates } from "@repo/database";

/** Публичные справочники: герои, сферы, шаблоны первых дел. */
export class CatalogService {
  heroOptions = () => db.select().from(heroes);

  sphereList = () => db.select().from(spheres);

  templateList = () => db.select().from(templates);
}

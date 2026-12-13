import { db, plans } from "@repo/database";

/** Каталог тарифов PRO. */
export class SubscriptionService {
  listPlans = () => db.select().from(plans);
}

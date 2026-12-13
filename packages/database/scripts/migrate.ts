import { migrate } from "drizzle-orm/node-postgres/migrator";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { Config } from "../config";

const pool = new Pool({ connectionString: Config.DATABASE_URL });
const db = drizzle(pool);

await migrate(db, { migrationsFolder: new URL("../drizzle", import.meta.url).pathname });
await pool.end();
console.log("Миграции применены");

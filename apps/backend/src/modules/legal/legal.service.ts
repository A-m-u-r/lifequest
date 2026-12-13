import { eq } from "drizzle-orm";
import { db, legalDocuments } from "@repo/database";
import { NotFoundError } from "@error";

/** Опубликованные документы: условия и конфиденциальность. */
export class LegalService {
  async document(kind: "terms" | "privacy") {
    const [row] = await db
      .select()
      .from(legalDocuments)
      .where(eq(legalDocuments.id, kind))
      .limit(1);
    if (!row) throw new NotFoundError("Документ не найден");
    return { title: row.title, paragraphs: row.paragraphs };
  }
}

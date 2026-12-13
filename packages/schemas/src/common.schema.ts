import { z } from "zod";

/** Пагинация и общие параметры запросов. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export type Pagination = z.infer<typeof paginationSchema>;
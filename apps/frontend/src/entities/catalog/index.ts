import { queryOptions } from "@tanstack/react-query";
import { catalogService } from "@/shared/api";

export const heroesQuery = queryOptions({
  queryKey: ["catalog", "heroes"],
  queryFn: catalogService.heroes,
  staleTime: Infinity,
});
export const spheresQuery = queryOptions({
  queryKey: ["catalog", "spheres"],
  queryFn: catalogService.spheres,
  staleTime: Infinity,
});
export const templatesQuery = queryOptions({
  queryKey: ["catalog", "templates"],
  queryFn: catalogService.templates,
  staleTime: Infinity,
});

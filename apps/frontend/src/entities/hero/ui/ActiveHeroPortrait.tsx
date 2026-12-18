import { useQuery } from "@tanstack/react-query";
import { sessionQuery } from "@/entities/auth";
import { portraits } from "@/entities/mascot";

/** Иллюстрация в личных разделах использует уже загруженную сессию. */
export function ActiveHeroPortrait() {
  const { data: id } = useQuery({
    ...sessionQuery,
    refetchOnMount: false,
    select: (user) => user?.heroId,
  });
  return <img src={portraits[id ?? "NOIR"].src} alt="" />;
}

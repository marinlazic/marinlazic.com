import { trpc } from "@/lib/trpc";
import { seatsLine } from "@shared/appSeats";

/** "8 spots left" for the $69 app tier, or null while it loads. */
export function useAppSeatsLine(): string | null {
  const q = trpc.appSeats.useQuery(undefined, { staleTime: 5 * 60_000 });
  return q.data ? seatsLine(q.data) : null;
}

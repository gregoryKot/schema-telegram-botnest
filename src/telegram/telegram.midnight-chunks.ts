// Пакетные чтения полуночного обхода: на каждые CHUNK_SIZE человек свой набор.
import type {
  NotificationPlannerService,
  PlannerUser,
} from '../notification/notification.planner.service';

/** Людей в одном пакете чтения (planner-chunk-reads.ts). */
export const CHUNK_SIZE = 50;

export type WalkPlanner = Pick<
  NotificationPlannerService,
  'planDay' | 'chunkReads'
>;

/** `planDay` по порядку обхода; звать для каждого `i` подряд, начиная с 0. */
export function chunkedPlanDay(
  planner: WalkPlanner,
  users: PlannerUser[],
  runAt: Date,
) {
  let reads: ReturnType<WalkPlanner['chunkReads']> | undefined;
  return (user: PlannerUser, i: number) => {
    if (i % CHUNK_SIZE === 0)
      reads = planner.chunkReads(users.slice(i, i + CHUNK_SIZE), runAt);
    return planner.planDay(user, runAt, reads);
  };
}

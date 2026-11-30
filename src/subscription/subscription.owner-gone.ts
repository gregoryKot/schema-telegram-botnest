import type { ChargeDeps } from './subscription.charges';

// Защита в глубину: владельца с userId уже нет (удалён/слит) — не списываем.
export async function ownerGone(
  deps: ChargeDeps,
  sub: { id: number; userId?: bigint | null },
): Promise<boolean> {
  if (sub.userId == null) return false;
  const owner = await deps.prisma.user.findUnique({
    where: { id: sub.userId },
    select: { deletedAt: true },
  });
  if (owner && !owner.deletedAt) return false;
  deps.logger.error(
    `Subscription ${sub.id}: владелец ${sub.userId} удалён или слит — списание пропущено, подписка отменена`,
  );
  await deps.prisma.subscription.updateMany({
    where: { id: sub.id, status: { in: ['active', 'past_due'] } },
    data: { status: 'cancelled', nextChargeAt: null },
  });
  return true;
}

import {
  BROADCAST_STALE_MS,
  reapStaleBroadcasts,
} from './telegram.broadcast-reaper';
import { runSummary } from './telegram.broadcast-launch';

describe('reapStaleBroadcasts', () => {
  it('помечает interrupted только running, молчащие дольше окна', async () => {
    const updateMany = jest.fn().mockResolvedValue({ count: 2 });
    const now = new Date('2026-12-02T12:00:00Z');
    const n = await reapStaleBroadcasts(
      { broadcastRun: { updateMany } } as never,
      now,
    );
    expect(n).toBe(2);
    expect(updateMany).toHaveBeenCalledWith({
      where: {
        status: 'running',
        updatedAt: { lt: new Date(now.getTime() - BROADCAST_STALE_MS) },
      },
      data: { status: 'interrupted', finishedAt: now },
    });
  });
});

describe('runSummary для interrupted', () => {
  it('админ видит «прервана перезапуском», а не сырой статус', () => {
    const r = {
      status: 'interrupted',
      sent: 0,
      failed: 0,
      skipped: 0,
      limited: 0,
    };
    expect(runSummary(r)).toContain('прервана перезапуском');
  });
});

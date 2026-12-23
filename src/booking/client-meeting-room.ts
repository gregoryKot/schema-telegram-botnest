import type { Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { encrypt } from '../utils/crypto';
import { clientKey } from './client-key';
import { findClientMeeting } from './client-meeting-lookup';
import { jitsiRoom, readRoomUrl, reuseClientRoom } from './meeting-jitsi';
import type { MeetingLink } from './meeting-link';
import type { MeetingTarget } from './meeting.service';

export interface RoomDeps {
  logger: Logger;
  zoomEnabled: boolean;
  createZoom: () => Promise<{ url: string; id: string } | null>;
}

/** Комната клиента: найти или выписать. Зовётся под локом клиента, `db` — его транзакция. */
export async function clientRoom(
  db: Prisma.TransactionClient,
  b: MeetingTarget,
  d: RoomDeps,
): Promise<MeetingLink> {
  const existing = await findClientMeeting(db, b.clientContact);
  if (existing) {
    const key = existing.clientKey;
    // meetingUrl в БД зашифрован (D-9, аудит 2026-10: `?pwd=` пускает в
    // комнату клиента); нечитаемую комнату заменит reuseClientRoom.
    const existingUrl = readRoomUrl(existing.meetingUrl) ?? '';
    // Upgrade a previously-issued Jitsi room to Zoom once Zoom is configured,
    // so links created during testing/before Zoom setup don't stay on Jitsi.
    if (
      d.zoomEnabled &&
      !existing.zoomMeetingId &&
      existingUrl.includes('meet.jit.si')
    ) {
      const z = await d.createZoom().catch((e) => {
        d.logger.error(`Zoom upgrade failed: ${(e as Error).message}`);
        return null;
      });
      if (z) {
        await db.clientMeeting.update({
          where: { clientKey: key },
          data: { meetingUrl: encrypt(z.url) ?? z.url, zoomMeetingId: z.id },
        });
        d.logger.log(`Upgraded client ${key.slice(0, 11)}… Jitsi → Zoom`);
        return { url: z.url, replaced: true };
      }
    }
    return reuseClientRoom(db, d.logger, existing);
  }

  if (!d.zoomEnabled)
    d.logger.warn(
      'Zoom not configured (ZOOM_* env) — using Jitsi for new client',
    );
  const zoom = d.zoomEnabled
    ? await d.createZoom().catch((e) => {
        d.logger.error(
          `Zoom create failed, falling back to Jitsi: ${(e as Error).message}`,
        );
        return null;
      })
    : null;

  const meetingUrl = zoom?.url ?? jitsiRoom();
  const key = clientKey(b.clientContact);
  await db.clientMeeting.create({
    data: {
      clientKey: key,
      meetingUrl: encrypt(meetingUrl) ?? meetingUrl,
      zoomMeetingId: zoom?.id ?? null,
    },
  });
  d.logger.log(
    `Created personal meeting for client ${key.slice(0, 11)}… (${zoom ? 'zoom' : 'jitsi'})`,
  );
  return { url: meetingUrl, replaced: false };
}

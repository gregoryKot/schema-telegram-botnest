import { Injectable, Logger, Optional } from '@nestjs/common';
import { NotificationService } from '../notification/notification.service';
import { PrismaService } from '../prisma/prisma.service';
import { BotClientOverviewService } from '../bot/bot.client-overview.service';
import { createTherapyInvite, joinTherapyAsClient } from './therapy-invite';
import {
  listTherapyInvites,
  previewTherapyInvite,
  revokeTherapyInvite,
  TherapyInviteView,
} from './therapy-invite-list';
import { getRelationInfo, meetingDaysOf } from './therapy-relation-info';
import { decryptJson } from '../utils/crypto';
import { decryptName, encryptName } from './client-name';
import { randomBytes } from 'crypto';
import { activeRelationWhere } from './relation-where';
import { assertFormerClient } from './former-clients';
import { insertRelation } from './relation-url-code';
import { endClientRelations } from './end-client-relations';
import { CLIENT_LEFT } from './relation-end-reason';
import { TherapyRelationInfo, TherapyClientSummary } from './therapy.types';

// Связи терапевт↔клиент: приглашения, подключение, список клиентов,
// alias/удаление клиента и граница доступа assertRelation (аудит 2026-07,
// 2а — единственный барьер между терапевтом и клиническими данными ЧУЖИХ
// клиентов). Другие therapy-сервисы инжектят этот сервис и зовут
// assertHasClient — текст проверки не дублируется.
@Injectable()
export class TherapyRelationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clientOverviewService: BotClientOverviewService,
    @Optional() private readonly notifications?: NotificationService,
  ) {}

  private readonly logger = new Logger(TherapyRelationsService.name);

  // ─── Connection ─────────────────────────────────────────────────────────────

  // Каждый вызов — новый код; alias — имя из «Новый клиент» (therapy-invite.ts).
  createInvite(
    therapistId: bigint,
    alias?: string,
  ): Promise<{ code: string; url: string }> {
    return createTherapyInvite(this.prisma, therapistId, alias);
  }

  listInvites(therapistId: bigint): Promise<TherapyInviteView[]> {
    return listTherapyInvites(this.prisma, therapistId);
  }

  revokeInvite(therapistId: bigint, id: number): Promise<boolean> {
    return revokeTherapyInvite(this.prisma, therapistId, id);
  }

  previewInvite(clientId: bigint, code: string) {
    return previewTherapyInvite(this.prisma, clientId, code);
  }

  // true — подключён, false — код не подошёл; бросает ALREADY_CONNECTED_ERROR
  // (подробности — в therapy-invite.ts).
  joinAsClient(clientId: bigint, code: string): Promise<boolean> {
    return joinTherapyAsClient(this.prisma, clientId, code);
  }

  getRelation(userId: bigint): Promise<TherapyRelationInfo | null> {
    return getRelationInfo(this.prisma, userId);
  }

  // Завершает живые связи, где userId — КЛИЕНТ (client_left, задания терапевта —
  // личные цели, end-client-relations.ts). Связи в роли терапевта не трогаются
  // (аудит 2026-10, T2): терапевт убирает клиентов по одному (removeClient).
  async disconnect(userId: bigint): Promise<void> {
    const therapists: bigint[] = [];
    await this.prisma.$transaction((tx) =>
      endClientRelations(tx, { clientId: userId }, CLIENT_LEFT, therapists),
    );
    // Терапевту — факт без имени клиента; сбой уведомления disconnect не валит.
    for (const tid of therapists) {
      try {
        await this.notifications?.schedule(tid, 'client_left', new Date());
      } catch (e) {
        this.logger.error(`client_left notify failed: ${String(e)}`);
      }
    }
  }

  async getClients(therapistId: bigint): Promise<TherapyClientSummary[]> {
    const tid = therapistId;
    const relations = await this.prisma.therapyRelation.findMany({
      where: { therapistId: tid, status: 'active' },
      include: { client: { select: { id: true, firstName: true } } },
    });

    // Batch-load all conceptualizations for this therapist
    const concepts = await this.prisma.clientConceptualization.findMany({
      where: { therapistId: tid },
      select: { clientId: true, schemaIds: true },
    });
    const conceptMap = new Map<string, string[]>();
    for (const c of concepts) {
      const raw = c.schemaIds;
      const ids: string[] =
        typeof raw === 'string'
          ? (decryptJson<string[]>(raw) ?? [])
          : Array.isArray(raw)
            ? (raw as string[])
            : [];
      conceptMap.set(String(c.clientId), ids);
    }

    // Батч вместо ~6 SQL на клиента (аудит 2026-07, N+1): стрик, давность и
    // история всех клиентов достаются тремя запросами в getClientOverviews.
    const overviews = await this.clientOverviewService.getClientOverviews(
      relations
        .filter((rel) => rel.client !== null)
        .map((rel) => rel.client!.id),
    );
    const realClients = relations
      .filter((rel) => rel.client !== null)
      .map((rel) => {
        const clientId = rel.client!.id;
        // Дни — по календарю клиента (ClientOverview): в 00:10 по Москве
        // UTC-день ещё вчерашний, и сегодняшняя оценка выпадала (QA 2026-10-26).
        const ov = overviews.get(String(clientId));
        const streak = ov?.streak ?? 0;
        const byDate = new Map(
          (ov?.history ?? []).map((d) => [d.date, d.ratings]),
        );
        const recentIndexHistory: (number | null)[] = Array.from(
          { length: 14 },
          (_, i) => {
            const r = byDate.get(ov?.recentDays[i] ?? '');
            if (!r) return null;
            const vals = Object.values(r);
            return vals.length === 5
              ? Math.round((vals.reduce((s, v) => s + v, 0) / 5) * 10) / 10
              : null;
          },
        );
        const todayIndex = recentIndexHistory[0];
        return {
          telegramId: clientId,
          urlCode: rel.urlCode,
          name: rel.client!.firstName,
          clientAlias: decryptName(rel.clientAlias),
          memo: decryptName(rel.therapistMemo),
          streak,
          lastActiveDate: ov?.lastDate ?? null,
          daysSinceActive: ov && ov.daysSince >= 0 ? ov.daysSince : null,
          todayIndex,
          recentIndexHistory,
          relationCreatedAt: rel.createdAt.toISOString(),
          therapyStartDate: rel.therapyStartDate ?? null,
          nextSession: rel.nextSession ?? null,
          meetingDays: meetingDaysOf(rel.meetingDays),
          schemaIds: conceptMap.get(String(clientId)) ?? [],
        };
      });

    // Virtual (offline) clients: no Telegram account, identified by -rel.id
    const virtualClients: TherapyClientSummary[] = relations
      .filter((rel) => rel.client === null && rel.virtualClientName)
      .map((rel) => ({
        telegramId: -BigInt(rel.id),
        urlCode: rel.urlCode,
        name: decryptName(rel.virtualClientName) as string,
        clientAlias: decryptName(rel.clientAlias),
        memo: decryptName(rel.therapistMemo),
        streak: 0,
        lastActiveDate: null,
        daysSinceActive: null,
        todayIndex: null,
        recentIndexHistory: Array(14).fill(null) as null[],
        relationCreatedAt: rel.createdAt.toISOString(),
        therapyStartDate: rel.therapyStartDate ?? null,
        nextSession: rel.nextSession ?? null,
        meetingDays: meetingDaysOf(rel.meetingDays),
        schemaIds: conceptMap.get(String(-rel.id)) ?? [],
      }));

    return [...realClients, ...virtualClients];
  }

  async addVirtualClient(
    therapistId: bigint,
    name: string,
  ): Promise<TherapyClientSummary[]> {
    const code = randomBytes(5).toString('hex').toUpperCase();
    await insertRelation(() =>
      this.prisma.therapyRelation.create({
        data: {
          code,
          therapistId,
          clientId: null,
          status: 'active',
          virtualClientName: encryptName(name),
        },
      }),
    );
    return this.getClients(therapistId);
  }

  // ─── Access boundary ────────────────────────────────────────────────────────

  // Public wrapper for other therapy services/controller — same semantics as
  // the private helper used by all therapist-only data accessors.
  // `former` — чтение записей ТЕРАПЕВТА о бывшем клиенте (former-clients.ts):
  // активной связи нет, 404 вместо 'No active relation'. Только чтение.
  async assertHasClient(
    therapistId: bigint,
    clientId: bigint,
    former = false,
  ): Promise<void> {
    if (former) return assertFormerClient(this.prisma, therapistId, clientId);
    return this.assertRelation(therapistId, clientId);
  }

  private async assertRelation(
    therapistId: bigint,
    clientId: bigint,
  ): Promise<void> {
    const rel = await this.prisma.therapyRelation.findFirst({
      where: activeRelationWhere(therapistId, clientId),
    });
    if (!rel) throw new Error('No active relation');
  }

  async renameClient(
    therapistId: bigint,
    clientId: bigint,
    alias: string,
  ): Promise<void> {
    const { count } = await this.prisma.therapyRelation.updateMany({
      where: activeRelationWhere(therapistId, clientId),
      data: { clientAlias: encryptName(alias) },
    });
    // 0 строк — связи нет (удалён, чужой, выдуман): не тихий успех.
    if (count === 0) throw new Error('No active relation');
  }
}

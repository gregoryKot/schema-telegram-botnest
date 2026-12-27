import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { notifyAudience } from '../bot/notify-channel';
import { remindersOn } from '../notification/notify-toggles';
import { practiceOwnerUserId } from '../utils/practice-owner';
import {
  formatClientRoad,
  type ClientRoadMetrics,
} from './client-road-metrics.format';

type Row = Record<keyof ClientRoadMetrics, bigint>;

// Путь клиента по людям для /stats — из самих записей, а не из событий: они
// хранятся бессрочно. Живой прогон — test/raw-sql-live-client-road.e2e-spec.ts.
@Injectable()
export class ClientRoadMetricsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Готовый текстовый блок для /stats. */
  async render(): Promise<string> {
    return formatClientRoad(await this.getMetrics());
  }

  async getMetrics(): Promise<ClientRoadMetrics> {
    const [skip, audience] = await Promise.all([
      this.notClients(),
      // Кому есть куда писать — тот же выбор адреса, что у планировщика (№4).
      this.prisma.user.findMany({
        where: { OR: notifyAudience() },
        select: { id: true, notifyEnabled: true, notifyReminderEnabled: true },
      }),
    ]);
    const reach = audience.map((u) => u.id);
    const reminded = audience.filter(remindersOn).map((u) => u.id);
    // «Ровный день» (buildSteadySaveData, caseQuick.ts) тоже пишется с fromCase,
    // но это не разбор: Здоровый Взрослый без тела, порыва и потребности.
    const [r] = await this.prisma.$queryRaw<Row[]>`
      SELECT count(*)::bigint AS "people",
             count(*) FILTER (WHERE p.days >= 1)::bigint AS "tracker1",
             count(*) FILTER (WHERE p.days >= 3)::bigint AS "tracker3",
             count(*) FILTER (WHERE p.cases >= 1)::bigint AS "case1",
             count(*) FILTER (WHERE p.cases >= 2)::bigint AS "case2",
             count(*) FILTER (WHERE p.answers >= 1)::bigint AS "adult",
             count(*) FILTER (WHERE p.uid = ANY(${reach}))::bigint AS "reachable",
             count(*) FILTER (WHERE p.uid = ANY(${reminded}))::bigint AS "remindersOn"
      FROM (
        SELECT s.uid, sum(s.days) AS days, sum(s.cases) AS cases, sum(s.answers) AS answers
        FROM (
          SELECT "userId" AS uid, count(DISTINCT "date") AS days, 0 AS cases, 0 AS answers
          FROM "Rating" GROUP BY "userId"
          UNION ALL
          SELECT "userId", 0,
                 count(*) FILTER (WHERE "fromCase" AND NOT (
                   "modeId" = 'healthy_adult' AND "bodyFeelings" IS NULL
                   AND "actions" IS NULL AND "actualNeed" IS NULL)),
                 count(*) FILTER (WHERE "healthyResponse" <> '')
          FROM "ModeDiaryEntry" GROUP BY "userId"
          UNION ALL
          SELECT "userId", 0, 0, count(*) FILTER (WHERE "healthyView" <> '')
          FROM "UserModeNote" GROUP BY "userId"
          UNION ALL
          SELECT "userId", 0, 0, count(*) FILTER (WHERE "healthyView" <> '')
          FROM "UserSchemaNote" GROUP BY "userId"
        ) s
        WHERE s.uid <> ALL(${skip})
        GROUP BY s.uid
      ) p
      WHERE p.days > 0 OR p.cases > 0 OR p.answers > 0`;
    const n = (k: keyof ClientRoadMetrics) => Number(r?.[k] ?? 0);
    return {
      people: n('people'),
      tracker1: n('tracker1'),
      tracker3: n('tracker3'),
      case1: n('case1'),
      case2: n('case2'),
      adult: n('adult'),
      reachable: n('reachable'),
      remindersOn: n('remindersOn'),
    };
  }

  /** Терапевты и владелец практики: их записи — не путь клиента. */
  private async notClients(): Promise<bigint[]> {
    const [owner, therapists] = await Promise.all([
      practiceOwnerUserId(this.prisma),
      this.prisma.user.findMany({
        where: { OR: [{ role: 'THERAPIST' }, { therapistMode: true }] },
        select: { id: true },
      }),
    ]);
    const ids = therapists.map((u) => u.id);
    return owner === null ? ids : [...ids, owner];
  }
}

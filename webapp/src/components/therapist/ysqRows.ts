import { ALL_SCHEMAS, SCHEMA_DOMAINS } from '../../../../shared/src/schemaTherapy/schemaTherapyData';
import type { YsqHistoryEntry } from '../../../../shared/src/apiTypes';
import { avgBarPct } from '../../../../shared/src/hooks/ysqScoring';
import { isServerScoreActive, sortByExpression } from '../../../../shared/src/therapy/ysqExpression';
import { domainNeedId } from '../../../../shared/src/schemaTherapy/schemaNeed';
import type { NeedId } from '../../../../shared/src/needs/types';
import { domainLook, type Look } from '../../../../shared/src/theme/entityLook';

export interface YsqRow {
  id: string;
  name: string;
  domainId: string | null;
  /** Потребность домена (домен и потребность делят оттенок бумаги) — цвет данных полосы и линии динамики. */
  needId: NeedId | null;
  /** Средний балл 1–6 (0 — нет ответов). */
  avg: number;
  avgText: string; // «4,6»; нет балла — «–»
  domainName: string | null;
  look: Look | null; // бумага и знак домена; незнакомый домен — null
  /** Доля ответов «5–6», %. */
  pct: number;
  /** Выражена — по флагу бэкенда, тем же критерием, что видит клиент. */
  active: boolean;
  /** Ширина бара по среднему баллу (как «Выраженные схемы» у клиента). */
  barPct: number;
  prevBarPct: number | null;
  /** Изменение среднего балла к прошлому прохождению. */
  delta: number | null;
}

export const YSQ_TOP_N = 5;

/**
 * Строки таблицы «Схемы» терапевта: выраженные первыми, внутри — по среднему
 * баллу, затем по доле «5–6»; Δ — по среднему баллу к прошлому прохождению.
 * Таблица показывает обе величины критерия, иначе схема, выраженная по
 * среднему баллу (сплошные «4»), выглядела серым 0% (QA 2026-10-26).
 */
export function buildYsqRows(latest: YsqHistoryEntry, prev: YsqHistoryEntry | null): YsqRow[] {
  return sortByExpression(latest.scores).map((score) => {
    const meta = ALL_SCHEMAS.find(s => s.id === score.id);
    const avg = score.avg ?? 0;
    const prevAvg = prev?.scores.find(x => x.id === score.id)?.avg;
    const hasPrev = prevAvg != null && prevAvg > 0;
    return {
      id: score.id,
      name: meta?.fullName ?? meta?.name ?? score.id, // таблица и легенда переносят строку — название по МИСТ целиком
      domainId: meta?.domainId ?? null,
      needId: domainNeedId(meta?.domainId ?? null),
      avg,
      avgText: avg > 0 ? String(avg).replace('.', ',') : '–',
      domainName: SCHEMA_DOMAINS.find(d => d.id === meta?.domainId)?.domain ?? null,
      look: meta ? domainLook(meta.domainId) : null,
      pct: score.pct5plus,
      active: isServerScoreActive(score),
      barPct: avgBarPct(avg),
      prevBarPct: hasPrev ? avgBarPct(prevAvg) : null,
      delta: hasPrev && avg > 0 ? Math.round((avg - prevAvg) * 10) / 10 : null,
    };
  });
}

/** Деление таблицы: выраженные — в листе, невыраженные — в свёртке; порядок buildYsqRows сохраняется. */
export function splitYsqRows(rows: readonly YsqRow[]): { on: YsqRow[]; off: YsqRow[] } {
  return { on: rows.filter((r) => r.active), off: rows.filter((r) => !r.active) };
}

export function fmtDelta(delta: number | null): string {
  if (delta == null) return '–';
  return (delta > 0 ? `+${delta}` : String(delta)).replace('.', ',');
}

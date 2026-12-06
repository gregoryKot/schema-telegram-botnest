// Личный шаблон «Пути» терапевта: структура фаз и пунктов плана без данных клиента.
// Потолки — двойник src/therapy/path-template.types.ts (сверка — path-template.types.sync.spec.ts).
import {
  PATH_PHASES_MAX,
  PATH_PHASE_NAME_MAX,
  PATH_PHASE_WEEKS_MAX,
} from './pathModel';
import { PLAN_ITEM_TEXT_MAX } from '../../limits/textLimits';

export const OWN_TEMPLATES_MAX = 30;
export const OWN_TEMPLATE_NAME_MAX = 120;
export const OWN_TEMPLATE_ITEMS_MAX = 60;
export const OWN_TEMPLATE_RUBRIC_MAX = 40;
export const OWN_TEMPLATE_ADDRESS_MAX = 200;

export interface OwnTemplateItem {
  rubric: string;
  text: string;
  sourceAddress: string | null;
}

export interface OwnTemplatePhase {
  name: string;
  weeks: number | null;
  items: OwnTemplateItem[];
}

export interface OwnTemplateBody {
  v: 1;
  phases: OwnTemplatePhase[];
}

export interface OwnTemplateView {
  id: number;
  name: string;
  body: OwnTemplateBody;
  createdAt: string;
  updatedAt: string;
}

/** Сумма недель всех фаз; null, если у какой-то срока нет. */
export function ownTemplateWeeks(body: OwnTemplateBody): number | null {
  let sum = 0;
  for (const p of body.phases) {
    if (p.weeks == null) return null;
    sum += p.weeks;
  }
  return body.phases.length ? sum : null;
}

export function ownTemplateSize(body: OwnTemplateBody): {
  phases: number;
  items: number;
} {
  return {
    phases: body.phases.length,
    items: body.phases.reduce((n, p) => n + p.items.length, 0),
  };
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= max;

function parseItem(v: unknown): OwnTemplateItem | null {
  if (!isObj(v)) return null;
  const { rubric, text, sourceAddress } = v;
  if (!str(rubric, OWN_TEMPLATE_RUBRIC_MAX) || !str(text, PLAN_ITEM_TEXT_MAX))
    return null;
  if (sourceAddress != null && !str(sourceAddress, OWN_TEMPLATE_ADDRESS_MAX))
    return null;
  return { rubric, text, sourceAddress: sourceAddress ?? null };
}

function parsePhase(v: unknown): OwnTemplatePhase | null {
  if (!isObj(v) || !str(v.name, PATH_PHASE_NAME_MAX)) return null;
  const { weeks, items } = v;
  if (
    weeks != null &&
    !(
      Number.isInteger(weeks) &&
      (weeks as number) >= 1 &&
      (weeks as number) <= PATH_PHASE_WEEKS_MAX
    )
  )
    return null;
  if (!Array.isArray(items) || items.length > OWN_TEMPLATE_ITEMS_MAX)
    return null;
  const parsed = items.map(parseItem);
  if (parsed.some((i) => i === null)) return null;
  return {
    name: v.name,
    weeks: (weeks as number | null | undefined) ?? null,
    items: parsed as OwnTemplateItem[],
  };
}

/** Разбор тела шаблона из JSON-строки или объекта: чужая форма и превышение потолков — null. */
export function parseOwnTemplateBody(json: unknown): OwnTemplateBody | null {
  let raw = json;
  if (typeof json === 'string') {
    try {
      raw = JSON.parse(json);
    } catch {
      return null;
    }
  }
  if (!isObj(raw) || raw.v !== 1 || !Array.isArray(raw.phases)) return null;
  if (raw.phases.length > PATH_PHASES_MAX) return null;
  const phases = raw.phases.map(parsePhase);
  if (phases.some((p) => p === null)) return null;
  return { v: 1, phases: phases as OwnTemplatePhase[] };
}

// Три блока «Моей карты»: кто поддерживает, кто выходит вперёд, кого прикрывает.
// Только реальные данные: чего нет в записях, то на экране пусто.
import { collectModeItems, laneForMode } from './mapVm';
import type { MapInput, MapModeItem } from './mapVm';
import type { Tr } from '../case/caseTypes';
import { modeClinicalName } from '../mode/modeDisplayName';
import {
  MODE_DATIVE,
  MODE_SHORT_NAMES,
  PUNITIVE_MODE_ID,
} from '../mode/modePlainWords';
import { findTestGroupByModeId } from '../mode/modeTest';
import { OVERCOMPENSATION_MODE_ITEMS } from '../schemaTherapy/content/modeGroupsOvercompensation';
import { detectCrisisAny } from '../utils/crisisMarkers';
import { NEED_NAMES, NEED_NAMES_GEN } from '../needs/needNames';

/** punitive — не отвечают; child — без входа в работу в одиночку. */
export type ForwardKind = 'part' | 'critic' | 'punitive' | 'child';

export interface MapFocus {
  /** Последняя своя фраза и сколько их (без кризисных); null — пока молчит. */
  supporter: { phrase: string; count: number } | null;
  forward: (MapModeItem & { kind: ForwardKind }) | null;
  /** Детский режим за копингом; у Критика и детского режима связи нет. */
  covered: MapModeItem | null;
  /** «<Часть> выходит чаще всего, когда не хватает …»; null — повтора нет. */
  pattern: string | null;
  /** Разборы уже есть, даже если вперёд никто не вышел. */
  hasEntries: boolean;
  /** Чего не хватило вышедшей части в самой свежей записи — для экрана ответа. */
  needId: string | null;
}

function kindOf(modeId: string): ForwardKind {
  if (modeId === PUNITIVE_MODE_ID) return 'punitive';
  if (laneForMode(modeId) === 'backstage') return 'child';
  return findTestGroupByModeId(modeId)?.id === 'critic' ? 'critic' : 'part';
}

/** Имя без своего слова человека — можно сократить и склонять. */
const unnamed = (item: MapModeItem): boolean =>
  item.name === modeClinicalName(item.modeId);

const needIdOf = (need: string): string | undefined =>
  Object.keys(NEED_NAMES).find((id) => NEED_NAMES[id].toLowerCase() === need);

/** Потребность, названная в двух и более записях части и чаще остальных. */
function topNeed(needs: ReadonlyArray<string>): string | null {
  const counts = Object.keys(NEED_NAMES_GEN)
    .map((id) => ({
      id,
      n: needs.filter((v) => v === NEED_NAMES[id].toLowerCase()).length,
    }))
    .sort((a, b) => b.n - a.n);
  const [first, second] = counts;
  return first.n >= 2 && first.n > second.n ? first.id : null;
}

/** `entries` — от свежих к старым; `answersTotal` — серверный счётчик слов себе. */
export function buildMapFocus(
  map: MapInput,
  entries: ReadonlyArray<{ modeId: string; actualNeed?: string | null }>,
  answersTotal = 0,
): MapFocus {
  const seen = collectModeItems(map).filter((i) => i.count > 0);
  const top = (lane: 'stage' | 'backstage') =>
    seen.find((i) => laneForMode(i.modeId) === lane);
  const lead = top('stage') ?? top('backstage');
  const forward = lead ? { ...lead, kind: kindOf(lead.modeId) } : null;
  const covered = forward?.kind === 'part' ? (top('backstage') ?? null) : null;

  const needs = entries
    .filter((e) => e.modeId === forward?.modeId)
    .map((e) => (e.actualNeed ?? '').trim().toLowerCase());
  const repeated = topNeed(needs);
  const needId = needs.map(needIdOf).find(Boolean) ?? null;
  const short = forward && unnamed(forward) && MODE_SHORT_NAMES[forward.modeId];
  const pattern =
    forward && repeated
      ? `${short || forward.name} выходит чаще всего, когда не хватает ${NEED_NAMES_GEN[repeated]}.`
      : null;

  // warmWords приходят от свежих к старым (collectWarmWords).
  // Кризисный текст — не слова поддержки: крупно и в счёте ответов его нет.
  const words = map.warmWords.filter((w) => !detectCrisisAny(w));
  const [phrase] = words;
  const supporter = phrase
    ? {
        phrase: `«${phrase.replace(/^«|»$/g, '')}»`,
        // Кризисные из загруженных в серверный счётчик не идут.
        count: Math.max(
          words.length,
          answersTotal - (map.warmWords.length - words.length),
        ),
      }
    : null;

  const hasEntries = map.cases.length > 0;
  return { supporter, forward, covered, pattern, hasEntries, needId };
}

// Гиперкомпенсацию в схема-терапии не поддерживают, а ограничивают: поддержка — человеку.
const OVERCOMPENSATORS = new Set(OVERCOMPENSATION_MODE_ITEMS.map((m) => m.id));

/** Строка над кнопкой; детскому режиму её нет. */
export function mapSupportLine(focus: MapFocus, tr: Tr): string | null {
  const f = focus.forward;
  if (!f || f.kind === 'child') return null;
  if (f.kind !== 'part' || OVERCOMPENSATORS.has(f.modeId))
    return tr('Сейчас поддержка нужна тебе.', 'Сейчас поддержка нужна вам.');
  const whom = unnamed(f) ? MODE_DATIVE[f.modeId] : undefined;
  return `${whom ?? 'Этой части'} нужна поддержка.`;
}

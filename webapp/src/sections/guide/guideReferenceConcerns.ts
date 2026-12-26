// Вкладка «Диагнозы и темы»: статьи о том, с чем приходят клиенты (shared/…/guide/concerns/), группами по типу запроса
// (CONCERN_GROUPS): у группы своя карточка со знаком и подписью; бумага и знак статьи — свои (CONCERN_HUE, CONCERN_SIGN).
import type { ConcernGuide } from '../../../../shared/src/schemaTherapy/guide';
import {
  PAPER_HUE,
  type PaperHue,
  type SheetLook,
} from '../../../../shared/src/theme/entityLook';
import type { GuideSign } from '../../components/art/guideSignsModel';
import type { ReferenceGroup } from './guideReferenceModel';

export const CONCERNS_HUE: PaperHue = PAPER_HUE.teal;

/** Знак статьи: ПРЛ — Ribbon (из крайности в крайность), нарциссизм — Spotlight (видимость вместо связи), депрессия — Leaf, ОКР — Wheel (мысль и ритуал по кругу),
 *  кластер C — знак капитуляции (чужое впереди своего), истерическое и параноидное — знак гиперкомпенсации (копинг заслоняет уязвимость), дети и подростки — Grown (рост к Здоровому Взрослому),
 *  пары — Together (двое рядом), ПТСР — Shield (защита, которой не дали), РПП — Wheel (замкнутый круг),
 *  нейроотличные клиенты — Beads (разные бусины на одной нити), паттерны в отношениях — Roots (корни выбора партнёра), родитель и младенец — ChildCare (забота рядом), зависимости — Scales (две стороны на весах). */
export const CONCERN_SIGN: Record<string, GuideSign> = {
  bpd: 'ribbon',
  narcissism: 'spotlight',
  depression: 'leaf',
  anxiety: 'looming',
  ocd: 'wheel',
  adjustment_disorder: 'pause',
  cluster_c: 'coping_surrender',
  other_personality_disorders: 'coping_overcompensation',
  adolescents: 'grown',
  couples: 'together',
  ptsd: 'shield',
  eating_disorders: 'wheel',
  neurodivergence: 'beads',
  relationship_patterns: 'roots',
  infant_regulation: 'child_care',
  addictions: 'scales',
  older_adults: 'horizon',
};

/** Оттенок статьи — у каждой свой (сверку держит guideReferenceHues.test.ts); новая статья без строки здесь остаётся бирюзой. */
export const CONCERN_HUE: Record<string, PaperHue> = {
  bpd: PAPER_HUE.teal,
  narcissism: PAPER_HUE.lilac,
  depression: PAPER_HUE.sky,
  anxiety: PAPER_HUE.rose,
  ocd: PAPER_HUE.iris,
  adjustment_disorder: PAPER_HUE.moss,
  cluster_c: PAPER_HUE.sage,
  other_personality_disorders: PAPER_HUE.plum,
  adolescents: PAPER_HUE.straw,
  couples: PAPER_HUE.peach,
  ptsd: PAPER_HUE.lagoon,
  eating_disorders: PAPER_HUE.olive,
  neurodivergence: PAPER_HUE.mint,
  relationship_patterns: PAPER_HUE.mauve,
  infant_regulation: PAPER_HUE.clay,
  addictions: PAPER_HUE.berry,
  older_adults: PAPER_HUE.fern,
};

export const concernGuideLook = (id: string): SheetLook => ({
  hue: Object.hasOwn(CONCERN_HUE, id) ? CONCERN_HUE[id] : CONCERNS_HUE,
  sign: Object.hasOwn(CONCERN_SIGN, id) ? CONCERN_SIGN[id] : undefined,
});

/** Группы вкладки по типу запроса, в порядке показа; статья без строки в `ids` уходит в последнюю (сверка — в тесте). */
export const CONCERN_GROUPS: readonly { id: string; title: string; hint: string; look: SheetLook; ids: readonly string[] }[] = [
  { id: 'personality', title: 'Расстройства личности', hint: 'пограничное, нарциссическое, избегающее, зависимое и другие',
    look: { hue: PAPER_HUE.teal, sign: 'ribbon' }, ids: ['bpd', 'narcissism', 'cluster_c', 'other_personality_disorders'] },
  { id: 'mood', title: 'Настроение, тревога, травма', hint: 'депрессия, тревога, ОКР, адаптация, ПТСР',
    look: { hue: PAPER_HUE.sky, sign: 'leaf' }, ids: ['depression', 'anxiety', 'ocd', 'adjustment_disorder', 'ptsd'] },
  { id: 'habits', title: 'Еда и зависимости', hint: 'расстройства пищевого поведения, зависимости',
    look: { hue: PAPER_HUE.clay, sign: 'wheel' }, ids: ['eating_disorders', 'addictions'] },
  { id: 'relations', title: 'Пары и отношения', hint: 'работа с парой, повторяющийся выбор партнёра',
    look: { hue: PAPER_HUE.peach, sign: 'together' }, ids: ['couples', 'relationship_patterns'] },
  { id: 'age', title: 'Возраст и особенности', hint: 'младенцы, дети и подростки, пожилые, нейроотличные клиенты',
    look: { hue: PAPER_HUE.straw, sign: 'grown' }, ids: ['infant_regulation', 'adolescents', 'older_adults', 'neurodivergence'] },
  { id: 'other', title: 'Другие запросы', hint: 'с чем ещё приходят клиенты', look: { hue: CONCERNS_HUE, sign: 'beads' }, ids: [] },
];
const groupOf = (id: string) => (CONCERN_GROUPS.find((g) => g.ids.includes(id)) ?? CONCERN_GROUPS[CONCERN_GROUPS.length - 1]).id;

/** Статьи вкладки группами по типу запроса; пустую отсеет buildReference. */
export function concernGroups(guides: ConcernGuide[]): ReferenceGroup[] {
  return CONCERN_GROUPS.map((g) => ({
    key: g.id, title: g.title, hint: g.hint, look: g.look,
    items: guides.filter((c) => groupOf(c.id) === g.id).map((c) => ({ kind: 'concern' as const, id: c.id, name: c.name, sub: c.goal, ...concernGuideLook(c.id) })),
  }));
}

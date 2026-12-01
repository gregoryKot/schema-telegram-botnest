// Вкладка «Запросы»: статьи о том, с чем приходят клиенты (shared/…/guide/concerns/). Одна сворачиваемая группа, её подпись
// и подсказка отвечают «что это и зачем» до первого тапа; бумага и знак — свои у статьи (CONCERN_HUE, CONCERN_SIGN).
import type { ConcernGuide } from '../../../../shared/src/schemaTherapy/guide';
import {
  PAPER_HUE,
  type PaperHue,
  type SheetLook,
} from '../../../../shared/src/theme/entityLook';
import type { GuideSign } from '../../components/art/guideSignsModel';
import type { ReferenceGroup } from './guideReferenceModel';

export const CONCERNS_HUE: PaperHue = PAPER_HUE.teal;

/** Знак статьи: ПРЛ — Ribbon (из крайности в крайность), нарциссизм — Spotlight (видимость вместо связи), депрессия — Leaf,
 *  кластер C — знак капитуляции (чужое впереди своего), истерическое и параноидное — знак гиперкомпенсации (копинг заслоняет уязвимость), дети и подростки — Grown (рост к Здоровому Взрослому),
 *  пары — Together (двое рядом), ПТСР — Shield (защита, которой не дали), РПП — Wheel (замкнутый круг),
 *  нейроотличные клиенты — Beads (разные бусины на одной нити), паттерны в отношениях — Roots (корни выбора партнёра), родитель и младенец — ChildCare (забота рядом), зависимости — Scales (две стороны на весах). */
export const CONCERN_SIGN: Record<string, GuideSign> = {
  bpd: 'ribbon',
  narcissism: 'spotlight',
  depression: 'leaf',
  anxiety: 'looming',
  ocd: 'check',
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

/** Оттенок статьи; новая статья без строки здесь остаётся бирюзой — сверку держит guideReferenceHues.test.ts. */
export const CONCERN_HUE: Record<string, PaperHue> = {
  bpd: PAPER_HUE.teal,
  narcissism: PAPER_HUE.lilac,
  depression: PAPER_HUE.sky,
  anxiety: PAPER_HUE.rose,
  ocd: PAPER_HUE.clay,
  adjustment_disorder: PAPER_HUE.moss,
  cluster_c: PAPER_HUE.sage,
  other_personality_disorders: PAPER_HUE.plum,
  adolescents: PAPER_HUE.straw,
  couples: PAPER_HUE.peach,
  ptsd: PAPER_HUE.sage,
  eating_disorders: PAPER_HUE.sky,
  neurodivergence: PAPER_HUE.lilac,
  relationship_patterns: PAPER_HUE.clay,
  infant_regulation: PAPER_HUE.peach,
  addictions: PAPER_HUE.plum,
  older_adults: PAPER_HUE.moss,
};

export const concernGuideLook = (id: string): SheetLook => ({
  hue: Object.hasOwn(CONCERN_HUE, id) ? CONCERN_HUE[id] : CONCERNS_HUE,
  sign: Object.hasOwn(CONCERN_SIGN, id) ? CONCERN_SIGN[id] : undefined,
});

export const CONCERNS_TITLE = 'С чем приходят клиенты';
export const CONCERNS_HINT =
  'Как запрос выглядит в жизни, откуда берётся, с чем его путают и что о нём знают исследования';

/** Статьи вкладки одной группой; пустую отсеет buildReference. */
export function concernGroups(guides: ConcernGuide[]): ReferenceGroup[] {
  return [
    {
      key: 'concerns',
      title: CONCERNS_TITLE,
      hint: CONCERNS_HINT,
      fold: true,
      look: { hue: CONCERNS_HUE },
      items: guides.map((c) => ({
        kind: 'concern',
        id: c.id,
        name: c.name,
        sub: c.goal,
        ...concernGuideLook(c.id),
      })),
    },
  ];
}

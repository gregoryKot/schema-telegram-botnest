// Поиск словами о своём состоянии («мне плохо», «паника», «не хочу жить») в режиме клиента: первой
// строкой — вход в «Мне очень плохо» (правило №7). Полнота важнее точности: лишняя строка дёшева.
import { detectCrisis } from '../../../../shared/src/utils/crisisMarkers';
import { normalizeSearchText } from '../../../../shared/src/utils/searchNormalize';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import type { CmdRow } from './cmdRow';
import type { PaletteInput } from './paletteInput';

export const HELP_GROUP = 'Помощь рядом';

const HELP_PATTERNS: RegExp[] = [
  // Недописанное слово не ждёт: «пани», «помо».
  /(^|[^а-я])(плохо?(?![а-я])|хренов|хуже\s+некуда|пани(к|ч|(?![а-я]))|помо(щ|г|(?![а-я]))|спасит|кризис|невыносим|отчаян|безысходн|истерик)/,
  /(не\s+могу\s+(так\s+)?больше|больше\s+(так\s+)?не\s+могу|не\s+справля|нет\s+(больше\s+)?сил|сил\s+(больше\s+)?нет)/,
  /телефон[а-я]*\s+довер|горяч[а-я]*\s+лини|(^|[^a-zа-я])(sos|сос)(?![a-zа-я])/,
];

export function isHelpQuery(query: string): boolean {
  const text = normalizeSearchText(query);
  return detectCrisis(query) || HELP_PATTERNS.some((re) => re.test(text));
}

/** Строка «Мне очень плохо»; в кабинете терапевта нет — там первым стоит лист о риске (guideRows.ts). */
export function helpRows({ query, therapist, therapistMode, run }: PaletteInput): CmdRow[] {
  if ((therapist && therapistMode) || !isHelpQuery(query)) return [];
  return [{
    key: 'action:crisis', kind: 'action', group: HELP_GROUP, label: 'Мне очень плохо', sub: 'Телефоны доверия',
    mark: { sign: ENTITY_LOOK.sos.sign }, search: '', noRecent: true, action: run.crisis,
  }];
}

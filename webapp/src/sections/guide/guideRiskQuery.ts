// Запрос терапевта о суицидальном риске («порезы», «режет себя», «хочет умереть»): лист о риске идёт первым, что бы
// ни весили остальные. Словарь detectCrisis написан от первого лица, здесь — третье лицо и недописанное слово.
// Полнота важнее точности: лишний лист сверху дёшев, пропущенный — нет.
import { detectCrisis } from '../../../../shared/src/utils/crisisMarkers';
import { normalizeSearchText } from '../../../../shared/src/utils/searchNormalize';
import type { ReferenceItem } from './guideReferenceModel';

const RISK_SHEET_ID = 'suicidal_thoughts';

const SELF = '(себя|себе|вены|руки|ноги|кожу)';
const CUT = '(ре(жу|жет|жут|жешь)|реза(ть|л|ла|ет)|порежет)';
const KILL = 'уб(ить|ьет|ивает|ил|ила)';
const RISK_PATTERNS: RegExp[] = [
  /суиц|самоуб|самоповр|самопорез|самотравм|самоистяз|аутоагресс|порез(?!в)/,
  new RegExp(`(^|\\s)(${CUT}\\s+${SELF}|${SELF}\\s+${CUT})`),
  new RegExp(`(^|\\s)(${KILL}\\s+себя|себя\\s+${KILL})`),
  /(вред|боль)\S*\s+(самому |самой )?себе|себе\s+(вред|боль)/,
  // «хочет ум…» — уже риск: недописанное слово не ждёт. «хочет уметь» — нет.
  /хо(ч|т)\S*\s+(\S+\s+)?(ум(?!е[тлю]|н)|смерт|сдох)/,
  /не\s+хо(ч|т)\S*\s+(\S+\s+)?жить|жить\s+(\S+\s+)?не\s+хо(ч|т)/,
  /(мысл|дума|желани|говор)\S*\s+(о\s+)?(смерт|умереть)/,
  /поконч\S*\s+с\s+(соб|жизн)/,
  // Страх смерти — тревога, у неё свои листы.
  /^(?!.*(страх|бо(ит|юс|яз|ял))).*умереть/,
];

/** Запрос похож на вопрос о суицидальном риске или самоповреждении. */
export function isRiskQuery(query: string): boolean {
  const text = normalizeSearchText(query);
  return detectCrisis(query) || RISK_PATTERNS.some((re) => re.test(text));
}

/** Лист о суицидальном риске. */
export const isRiskSheet = (item: ReferenceItem): boolean => item.kind === 'note' && item.id === RISK_SHEET_ID;

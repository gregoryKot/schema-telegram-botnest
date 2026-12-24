/**
 * Порывы «Разбор случая» — шаг 5, мультивыбор до трёх чипов. Один тап решает
 * две задачи разом: заполняет поле карточки режима «что тянет сделать» и
 * подсказывает режим-кандидат (pickCandidateMode): действие называет часть
 * точнее, чем чувство, выбранное воротами (тот же принцип
 * «поверхностное переживание ведёт в другую семью», что у SECOND_DOORS в
 * modeBodyCues.ts — только не через тело, а через действие).
 *
 * IMPULSE_SECOND_DOOR — не новая таксономия режимов, а прикладная эвристика
 * поверх уже существующей: дом режима остаётся тем, что задан
 * MODE_TEST_GROUPS/findTestGroupByModeId (правило №4 CLAUDE.md — денормали-
 * зованное соответствие проверяется тестом-сверкой, несуществующий modeId
 * уронит caseImpulses.test.ts).
 */
import type { CaseChip } from './caseBodyChips';

export const CASE_IMPULSES: CaseChip[] = [
  { id: 'impulse_close', label: 'Свернуть разговор' },
  { id: 'impulse_phone', label: 'Уйти в телефон, в ленту' },
  { id: 'impulse_silence', label: 'Молчать и терпеть' },
  { id: 'impulse_perfect', label: 'Сделать идеально, лишь бы не придрались' },
  { id: 'impulse_sharp', label: 'Сказать резко' },
  { id: 'impulse_postpone', label: 'Отложить и не начинать' },
  { id: 'impulse_agree', label: 'Согласиться, лишь бы не спорить' },
  { id: 'impulse_own', label: 'Своё…' },
];

/**
 * Порыв → modeId вероятной второй двери. Ключа нет у «Своё…» и у «Отложить…»:
 * откладывание бывает и Недисциплинированным Ребёнком, и Избегающим Защитником
 * («тяжесть, всё откладываю» в modeBodyCues.ts) — за человека не угадываем.
 */
export const IMPULSE_SECOND_DOOR: Record<string, string> = {
  impulse_close: 'avoidant_protector',
  impulse_phone: 'detached_self_soother',
  impulse_silence: 'compliant_surrenderer',
  impulse_perfect: 'perfectionistic_oc',
  impulse_sharp: 'angry_child',
  impulse_agree: 'compliant_surrenderer',
};

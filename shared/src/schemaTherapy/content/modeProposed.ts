import type { Mode } from '../types';

// Неофициальные (предложенные позже) режимы — только для справочника терапевта (#2079): не входят в MODE_GROUPS и
// ALL_MODES, поэтому их нет в выборе режима клиентом, карточках и тестах режимов. Сводка — [Эдвардс, 2022].

/** Стиль копинга по сводке Эдвардса; `rumination` — повторяющееся непродуктивное мышление. */
export type ProposedModeStyle =
  | 'coping_surrender'
  | 'coping_avoidance'
  | 'coping_overcompensation'
  | 'rumination';

export type ProposedMode = Mode & {
  style: ProposedModeStyle;
  /** Группа MODE_GROUPS, чью бумагу и знак берёт лист режима; нет — общий вид режимов. */
  groupId?: string;
};

const m = (
  style: ProposedModeStyle,
  id: string,
  name: string,
  emoji: string,
  short: string,
): ProposedMode => ({
  id,
  name,
  emoji,
  short,
  style,
  groupId: style === 'rumination' ? undefined : style,
});

export const PROPOSED_MODES: ProposedMode[] = [
  m(
    'coping_surrender',
    'self_pity_victim',
    'Жалеющий Себя',
    '😔',
    'Страдание и обида на судьбу вместо действия',
  ),
  m(
    'coping_surrender',
    'self_sacrificer',
    'Жертвенный Спасатель',
    '🛟',
    'Спасает других ценой себя',
  ),
  m(
    'coping_surrender',
    'reassurance_seeker',
    'Ищущий Заверений',
    '🔁',
    'Снова и снова спрашивает, что всё в порядке',
  ),
  m(
    'coping_avoidance',
    'passive_resistor',
    'Пассивный Сопротивленец',
    '🐢',
    'Соглашается вслух и тихо не делает',
  ),
  m(
    'coping_avoidance',
    'rolling_stone',
    'Перекати-поле',
    '🍂',
    'Уходит раньше, чем что-то станет важным',
  ),
  m(
    'coping_avoidance',
    'spaced_out_protector',
    'Рассеянный Защитник',
    '🌫️',
    'Туман, сонливость, «меня здесь нет»',
  ),
  m(
    'coping_avoidance',
    'deceptive_protector',
    'Лукавый Защитник',
    '🎭',
    'Полуправда, чтобы не встретиться со стыдом',
  ),
  m(
    'coping_overcompensation',
    'complaining_protector',
    'Жалующийся Защитник',
    '🗯️',
    'Жалуется и отвергает любую помощь',
  ),
  m(
    'coping_overcompensation',
    'strong_independent',
    'Сильный и Независимый',
    '🗿',
    'Никому не нужен и ни в ком не нуждается',
  ),
  m(
    'coping_overcompensation',
    'social_overcompensator',
    'Весёлая Маска',
    '🎉',
    'Показная лёгкость и радость на людях',
  ),
  m(
    'coping_overcompensation',
    'comic_protector',
    'Шутливый Защитник',
    '🃏',
    'Шутка уводит от трудной темы',
  ),
  m(
    'coping_overcompensation',
    'hypervigilant_clinger',
    'Цепляющийся',
    '🪢',
    'Держится за близкого при угрозе расставания',
  ),
  m(
    'coping_overcompensation',
    'care_seeking',
    'Добивающийся Заботы',
    '🩹',
    'Требует заботы и давит, чтобы её получить',
  ),
  m(
    'coping_overcompensation',
    'detached_self_stimulator',
    'Отстранённый Самостимулятор',
    '🎢',
    'Азарт и риск поверх пустоты',
  ),
  m(
    'coping_overcompensation',
    'rebel',
    'Бунтарь',
    '✊',
    'Непокорность как способ быть собой',
  ),
  m(
    'rumination',
    'over_analyzer',
    'Гипераналитик',
    '🧩',
    'Бесконечные «почему» и «а что если»',
  ),
  m(
    'rumination',
    'catastrophiser',
    'Катастрофизатор',
    '🌪️',
    'Из мелочи выводит худший исход',
  ),
  m(
    'rumination',
    'counterfactual_ruminator',
    'Переигрывающий Прошлое',
    '⏪',
    'Крутит «если бы тогда…»',
  ),
  m(
    'rumination',
    'post_mortem_ruminator',
    'Разбирающий Встречи',
    '🔍',
    'После встречи ищет, где опозорился',
  ),
  m(
    'rumination',
    'depressive_ruminator',
    'Пессимистичный Руминатор',
    '🌧️',
    'Пережёвывает своё уныние и его причины',
  ),
  m(
    'rumination',
    'social_comparison_ruminator',
    'Сравнивающий Себя',
    '⚖️',
    'Сравнивает себя с другими не в свою пользу',
  ),
  m(
    'rumination',
    'angry_ruminator',
    'Злопамятный',
    '🔥',
    'Снова и снова переживает обиду и месть',
  ),
  m(
    'rumination',
    'overcompensatory_daydreamer',
    'Мечтатель',
    '☁️',
    'Грёзы об успехе вместо шагов к нему',
  ),
];

export function getProposedModeById(id: string): ProposedMode | undefined {
  return PROPOSED_MODES.find((p) => p.id === id);
}

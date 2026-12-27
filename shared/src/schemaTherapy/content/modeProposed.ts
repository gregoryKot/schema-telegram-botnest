import type { Mode } from '../types';

// Неофициальные (предложенные позже) режимы — только для справочника терапевта (#2079): не входят в MODE_GROUPS и
// ALL_MODES, поэтому их нет в выборе режима клиентом, карточках и тестах режимов. Сводка — [Эдвардс, 2022], режимы SMI-3 — [Мамали, 2026], неофициальные схемы — schemaProposed.ts, зависимость — [Лэйси, 2024].

/** Вид режима по сводке Эдвардса: детский (`child` — уязвимые и сердитые, `healthy` — здоровые), копинг;
 *  `rumination` — повторяющееся непродуктивное мышление; `critic` — режимы Критика (табл. 1 Эдвардса). Вид, совпавший с группой MODE_GROUPS, — её бумага и знак. */
export type ProposedModeStyle =
  | 'child'
  | 'healthy'
  | 'coping_surrender'
  | 'coping_avoidance'
  | 'coping_overcompensation'
  | 'rumination'
  | 'critic';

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

// prettier-ignore
export const PROPOSED_MODES: ProposedMode[] = [
  m('child', 'rejected_child', 'Отвергнутый Ребёнок', '🚪', 'Чувствует, что он не нужен и его чувства неважны'),
  m('child', 'terrified_child', 'Охваченный Ужасом Ребёнок', '😱', 'Ужас после угроз, нападений, страшных ссор'),
  m('child', 'abused_child', 'Подвергшийся Насилию Ребёнок', '🩻', 'Ждёт нового насилия и предательства'),
  m('child', 'desperate_child', 'Отчаявшийся Ребёнок', '🕳️', 'Невыносимая боль и нет надежды, что станет легче'),
  m('child', 'spoiled_child', 'Избалованный Ребёнок', '👑', 'Уверен, что ему положено всё и без усилий'),
  m('healthy', 'authentic_child', 'Подлинный Ребёнок', '🧭', 'Живёт и чувствует по-настоящему, от себя'),
  m('healthy', 'contented_child', 'Довольный Ребёнок', '🛋️', 'Тихий покой: потребности сейчас удовлетворены'),
  m('healthy', 'playful_child', 'Играющий Ребёнок', '🪁', 'Спонтанная игра и веселье'),
  m('healthy', 'creative_child', 'Творческий Ребёнок', '🎨', 'Природное любопытство и творчество'),
  m('coping_surrender', 'self_pity_victim', 'Жалеющий Себя', '😔', 'Страдание и обида на судьбу вместо действия'),
  m('coping_surrender', 'self_sacrificer', 'Жертвенный Спасатель', '🛟', 'Спасает других ценой себя'),
  m('coping_surrender', 'reassurance_seeker', 'Ищущий Заверений', '🔁', 'Снова и снова спрашивает, что всё в порядке'),
  m('coping_avoidance', 'passive_resistor', 'Пассивный Сопротивленец', '🐢', 'Не сотрудничает и не делает полезных шагов'),
  m('coping_avoidance', 'rolling_stone', 'Перекати-поле', '🍂', 'Не может ни на чём остановиться и связать себя'),
  m('coping_avoidance', 'spaced_out_protector', 'Рассеянный Защитник', '🌫️', 'Туман, сонливость, «меня здесь нет»'),
  m('coping_avoidance', 'deceptive_protector', 'Лукавый Защитник', '🎭', 'Полуправда, чтобы не встретиться со стыдом'),
  m('coping_overcompensation', 'complaining_protector', 'Жалующийся Защитник', '🗯️', 'Жалуется и отвергает любую помощь'),
  m('coping_overcompensation', 'strong_independent', 'Сильный и Независимый', '🗿', 'Никому не нужен и ни в ком не нуждается'),
  m('coping_overcompensation', 'social_overcompensator', 'Весёлая Маска', '🎉', 'Показная лёгкость и радость на людях'),
  m('coping_overcompensation', 'comic_protector', 'Шутливый Защитник', '🃏', 'Шутка уводит от трудной темы'),
  m('coping_overcompensation', 'hypervigilant_clinger', 'Цепляющийся', '🪢', 'Держится за близкого при угрозе расставания'),
  m('coping_overcompensation', 'care_seeking', 'Добивающийся Заботы', '🩹', 'Обаянием, беспомощностью или болезнью вынуждает заботиться'),
  m('coping_overcompensation', 'detached_self_stimulator', 'Отстранённый Самостимулятор', '🎢', 'Азарт и риск поверх пустоты'),
  m('coping_overcompensation', 'rebel', 'Бунтарь', '✊', 'Непокорность как способ быть собой'),
  m('rumination', 'over_analyzer', 'Гипераналитик', '🧩', 'Бесконечные «почему» и «а что если»'),
  m('rumination', 'catastrophiser', 'Катастрофизатор', '🌪️', 'Из мелочи выводит худший исход'),
  m('rumination', 'counterfactual_ruminator', 'Переигрывающий Прошлое', '⏪', 'Крутит «если бы тогда…»'),
  m('rumination', 'post_mortem_ruminator', 'Разбирающий Встречи', '🔍', 'После встречи ищет, где опозорился'),
  m('rumination', 'depressive_ruminator', 'Пессимистичный Руминатор', '🌧️', 'Прокручивает поражение и безнадёжность'),
  m('rumination', 'social_comparison_ruminator', 'Сравнивающий Себя', '⚖️', 'Сравнивает себя с другими не в свою пользу'),
  m('rumination', 'angry_ruminator', 'Злопамятный', '🔥', 'Снова и снова переживает обиду и месть'),
  m('rumination', 'overcompensatory_daydreamer', 'Мечтатель', '☁️', 'Грёзы об успехе вместо шагов к нему'),
  m('rumination', 'covert_compulsive_oc', 'Скрытый Компульсивный Гиперконтролёр', '🔢', 'Мысленный ритуал гасит «плохую» мысль'),
  m('rumination', 'body_checker', 'Проверяющий Тело', '🪞', 'Часами проверяет внешность в зеркале'),
  m('rumination', 'threat_image_ruminator', 'Руминатор Образов Угрозы', '🚨', 'Застревает на образах-сигналах опасности'),
  m('coping_overcompensation', 'eating_disordered_oc', 'Гиперконтролёр Еды и Веса', '📏', 'Жёсткие правила еды и цель веса любой ценой'),
  m('critic', 'neglectful_critic', 'Пренебрегающий Критик', '🫥', 'Рядом, но недосягаем: потребности будто неважны'),
  m('critic', 'indulgent_critic', 'Потакающий Критик', '🍭', 'Разрешает всё и не ставит пределов'),
  m('critic', 'naive_critic', 'Наивный Критик', '🎈', 'Не учит, что хорошо и что плохо, и не даёт опоры'),
  m('critic', 'overanxious_critic', 'Сверхтревожный Критик', '⚠️', 'Внушает, что мир опасен'),
  m('critic', 'overprotective_critic', 'Гиперопекающий Критик', '🧸', 'Внушает: без него не справиться и не понять своих чувств'),
  m('critic', 'invalidating_critic', 'Обесценивающий Критик', '🙈', 'Внушает, что чувства и опыт не отражают реальность'),
  m('critic', 'rejecting_critic', 'Отвергающий Критик', '✋', 'Отталкивает в ответ на тягу к близости'),
  m('critic', 'abandoning_critic', 'Покидающий Критик', '🚶', 'Внезапно исчезает и оставляет в одиночестве'),
  m('critic', 'blaming_critic', 'Обвиняющий Критик', '👉', 'Винит за поступки и за «плохую натуру»'),
  m('critic', 'shaming_critic', 'Стыдящий Критик', '🫣', 'Раз за разом стыдит и унижает'),
  m('critic', 'controlling_critic', 'Контролирующий Критик', '🎛️', 'Отдаёт приказы и не терпит возражений'),
  m('critic', 'abusive_critic', 'Жестокий Критик', '⛓️', 'Нападает и причиняет боль'),
  m('critic', 'chaotic_critic', 'Хаотичный Критик', '🌀', 'Непредсказуем и пугает: всё время настороже'),
  m('child', 'alienated_child', 'Отчуждённый Ребёнок', '🏝️', 'Чувствует себя чужим и непонятым среди людей'),
  m('child', 'anxious_child', 'Тревожный Ребёнок', '😧', 'Ждёт беды, болезни, катастрофы'),
  m('child', 'non_individualized_child', 'Неотделившийся Ребёнок', '🧶', 'Не чувствует себя отдельным от близкого'),
  m('child', 'failed_child', 'Неуспешный Ребёнок', '🥉', 'Ждёт, что не получится, как у других'),
  m('child', 'intimidated_child', 'Запуганный Ребёнок', '🫨', 'Подчиняется, чтобы не было гнева и наказания'),
  m('child', 'parentified_child', 'Ребёнок-Опекун', '🧺', 'Забота о других заменила заботу о себе'),
  m('child', 'attention_demanding_child', 'Требующий Внимания Ребёнок', '🔔', 'Ему нужно, чтобы заметили и одобрили'),
  m('child', 'pessimistic_child', 'Пессимистичный Ребёнок', '🌘', 'Ждёт, что всё пойдёт плохо'),
  m('child', 'inhibited_child', 'Скованный Ребёнок', '🤐', 'Держит чувства при себе, спонтанность под замком'),
  m('child', 'panicking_child', 'Паникующий Ребёнок', '🧨', 'Боится, что чувства вырвутся и всё рухнет'),
  m('child', 'bad_child', 'Плохой Ребёнок', '🥀', 'Переживает себя плохим и заслуживающим наказания'),
  m('child', 'over_diligent_child', 'Сверхстарательный Ребёнок', '📚', 'Старается изо всех сил, отдыха нет'),
  m('child', 'short_falling_child', 'Не Дотягивающий Ребёнок', '🪜', 'Всё время не дотягивает до планки'),
  m('child', 'grandiose_child', 'Грандиозный Ребёнок', '🦚', 'Ставит себя выше других и правил'),
  m('child', 'aggrieved_child', 'Обиженный Ребёнок', '😒', 'Злится, что отдаёт больше, чем получает'),
  m('child', 'protesting_child', 'Протестующий Ребёнок', '🪧', 'Злится в ответ на наказание и упрёки себе'),
  m('child', 'rebellious_child', 'Бунтующий Ребёнок', '📢', 'Злится на давление и требования'),
  m('child', 'sulking_child', 'Дующийся Ребёнок', '🌩️', 'Злость молча: обида и надутое молчание'),
  m('critic', 'punitive_lecturer', 'Обличающий Критик', '☝️', 'Указывает другим на недостатки и ждёт кары'),
  m('coping_overcompensation', 'idealizer', 'Идеализатор', '💐', 'Видит в людях только хорошее вопреки недоверию'),
  m('coping_overcompensation', 'daredevil', 'Сорвиголова', '🏍️', 'Рискует так, будто опасности нет'),
  m('coping_overcompensation', 'emotional_daredevil', 'Эмоциональный Сорвиголова', '🌊', 'Нарочно отпускает чувства, будто контроль не нужен'),
  m('coping_overcompensation', 'slacker', 'Обломов', '🛌', 'Никаких планок: будто стараться незачем'),
  m('coping_overcompensation', 'over_merciful', 'Всепрощающий', '🤲', 'Прощает всем всё, даже то, что прощать нельзя'),
  m('coping_overcompensation', 'self_permissive', 'Позволяющий Себе Всё', '🍰', 'Ни в чём себя не упрекает и не ограничивает'),
  m('coping_overcompensation', 'over_humble', 'Сверхскромный', '🙇', 'Принижает себя и свои заслуги'),
  m('coping_overcompensation', 'emotional_excessiveness', 'Чрезмерно Эмоциональный', '🎇', 'Чувства напоказ и через край'),
  m('coping_overcompensation', 'winner', 'Победитель', '🏆', 'Нужно выигрывать, проигрыш — всегда чужая вина'),
  m('coping_avoidance', 'addictive_protector', 'Зависимый Защитник', '💊', 'Глушит боль веществом или поведением'),
  m('coping_avoidance', 'avoidant_colluding', 'Покрывающий Защитник', '🧱', 'Прячет зависимость от других и от себя'),
  m('child', 'victimized_child', 'Ребёнок-Жертва', '🥺', 'Детская боль от несправедливости'),
  m('child', 'confused_child', 'Растерянный Ребёнок', '❓', 'Не понимает, кто он, внутри хаос'),
  m('child', 'disconnected_child', 'Оторванный Ребёнок', '🔌', 'Чужой непонятному миру вокруг'),
  m('coping_overcompensation', 'pretender', 'Притворщик', '🎩', 'Будто с «кто я» и устройством мира всё ясно'),
];

export function getProposedModeById(id: string): ProposedMode | undefined {
  return PROPOSED_MODES.find((p) => p.id === id);
}

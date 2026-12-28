// Режим простыми словами: «часть, которая …» на экранах пути; клиническое имя идёт второй строкой.
// Фразы — настоящее время о «части» (без рода читателя), без оценок; сверка с MODE_GROUPS — тестом.

export const MODE_PLAIN_WORDS: Readonly<Record<string, string>> = {
  vulnerable_child: 'боится и ждёт защиты',
  lonely_child: 'чувствует одиночество даже среди людей',
  abandoned_child: 'боится, что близкие уйдут',
  humiliated_child: 'стыдится себя и боится, что отвергнут',
  dependent_child: 'боится решать без чужой помощи',
  angry_child: 'злится, когда нужное остаётся без ответа',
  stubborn_child: 'упирается, когда давят',
  enraged_child: 'вспыхивает так, что трудно остановиться',
  impulsive_child: 'хочет получить своё прямо сейчас',
  undisciplined_child: 'бросает скучное и трудное на полпути',
  compliant_surrenderer: 'соглашается, лишь бы не было конфликта',
  helpless_surrenderer: 'опускает руки и ждёт, что решат другие',
  detached_protector: 'отключает чувства',
  detached_self_soother: 'отвлекает от чувств',
  avoidant_protector: 'уводит подальше от того, что может ранить',
  angry_protector: 'отталкивает злостью, чтобы не подпускать близко',
  self_aggrandiser: 'ставит себя выше других',
  overcontroller: 'старается держать всё под контролем',
  perfectionistic_oc: 'перепроверяет, чтобы не было ни одной ошибки',
  suspicious_oc: 'ищет подвох и скрытую угрозу',
  invincible_oc: 'не показывает слабости',
  flagellating_oc: 'наказывает себя заранее, чтобы опередить чужое наказание',
  compulsive_oc: 'повторяет одни и те же действия, чтобы унять тревогу',
  worrying_oc: 'заранее перебирает, что может пойти не так',
  scolding_oc: 'отчитывает других, чтобы держать их под контролем',
  bully_attack: 'нападает и запугивает, чтобы добиться своего',
  manipulative: 'добивается своего окольными путями',
  predator: 'холодно устраняет то, в чём видит угрозу',
  attention_seeker: 'ищет внимания и похвалы',
  pollyanna: 'убеждает, что всё хорошо и проблемы нет',
  demanding_critic: 'требует больше и лучше',
  punitive_critic: 'ругает и стыдит',
  guilt_critic: 'внушает вину за отказ и за свои желания',
  happy_child: 'радуется и играет',
  healthy_adult: 'смотрит спокойно и заботится',
  good_parent: 'поддерживает и успокаивает',
};

/** «часть, которая …»; пусто — режима нет в таблице. Порыв «в телефон» называет способ точнее. */
export function modePlainPart(
  modeId: string,
  impulseIds: readonly string[] = [],
): string {
  const words =
    modeId === 'detached_self_soother' && impulseIds.includes('impulse_phone')
      ? 'уводит в телефон'
      : MODE_PLAIN_WORDS[modeId];
  return words ? `часть, которая ${words}` : '';
}

/** Короткое имя для фраз карты; у остальных режимов — полное. */
export const MODE_SHORT_NAMES: Readonly<Record<string, string>> = {
  detached_self_soother: 'Самоутешитель',
};

/** «Кому нужна поддержка»: дательный падеж (короткого имени, где оно есть). */
export const MODE_DATIVE: Readonly<Record<string, string>> = {
  vulnerable_child: 'Уязвимому Ребёнку',
  lonely_child: 'Одинокому Ребёнку',
  abandoned_child: 'Покинутому Ребёнку',
  humiliated_child: 'Униженному Ребёнку',
  dependent_child: 'Зависимому Ребёнку',
  angry_child: 'Сердитому Ребёнку',
  stubborn_child: 'Упрямому Ребёнку',
  enraged_child: 'Разъярённому Ребёнку',
  impulsive_child: 'Импульсивному Ребёнку',
  undisciplined_child: 'Недисциплинированному Ребёнку',
  compliant_surrenderer: 'Послушному Капитулянту',
  helpless_surrenderer: 'Беспомощному Капитулянту',
  detached_protector: 'Отстранённому Защитнику',
  detached_self_soother: 'Самоутешителю',
  avoidant_protector: 'Избегающему Защитнику',
  angry_protector: 'Гневному Защитнику',
  self_aggrandiser: 'Самовозвеличивателю',
  overcontroller: 'Гиперконтролёру',
  perfectionistic_oc: 'Перфекционисту-Гиперконтролёру',
  suspicious_oc: 'Подозрительному Гиперконтролёру',
  invincible_oc: 'Неуязвимому Гиперконтролёру',
  flagellating_oc: 'Самобичующему Гиперконтролёру',
  compulsive_oc: 'Компульсивному Гиперконтролёру',
  worrying_oc: 'Беспокоящемуся Гиперконтролёру',
  scolding_oc: 'Ругающему Гиперконтролёру',
  bully_attack: 'Агрессору',
  manipulative: 'Манипулятору',
  predator: 'Хищнику',
  attention_seeker: 'Ищущему Внимания и Одобрения',
  pollyanna: 'Поллианне',
  demanding_critic: 'Требовательному Критику',
  punitive_critic: 'Карающему Критику',
  guilt_critic: 'Внушающему Вину Критику',
  happy_child: 'Счастливому Ребёнку',
  healthy_adult: 'Здоровому Взрослому',
  good_parent: 'Хорошему Родителю',
};

/** Карающий Критик: с ним не спорят, готовая фраза говорится себе. */
export const PUNITIVE_MODE_ID = 'punitive_critic';

export const buildPunitiveSupport = (
  tr: (ty: string, vy: string) => string,
) => ({
  note: 'Спорить с этим голосом в одиночку не нужно.',
  about:
    'Это голос, который ругает и стыдит. Спорить с ним в одиночку не нужно.',
  title: tr('Скажи это себе, а не ему', 'Скажите это себе, а не ему'),
  phrase: '«Сейчас тяжело. Ошибка не делает меня плохим человеком.»',
});

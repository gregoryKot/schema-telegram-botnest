import {
  modeRef,
  phaseRef,
  techniqueRef,
  type PathTemplateBuilder,
} from './types';

/** Краткий курс на 50 сессий: раскладка протокола Bamelis et al. (2014). */
export const buildBrief50Template: PathTemplateBuilder = () => ({
  id: 'brief50',
  name: 'Краткий курс, 50 сессий',
  summary:
    '40 еженедельных сессий в первый год и 10 ежемесячных встреч во второй',
  essence:
    'Раскладка протокола, по которому схема-терапию проверяли при расстройствах личности: кластера C, параноидном, гистрионном и нарциссическом [Bamelis et al., 2014].\nПозиция терапевта сдвигается по ходу курса: сначала инициатива у него, потом клиент применяет техники сам.',
  timing:
    'Сессии 1–6, 7–24 и 25–40 идут раз в неделю, сессии 41–50 — раз в месяц [Bamelis et al., 2014].',
  phases: [
    {
      id: 'intro',
      name: 'Введение, связь, концептуализация',
      goal: 'Познакомить с моделью, установить связь и собрать концептуализацию на языке режимов',
      therapist:
        'Знакомит с моделью, расспрашивает об истории и строит концептуализацию в модели режимов — не дольше шести сессий.',
      stance:
        'Инициатива у терапевта. Ограниченное родительство здесь — безопасная привязанность, похвала, поощрение игры, границы и открытость терапевта в своих реакциях.',
      weeks: 6,
      weeksFrom: 'source',
      sessionsHint: 'сессии 1–6',
      transition: [
        'Концептуализация в модели режимов собрана',
        'Клиент узнаёт себя в карте режимов',
      ],
      mistakes: [
        'Затягивать оценку дольше шести сессий',
        'Строить концептуализацию по одним опросникам',
      ],
      recommended: [
        techniqueRef('mode_map'),
        techniqueRef('limited_reparenting'),
        phaseRef('assessment'),
        phaseRef('safety'),
      ],
      guidePhaseIds: ['assessment', 'safety'],
      look: 'assessment',
    },
    {
      id: 'past',
      name: 'Копинг и работа с прошлым',
      goal: 'Ослабить копинг и переработать прошлое в эмпирической работе',
      therapist:
        'Ослабляет копинг, ведёт рескриптинг и работу с пустым стулом; стулья начинаются вместе с рескриптингом.',
      stance:
        'Терапевт сам оспаривает Карающего Критика на пустом стуле, вмешивается в рескриптинг и применяет эмпатическую конфронтацию.',
      weeks: 18,
      weeksFrom: 'source',
      sessionsHint: 'сессии 7–24',
      transition: [
        'Клиент сам переписывает сцены и ведёт диалоги режимов',
        'Карающий Критик звучит слабее',
      ],
      mistakes: [
        'Конфронтировать копинг без валидации его функции',
        'Вести только эмпирическую работу и не переносить её в жизнь',
      ],
      recommended: [
        techniqueRef('imagery_rescripting'),
        techniqueRef('chairwork'),
        techniqueRef('empathic_confrontation'),
        modeRef('punitive_critic'),
        modeRef('vulnerable_child'),
        phaseRef('awareness'),
        phaseRef('healing'),
      ],
      guidePhaseIds: ['awareness', 'healing'],
      look: 'awareness',
    },
    {
      id: 'present',
      name: 'Настоящее и новые паттерны',
      goal: 'Перенести изменения в сегодняшнюю жизнь',
      therapist:
        'Держит фокус на настоящей жизни клиента и на прорыве поведенческих паттернов.',
      stance: 'Клиент постепенно применяет техники сам, терапевт отступает.',
      weeks: 16,
      weeksFrom: 'source',
      sessionsHint: 'сессии 25–40',
      transition: [
        'Клиент сам распознаёт режимы и выбирает, как ответить',
        'Вне терапии держится новое поведение',
      ],
      mistakes: [
        'Оставаться «родителем», когда пора быть тренером',
        'Продлевать терапию из-за схемы Самопожертвования самого терапевта',
      ],
      recommended: [
        techniqueRef('pattern_breaking'),
        techniqueRef('behavioral_experiment'),
        modeRef('healthy_adult'),
        phaseRef('managing'),
        phaseRef('autonomy'),
      ],
      guidePhaseIds: ['managing', 'autonomy'],
      look: 'managing',
    },
    {
      id: 'boosters',
      name: 'Ежемесячные поддерживающие встречи',
      goal: 'Закрепить изменения, пока встречи становятся редкими',
      therapist:
        'Проводит десять поддерживающих встреч — раз в месяц, на втором году.',
      stance: 'Клиент применяет техники сам, терапевт поддерживает.',
      weeks: 43,
      weeksFrom: 'estimate',
      sessionsHint: 'сессии 41–50, раз в месяц',
      transition: [
        'Клиент справляется с триггерами между встречами',
        'Срок окончания оговорён заранее',
      ],
      mistakes: [
        'Оборвать терапию резко',
        'Не работать с покинутостью, которую поднимает окончание',
      ],
      recommended: [
        'note:ending_phase/points',
        phaseRef('autonomy', 'transition'),
      ],
      guidePhaseIds: ['autonomy'],
      look: 'autonomy',
    },
  ],
  caveats: [
    'Протокол задаёт переход номером сессии. Критерии перехода и частые ошибки взяты из сводной карты пути — это практический вывод, а не часть протокола.',
    'Шесть сессий на введение, историю и концептуализацию — из описания протокола [Bamelis et al., 2012].',
  ],
  sources:
    'Bamelis L.L.M., Evers S.M.A.A., Spinhoven P., Arntz A. Results of a Multicenter Randomized Controlled Trial of the Clinical Effectiveness of Schema Therapy for Personality Disorders. Am J Psychiatry, 2014, 171(3), 305–322, doi:10.1176/appi.ajp.2013.12040518, [Bamelis et al., 2014], Bamelis L.L.M., Evers S.M.A.A., Arntz A. Design of a multicentered randomized controlled trial on the clinical and cost effectiveness of schema therapy for personality disorders. BMC Public Health, 2012, 12, 75, doi:10.1186/1471-2458-12-75, [Bamelis et al., 2012]',
});

import type { ModeGroup } from '../types';
import { MODE_GROUP_HUE, toneHex } from '../../theme/entityHue';
import { OVERCOMPENSATION_MODE_ITEMS } from './modeGroupsOvercompensation';

// Единственный источник контента схема-терапии (правило №3 CLAUDE.md):
// раньше дублировался построчно в обоих фронтендах, теперь берут отсюда.

// ─── 36 Modes (schema-therapy.ru/modes, МИСТ) ──────────────────────────────

export const MODE_GROUPS: ModeGroup[] = [
  {
    id: 'child',
    group: 'Детские режимы',
    color: toneHex(MODE_GROUP_HUE.child),
    items: [
      // Уязвимые
      {
        id: 'vulnerable_child',
        name: 'Уязвимый Ребёнок',
        emoji: '🥺',
        short: 'Грусть, страх и беспомощность, которым нужны защита и утешение',
      },
      {
        id: 'lonely_child',
        name: 'Одинокий Ребёнок',
        emoji: '😞',
        short: 'Одиноко даже среди людей, и кажется, что никто не поймёт',
      },
      {
        id: 'abandoned_child',
        name: 'Покинутый Ребёнок',
        emoji: '💔',
        short: 'Паника, когда близкий отдаляется, и боль от того, что обижали',
      },
      {
        id: 'humiliated_child',
        name: 'Униженный Ребёнок',
        emoji: '😶‍🌫️',
        short: 'Стыд за себя и страх, что, узнав ближе, отвергнут',
      },
      {
        id: 'dependent_child',
        name: 'Зависимый Ребёнок',
        emoji: '🫂',
        short: 'Без чужой поддержки страшно решать и справляться',
      },
      // Агрессивные
      {
        id: 'angry_child',
        name: 'Сердитый Ребёнок',
        emoji: '😤',
        short: 'Злится, когда важная потребность остаётся незакрытой',
      },
      {
        id: 'stubborn_child',
        name: 'Упрямый Ребёнок',
        emoji: '🙅',
        short: 'Упрямое сопротивление требованиям и контролю',
      },
      {
        id: 'enraged_child',
        name: 'Разъярённый Ребёнок',
        emoji: '🔴',
        short: 'Ярость, в которой теряется контроль над собой',
      },
      // Импульсивные
      {
        id: 'impulsive_child',
        name: 'Импульсивный Ребёнок',
        emoji: '⚡',
        short: 'Хватает желаемое сразу и не думает о последствиях',
      },
      {
        id: 'undisciplined_child',
        name: 'Недисциплинированный Ребёнок',
        emoji: '🌀',
        short: 'Бросает скучное и трудное на полпути',
      },
    ],
  },
  {
    id: 'coping_surrender',
    group: 'Копинг: Капитуляция',
    color: toneHex(MODE_GROUP_HUE.coping_surrender),
    items: [
      {
        id: 'compliant_surrenderer',
        name: 'Послушный Капитулянт',
        emoji: '😶',
        short: 'Соглашается со всем, чтобы избежать конфликта',
      },
      {
        id: 'helpless_surrenderer',
        name: 'Беспомощный Капитулянт',
        emoji: '🫠',
        short: 'Ощущает себя беспомощным, ждёт что другие всё решат',
      },
    ],
  },
  {
    id: 'coping_avoidance',
    group: 'Копинг: Избегание',
    color: toneHex(MODE_GROUP_HUE.coping_avoidance),
    items: [
      {
        id: 'detached_protector',
        name: 'Отстранённый Защитник',
        emoji: '🌫️',
        short: 'Отключается эмоционально, уходит в себя чтобы не чувствовать',
      },
      {
        id: 'detached_self_soother',
        name: 'Отстранённый Самоутешитель',
        emoji: '🛋️',
        short: 'Успокаивает себя через еду, экраны, привычки',
      },
      {
        id: 'avoidant_protector',
        name: 'Избегающий Защитник',
        emoji: '🚪',
        short: 'Избегает ситуаций и людей, которые могут причинить боль',
      },
      {
        id: 'angry_protector',
        name: 'Гневный Защитник',
        emoji: '😡',
        short: 'Отталкивает других злостью, защищаясь от уязвимости',
      },
    ],
  },
  {
    id: 'coping_overcompensation',
    group: 'Копинг: Гиперкомпенсация',
    color: toneHex(MODE_GROUP_HUE.coping_overcompensation),
    items: OVERCOMPENSATION_MODE_ITEMS,
  },
  {
    id: 'critic',
    group: 'Критикующие режимы',
    color: toneHex(MODE_GROUP_HUE.critic),
    items: [
      {
        id: 'demanding_critic',
        name: 'Требовательный Критик',
        emoji: '😬',
        short: 'Внутренний голос завышенных требований и критики',
      },
      {
        id: 'punitive_critic',
        name: 'Карающий Критик',
        emoji: '😠',
        short: 'Жёсткое внутреннее осуждение и приговоры себе',
      },
      {
        id: 'guilt_critic',
        name: 'Внушающий Вину Критик',
        emoji: '😔',
        short:
          'Голос долга перед другими: вызывает вину за собственные потребности и за отказ',
      },
    ],
  },
  {
    id: 'healthy',
    group: 'Здоровые режимы',
    color: toneHex(MODE_GROUP_HUE.healthy),
    items: [
      {
        id: 'happy_child',
        name: 'Счастливый Ребёнок',
        emoji: '😄',
        short: 'Радость и игра там, где спокойно и безопасно',
      },
      {
        id: 'healthy_adult',
        name: 'Здоровый Взрослый',
        emoji: '🌿',
        short: 'Взвешенные решения, забота о себе и других',
      },
      {
        id: 'good_parent',
        name: 'Хороший Родитель',
        emoji: '💚',
        short: 'Внутренний поддерживающий голос, ободряет и успокаивает',
      },
    ],
  },
];

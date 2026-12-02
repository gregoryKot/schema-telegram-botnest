// Названия в тексте заметок «Для терапевта» без связи в поле: ключи `note:<id>→<id>` и `technique:note:<id>→<id>`.
import type { KbGap } from './gaps';

export const NOTE_TEXT_MENTIONS_WITHOUT_LINK: Readonly<Record<string, KbGap>> =
  {
    'note:questionnaires→emotional_inhibition': {
      kind: 'theory',
      why: 'перечень шкал YSQ-R: заметка объясняет нумерацию опросника, а не работу со схемой',
    },
    'note:questionnaires→emotion_inhibition_fear': {
      kind: 'theory',
      why: 'перечень шкал YSQ-R: заметка объясняет нумерацию опросника, а не работу со схемой',
    },
    'technique:note:therapist_wellbeing→mindfulness': {
      kind: 'theory',
      why: '«Осознанность самого терапевта» — бытовое слово о внимательности, а не отсылка к технике',
    },
    'note:problem_analysis_modes→approval_seeking': {
      kind: 'theory',
      why: '«в поиск одобрения» — поведение клиента в режиме, а не схема Поиск одобрения',
    },
    'note:self_disclosure→vulnerability': {
      kind: 'theory',
      why: '«сила, потом уязвимость» — бытовое слово о раскрытии терапевта, не схема Уязвимость',
    },
    'note:complex_trauma→mistrust': {
      kind: 'theory',
      why: '«Недоверие к себе» после травмы — бытовое значение, а не схема Недоверие / Ожидание жестокого обращения',
    },
    'note:child_group→dependence': {
      kind: 'theory',
      why: 'критерий отбора в группу: речь о химической зависимости, а не о схеме Зависимость / Беспомощность',
    },
    'note:limited_reparenting_style→dependence': {
      kind: 'theory',
      why: 'зависимость клиента от заботы терапевта как риск метода, а не схема Зависимость / Беспомощность',
    },
  };

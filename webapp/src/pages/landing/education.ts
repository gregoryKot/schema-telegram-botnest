export type EducationItem = { year: string; title: string; place: string; placeUrl?: string; note: string };
export type EducationGroup = { title: string; open: boolean; items: EducationItem[] };

// Группы по типу; основа (высшее и подходы) раскрыта сразу, остальное — по тапу.
export const EDUCATION_GROUPS: EducationGroup[] = [
  {
    title: 'Высшее образование',
    open: true,
    items: [
      {
        year: 'с 2024',
        title: 'Психология · бакалавриат',
        place: 'Московский институт психоанализа',
        placeUrl: 'https://inpsycho.ru',
        note: 'профиль «Психотерапия качества жизни»',
      },
    ],
  },
  {
    title: 'Подходы',
    open: true,
    items: [
      {
        year: '2025',
        title: 'Схема-терапия',
        place: 'Базовый курс «Практик схема-терапии»',
        placeUrl: 'https://psylaz.ru/pst/',
        note: '47 часов · преп. М. А. Лазарев',
      },
      {
        year: '2025–26',
        title: 'Когнитивно-поведенческая терапия',
        place: 'МАНП',
        placeUrl: 'https://manp.academy/',
        note: 'расширенный курс, 288 часов · преп. Ю. Горячева, президент АДБТ',
      },
      {
        year: '2026',
        title: 'Майндфулнесс и медитация',
        place: 'Школа Осознанности',
        placeUrl: 'https://mindfulness-school.ru',
        note: 'инструкторская программа MMTTP, 275 часов · в процессе',
      },
    ],
  },
  {
    title: 'Нейроотличия',
    open: false,
    items: [
      {
        year: '2026',
        title: 'Психотерапия взрослых с СДВГ',
        place: 'Обучающий курс · «Сад»',
        placeUrl: 'https://cognitionsgarden.ru/course_adhd',
        note: '56 академических часов · преп. Е. Янке и М. Пошибайлов · в процессе',
      },
      {
        year: '2026',
        title: 'Аутизм и СДВГ у взрослых',
        place: 'Интенсив «Работа с сочетанием аутизма и СДВГ у взрослых»',
        placeUrl: 'https://arnconnect.org/intensive-ausdvg',
        note: '9 академических часов · преп. З. Соколова',
      },
    ],
  },
  {
    title: 'Конференции',
    open: false,
    items: [
      {
        year: '2025',
        title: 'Всероссийская конференция по схема-терапии',
        place: '«Объединяющая сила схема-терапии»',
        note: 'третья конференция, 20–22 ноября · участие',
      },
      {
        year: '2026',
        title: 'Конференция «Бум на СДВГ»',
        place: '«Где моё внимание?» и «Сад»',
        note: 'онлайн, 9–11 октября',
      },
    ],
  },
];

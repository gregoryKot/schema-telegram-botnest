// Главы экрана: подписи, зачем каждая, знак и оттенок. Соседние по списку не красятся в один тон.
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { PAPER_HUE, type PaperHue } from '../../../../../shared/src/theme/signKeys';
import type { FcChapterKey } from '../../../../../shared/src/therapy/fullConcept/types';

export interface FcChapter {
  id: FcChapterKey;
  title: string;
  sub: string;
  /** Зачем глава и что даёт следующим. */
  about: string;
  sign: SignKey;
  hue: PaperHue;
}

export const FC_SCREEN_CHAPTERS: FcChapter[] = [
  { id: 'person', title: 'Человек и запрос', sub: 'кто это и с чем обращение', about: 'Портрет и запрос. К запросу потом привязываются трудности и цели.', sign: 'talk', hue: PAPER_HUE.peach },
  { id: 'life', title: 'Жизнь сейчас', sub: 'шесть сфер и трудности', about: 'Где жизнь сейчас держится, а где нет. Отсюда берутся трудности, случаи и цели.', sign: 'wheel', hue: PAPER_HUE.straw },
  { id: 'roots', title: 'Откуда это', sub: 'детство и потребности', about: 'Что было нужно ребёнку и чего не досталось. Отсюда понятно, откуда взялись схемы.', sign: 'roots', hue: PAPER_HUE.sage },
  { id: 'schemas', title: 'Главные схемы', sub: 'что повторяется чаще всего', about: 'Несколько схем в фокусе. Они связывают детство с нынешними трудностями.', sign: 'layers', hue: PAPER_HUE.plum },
  { id: 'modes', title: 'Режимы', sub: 'дети, Критик, копинги и Взрослый', about: 'Как схемы выглядят в моменте: кому больно, кто давит, кто защищает и что уже здорово.', sign: 'cluster', hue: PAPER_HUE.sky },
  { id: 'cycles', title: 'Как это повторяется', sub: 'от события до схемы', about: 'Собирает записанное в одну цепочку и показывает, где вмешаться.', sign: 'beads', hue: PAPER_HUE.lilac },
  { id: 'relation', title: 'Мы с клиентом', sub: 'что во мне и что между нами', about: 'Что включается в терапевте и насколько клиент подпускает. От этого зависит темп работы.', sign: 'together', hue: PAPER_HUE.mauve },
  { id: 'goals', title: 'Цели', sub: 'что должно измениться', about: 'Превращает разбор в план: что менять, чем и как проверять.', sign: 'horizon', hue: PAPER_HUE.teal },
];

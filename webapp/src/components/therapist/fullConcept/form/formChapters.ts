// Главы «Концептуализации по вопросам»: шесть вместо восьми, тем же видом, что у «Полной».
import { PAPER_HUE } from '../../../../../../shared/src/theme/signKeys';
import type { FcChapter } from '../fcChapterList';

export const FORM_CHAPTERS: FcChapter[] = [
  { id: 'f-request', title: 'Клиент и запрос', sub: 'кто это и с чем обращение', about: 'Коротко о человеке, его словами о жалобе и первая гипотеза.', sign: 'talk', hue: PAPER_HUE.peach },
  { id: 'f-schemas', title: 'Схемы и детство', sub: 'что стоит за проблемой', about: 'Какие схемы держат проблему и какие воспоминания с ними связаны.', sign: 'roots', hue: PAPER_HUE.sage },
  { id: 'f-modes', title: 'Режимы', sub: 'Ребёнок, копинги и Критик', about: 'Кому больно, чего не хватает, чем человек защищается и кто на него давит.', sign: 'cluster', hue: PAPER_HUE.sky },
  { id: 'f-life', title: 'Как это в жизни', sub: 'поведение и его цена', about: 'Что человек делает в трудной ситуации и чем это кончается для него и близких.', sign: 'beads', hue: PAPER_HUE.lilac },
  { id: 'f-work', title: 'Ход терапии', sub: 'цель, план и что сделано', about: 'Куда идём, что уже сделано и где трудно самому терапевту.', sign: 'horizon', hue: PAPER_HUE.teal },
  { id: 'f-super', title: 'Супервизия', sub: 'запрос и что вынесли', about: 'С чем идти на супервизию и что из неё вышло. Клиент этого не видит.', sign: 'together', hue: PAPER_HUE.mauve },
];

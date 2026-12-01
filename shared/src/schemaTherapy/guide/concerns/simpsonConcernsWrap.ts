import { buildBpdGuide } from './bpd';
import { buildClusterCGuide } from './cluster_c';
import { buildNeurodivergenceGuide } from './neurodivergence';
import { buildPtsdGuide } from './ptsd';
import type { ConcernGuide, ConcernGuideBuilder } from './types';

const cat = <T>(a: T[] | undefined, b: T[]): T[] => [...(a ?? []), ...b];

/** Досбор четырёх запросов из книги Симпсон (РПП): карта docs/guide-sources/Симпсон.md, пачка 33. Файлы статей не растут. */
const withSources = (
  g: ConcernGuide,
  chapters: string,
): ConcernGuide['sources'] => `${g.sources}, [Симпсон, гл. ${chapters}]`;

export const buildClusterCWithSimpson: ConcernGuideBuilder = (tr) => {
  const g = buildClusterCGuide(tr);
  return {
    ...g,
    comorbidity: cat(g.comorbidity, [
      'При РПП Гиперконтролёр — основной режим расстройств кластера C, и коморбидность высока: около 70% людей с РПП имеют расстройство личности [Симпсон, гл. 5, 17].',
      'Избегающее расстройство личности ухудшает исходы РПП и повышает рецидивы, а избегающие черты часто предшествуют РПП и остаются после снятия симптомов. Поэтому при коморбидности схема-терапию и КПТ объединяют [Симпсон, гл. 17].',
    ]),
    formats: cat(g.formats, [
      'Группа из одних избегающих и обсессивно-компульсивных участников ведёт к отчуждению и избеганию при слабом вызове; лучше смесь копингов и разные черты личности [Симпсон, гл. 15].',
    ]),
    sources: withSources(g, '5, 15, 17'),
  };
};

export const buildNeurodivergenceWithSimpson: ConcernGuideBuilder = (tr) => {
  const g = buildNeurodivergenceGuide(tr);
  return {
    ...g,
    more: cat(g.more, [
      'РПП вторично к СДВГ или аутизму: особенности развития заносят на карту режимов как «части я». Аутизм часто соответствует Гиперконтролёру или творческой детской части (в книге Креативному Ребёнку), СДВГ — Импульсивному и Недисциплинированному Ребёнку. Это уводит от диагноза к работе с режимами [Симпсон, гл. 4].',
      'Рядом с РПП заметно чаще встречаются СДВГ и расстройство аутистического спектра [Симпсон, гл. 4].',
    ]),
    sources: withSources(g, '4'),
  };
};

export const buildPtsdWithSimpson: ConcernGuideBuilder = (tr) => {
  const g = buildPtsdGuide(tr);
  return {
    ...g,
    more: cat(g.more, [
      'При РПП и тяжёлой травме, когда эмоции трудно регулировать, сначала снижают возбуждение и учат переносить эмоции. Рескриптинг начинают с образа без обидчика: безопасная среда и удовлетворение потребностей ребёнка, затем переходят к конфронтации [Симпсон, гл. 7].',
      'Искажённый образ тела при РПП бывает телесным воспоминанием травмы и сенсорным опытом стыдящего Критика; работу начинают с внимания к привычным реакциям тела [Симпсон, гл. 5].',
    ]),
    sources: withSources(g, '5, 7'),
  };
};

export const buildBpdWithSimpson: ConcernGuideBuilder = (tr) => {
  const g = buildBpdGuide(tr);
  return {
    ...g,
    comorbidity: cat(g.comorbidity, [
      'ПРЛ рядом с РПП: в группе смесь пограничных черт у участников полезна, суицидальность участника — критерий нецелесообразности группы. В случае гл. 12 ПРЛ сочеталось с избегающим расстройством личности [Симпсон, гл. 12, 15].',
    ]),
    sources: withSources(g, '12, 15'),
  };
};

import type { ModeGuide, ModeGuideBuilder } from '../types';

// Режимы справочника, у которых в табл. 1 SMI-3 [Мамали, 2026] есть своё имя (#2079): пункт «Подробнее» и метка.
const SMI3_NAMES: Record<string, string> = {
  humiliated_child:
    'В опроснике SMI-3 этому режиму соответствует Inferior/Ashamed Child — уязвимый детский режим схемы Дефективность / Стыд [Мамали, 2026].',
  dependent_child:
    'В опроснике SMI-3 режим сохранён как уязвимый детский режим схемы Зависимость / Беспомощность [Мамали, 2026].',
  strong_independent:
    'В опроснике SMI-3 близкий режим — Hyper-Autonomous, копинг-инверсия схем Покинутость / Нестабильность, Покорность, Зависимость / Беспомощность, Спутанность, Поиск одобрения и Самопожертвование [Мамали, 2026].',
  comic_protector:
    'В табл. 1 SMI-3 близкий режим стоит дважды: Funny Protector — среди избегающих, Clown — среди инверсий, с длинным списком схем [Мамали, 2026].',
};

export const withSmi3Name = (g: ModeGuide): ModeGuide => {
  const line = SMI3_NAMES[g.modeId];
  if (!line) return g;
  return {
    ...g,
    more: [...(g.more ?? []), line],
    sources: `${g.sources}, [Мамали, 2026]`,
  };
};

export const withSmi3Names = (
  builders: ModeGuideBuilder[],
): ModeGuideBuilder[] =>
  builders.map((build) => (tr) => build(tr).map(withSmi3Name));

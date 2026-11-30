import type { TechniqueGuide, TechniqueGuideBuilder } from '../types';
import { buildAttunementNeedsTechniques as base } from './attunementNeeds';

/** К `more` техники healthy_adult_three_chairs: третий стул наблюдателя при конфликте ценностей (Келлогг, гл. 5). */
export const threeChairsMoreKellogg: string[] = [
  'Третий стул как позиция наблюдателя. Когда выбор оказался конфликтом ценностей, клиента сажают между двумя сторонами «посредником» (в примере Гликауф-Хьюз — между собой и отцом). Отсюда видно обе стороны: клиент признаёт несправедливость критики, понимает чувства другого и сам выбирает, каким хочет быть. Так растёт наблюдающее «Эго», а умение смотреть на себя со стороны Келлогг связывает с психическим здоровьем [Келлогг, гл. 5].',
];

/** `healthy_adult_three_chairs` с дополнением Келлогга: основной файл (в бейслайне размера) не растёт. */
export const buildAttunementNeedsTechniquesKellogg: TechniqueGuideBuilder = (
  tr,
) =>
  base(tr).map((t): TechniqueGuide =>
    t.id !== 'healthy_adult_three_chairs'
      ? t
      : {
          ...t,
          more: [...(t.more ?? []), ...threeChairsMoreKellogg],
          sources: `${t.sources}, [Келлогг, гл. 5]`,
        },
  );

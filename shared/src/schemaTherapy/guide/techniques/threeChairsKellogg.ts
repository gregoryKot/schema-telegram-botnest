import type { TechniqueGuide, TechniqueGuideBuilder } from '../types';
import { buildAttunementNeedsTechniques as base } from './attunementNeeds';

/** К `more` техники healthy_adult_three_chairs: третий стул наблюдателя при конфликте ценностей (Келлогг, гл. 5). */
export const threeChairsMoreKellogg: string[] = [
  'Третий стул как позиция наблюдателя. Если выбор оказался конфликтом ценностей, клиента сажают на третий стул — «посредником» между двумя сторонами (в примере Гликауф-Хьюз: между собой и отцом).\nОтсюда видны обе стороны. Клиент признаёт, что его упрёки отцу были несправедливы, понимает чувства другого и сам выбирает, каким хочет быть. Так растёт наблюдающее «Эго»; Гликауф-Хьюз считает способность наблюдать за собой одним из признаков психического здоровья [Келлогг, гл. 5].',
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

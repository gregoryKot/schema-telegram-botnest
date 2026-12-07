import { pluralRu } from '../../../../../../shared/src/utils/pluralRu';
import { ownTemplateSize, ownTemplateWeeks, type OwnTemplateBody } from '../../../../../../shared/src/therapy/path/ownTemplate';
import { pathTemplateWeeks, type PathTemplate } from '../../../../../../shared/src/therapy/path/templates';

/** «N фаз · M нед.»: число фаз и, если у каждой есть срок, недели целиком. */
export function phasesSizeText(phases: number, weeks: number | null): string {
  return `${phases} ${pluralRu(phases, 'фаза', 'фазы', 'фаз')}${weeks == null ? '' : ` · ${weeks} нед.`}`;
}

/** Строка шаблона в выборе. */
export function templateSize(t: PathTemplate): string {
  return phasesSizeText(t.phases.length, pathTemplateWeeks(t));
}

/** Строка своего шаблона: фазы, недели и пункты плана. */
export function ownTemplateSizeText(body: OwnTemplateBody): string {
  const { phases, items } = ownTemplateSize(body);
  const base = phasesSizeText(phases, ownTemplateWeeks(body));
  return items ? `${base} · ${items} ${pluralRu(items, 'пункт', 'пункта', 'пунктов')}` : base;
}

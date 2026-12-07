import type { OwnTemplateView } from '../../../../../../shared/src/therapy/path/ownTemplate';
import type { PathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { ownTemplateSizeText, templateSize } from './templateSize';

/** Выбор «Пустой путь» в списке. */
export const EMPTY_ID = '';

export interface CreateOption { id: string; name: string; sub: string[] }

/** Что уходит в создание пути: встроенный шаблон (null — пустой путь) или личный по id. */
export type CreateChoice =
  | { kind: 'builtin'; template: PathTemplate | null }
  | { kind: 'own'; ownTemplateId: number };

export const ownOptionId = (id: number) => `own:${id}`;

export const builtInOptions = (templates: PathTemplate[]): CreateOption[] =>
  templates.map((t) => ({ id: t.id, name: t.name, sub: [t.summary, t.timing, templateSize(t)] }));

export const ownOptions = (own: OwnTemplateView[]): CreateOption[] =>
  own.map((t) => ({ id: ownOptionId(t.id), name: t.name, sub: [ownTemplateSizeText(t.body)] }));

export const emptyOption: CreateOption = { id: EMPTY_ID, name: 'Пустой путь', sub: ['Без фаз: каждую фазу добавляют вручную'] };

/** Выбранная строка → что создавать; чужой или пропавший id — пустой путь. */
export function resolveChoice(picked: string, templates: PathTemplate[], own: OwnTemplateView[]): CreateChoice {
  const ownHit = own.find((t) => ownOptionId(t.id) === picked);
  if (ownHit) return { kind: 'own', ownTemplateId: ownHit.id };
  return { kind: 'builtin', template: templates.find((t) => t.id === picked) ?? null };
}

/** После удаления своего шаблона выбранный им остаётся не может: выбор уходит на первый встроенный. */
export function pickedAfterDelete(picked: string, deletedId: number, templates: PathTemplate[]): string {
  return picked === ownOptionId(deletedId) ? (templates[0]?.id ?? EMPTY_ID) : picked;
}

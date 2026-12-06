import { OWN_TEMPLATE_NAME_MAX } from './ownTemplate';

export const OWN_TEMPLATE_DEFAULT_NAME = 'Мой шаблон';

/** Название по умолчанию: имя встроенного шаблона, из которого собран путь, иначе «Мой шаблон». */
export function defaultOwnTemplateName(
  builtInName: string | null | undefined,
): string {
  const name = builtInName?.trim();
  return name
    ? name.slice(0, OWN_TEMPLATE_NAME_MAX)
    : OWN_TEMPLATE_DEFAULT_NAME;
}

import { parseSearchQuery, textTokens } from '../../../../shared/src/search/searchQuery';
import type { Tr } from '../../../../shared/src/needs/types';

/** Пустая выдача: запрос из одних служебных слов («режим», «как») не искался, и «не нашлось» было бы неправдой. */
export function emptySearchText(query: string, tr: Tr): string {
  return textTokens(query).length > 0 && parseSearchQuery(query).length === 0
    ? tr('Слишком общий запрос — добавь название или ситуацию', 'Слишком общий запрос — добавьте название или ситуацию')
    : 'Ничего не нашлось';
}

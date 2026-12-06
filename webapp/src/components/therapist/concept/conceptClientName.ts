// Подписи концептуализации с именем клиента: имя не склоняется (ошибки на нерусских и редких именах),
// поэтому стоит в именительном падеже — «Анна», «Схема · Анна»; без имени — нейтрально, без «клиента».
import { clientOwnName, type ClientNameSource } from '../../../../../shared/src/therapy/clientInitials';

/** Псевдоним или имя клиента карточки; без имени (и без клиента) — null. */
export const conceptClientName = (c: ClientNameSource | null): string | null => (c ? clientOwnName(c) : null);

/** Вкладки листа записи: имя (или «В карточке») и «В методе». */
export function recordParts(name: string | null) {
  return [{ id: 'client' as const, label: name ?? 'В карточке' }, { id: 'method' as const, label: 'В методе' }];
}

/** Надзаголовок листа записи: «Схема · Анна» / «Режим · в карточке». */
export function recordSheetLabel(kind: 'schema' | 'mode', name: string | null): string {
  return `${kind === 'schema' ? 'Схема' : 'Режим'} · ${name ?? 'в карточке'}`;
}

/** Подпись своего названия режима: «так режим называет Анна»; без имени — «своё название режима». */
export function modeAliasNote(name: string | null): string {
  return name ? `так режим называет ${name}` : 'своё название режима';
}

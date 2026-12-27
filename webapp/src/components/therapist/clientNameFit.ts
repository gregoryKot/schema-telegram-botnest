// Длинное имя в шапке карточки клиента (b30): кегль меньше, чтобы имя было видно целиком
// (на телефоне — в две-три строки), а не обрезалось многоточием.
const LONG = 24;

function isLongClientName(name: string): boolean {
  return name.trim().length > LONG;
}

/** Классы заголовка имени. */
export function clientNameClass(name: string): string {
  return isLongClientName(name) ? 'ds-h3 tk-name tk-name--long' : 'ds-h2 tk-name';
}

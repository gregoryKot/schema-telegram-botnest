import { CLIENT_CODE_RE } from '../../../../shared/src/utils/clientRef';

/** Клиент открытой карточки (/cabinet/<код>[/вкладка]): лист из ⌘K идёт ему. С других адресов — пусто. */
export function sheetClient(pathname: string): { client?: string } {
  const code = /^\/cabinet\/([^/]+)/.exec(pathname)?.[1];
  return code && CLIENT_CODE_RE.test(code) ? { client: code } : {};
}

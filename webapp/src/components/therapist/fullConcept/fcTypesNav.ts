// Переходы вокруг вопроса: соседи плашками и ссылка в справочник.
import type { Doc } from './fcTypes';

export interface FcTab {
  to: string;
  label: string;
  current: boolean;
  /** «+ …» — ссылкой; create добавляет запись перед переходом. */
  add?: boolean;
  create?: (d: Doc) => Doc;
}

export interface FcAbout {
  kind: 'schema' | 'mode';
  id: string;
}

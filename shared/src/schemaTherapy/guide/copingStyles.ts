// Три стиля копинга — одно описание на все места: колонки таблицы «Справочника», лист схемы, значки
// на холсте. У стиля один знак (SignArt, ключ из SIGN_KEYS) и оттенок своей группы режимов.
import { modeGroupLook } from '../../theme/entityLook';
import type { PaperHue, SignKey } from '../../theme/signKeys';
import type { SchemaCoping } from './types';

export type CopingStyleId = keyof SchemaCoping;

export interface CopingStyle {
  id: CopingStyleId;
  label: string;
  /** Что человек делает со схемой — строка-пояснение у знака. */
  gist: string;
  sign: SignKey;
  /** Оттенок группы режимов этого копинга: подпись, полоска у клетки. */
  hue: PaperHue;
}

/** Стиль по id: тип не даёт спросить неизвестный стиль. */
export const COPING_STYLE: Record<CopingStyleId, CopingStyle> = {
  surrender: {
    id: 'surrender',
    label: 'Капитуляция',
    gist: 'живёт так, будто схема права',
    sign: 'coping_surrender',
    hue: modeGroupLook('coping_surrender').hue,
  },
  avoidance: {
    id: 'avoidance',
    label: 'Избегание',
    gist: 'обходит всё, что может её включить',
    sign: 'coping_avoidance',
    hue: modeGroupLook('coping_avoidance').hue,
  },
  overcompensation: {
    id: 'overcompensation',
    label: 'Гиперкомпенсация',
    gist: 'ведёт себя так, будто верно обратное',
    sign: 'coping_overcompensation',
    hue: modeGroupLook('coping_overcompensation').hue,
  },
};

/** Порядок — как в листе схемы: капитуляция, избегание, гиперкомпенсация. */
export const COPING_STYLES: readonly CopingStyle[] = [
  COPING_STYLE.surrender,
  COPING_STYLE.avoidance,
  COPING_STYLE.overcompensation,
];

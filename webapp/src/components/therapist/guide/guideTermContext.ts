import { createContext, useContext } from 'react';
import { getModeById, getSchemaById } from '../../../../../shared/src/schemaTherapy/schemaTherapyData';
import { getProposedModeById } from '../../../../../shared/src/schemaTherapy/content/modeProposed';
import { getProposedSchemaById } from '../../../../../shared/src/schemaTherapy/content/schemaProposed';
import { NEED_ORDER } from '../../../../../shared/src/needs/types';

/** Запись справочника за именем сущности: схема, режим, запрос, потребность или техника. */
export interface GuideTermRef { kind: 'schema' | 'mode' | 'concern' | 'need' | 'technique'; id: string }
export type GuideTermOpen = (ref: GuideTermRef) => void;

/** Открытие записи справочника из карточки клиента (GuideTermScope); вне карточки — null, имена остаются текстом. */
export const GuideTermContext = createContext<GuideTermOpen | null>(null);
export const useGuideTermOpen = (): GuideTermOpen | null => useContext(GuideTermContext);

/** Есть ли у сущности лист: схема и режим — из реестра или неофициальные; запрос и техника приходят id из самого справочника. */
export function hasGuideEntry({ kind, id }: GuideTermRef): boolean {
  if (kind === 'schema') return Boolean(getSchemaById(id) ?? getProposedSchemaById(id));
  if (kind === 'mode') return Boolean(getModeById(id) ?? getProposedModeById(id));
  if (kind === 'need') return (NEED_ORDER as readonly string[]).includes(id);
  return id !== '';
}

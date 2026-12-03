import { useState, type ReactNode } from 'react';
import {
  RELATED_GROUP_TITLE, RELATED_KINDS, RELATED_TITLE, RELATED_VISIBLE, type RelatedKind,
} from '../../../../../shared/src/schemaTherapy/guide/address/addressSlots';
import type { SheetLook } from '../../../../../shared/src/theme/entityLook';
import { GuideSection } from './GuideSection';
import { GuideLinkRows, type GuideLink } from './GuideLinkRows';
import { hasEntry, useGuideClient } from './guideClientContext';

/** Группа блока «Связано»: вид записей (он же подпись и место в порядке), адрес раздела статьи, переходы и вид их листов. */
export interface RelatedGroup {
  kind: RelatedKind; address?: string;
  /** Абзац над строками группы (у потребности — про схемы домена). */
  text?: string;
  items: GuideLink[]; action?: ReactNode; // action — «В план» у группы
  look?: (id: string) => SheetLook | null;
  /** Тап по строке — лист поверх; нет — названия строкой. */
  onOpen?: (id: string) => void;
}

/** Заметки «Для терапевта», которые ссылаются на лист (noteBacklinks): тап — лист заметки; без перехода группы нет. */
export interface NoteLinkProps { noteLinks?: GuideLink[]; onOpenNote?: (noteId: string) => void }

/**
 * Блок «Связано» — один на лист справочника: соседние листы строками со знаком, группы всегда в порядке таблицы
 * (addressSlots.ts) и под её именами. В группе видно первые пять, остальное — «Показать все (N)». Адрес — у группы или
 * у всего блока (`address`, связи техники). Пустая группа не рисуется, нет ни одной — нет и блока.
 */
export function GuideRelated({ groups, address }: { groups: RelatedGroup[]; address?: string }) {
  const shown = RELATED_KINDS.flatMap((kind) => groups.filter((g) => g.kind === kind && (g.items.length > 0 || !!g.text?.trim())));
  if (shown.length === 0) return null;
  return (
    <GuideSection title={RELATED_TITLE} address={address}>
      {shown.map((g) => <Group key={g.kind} {...g} />)}
    </GuideSection>
  );
}

function Group({ kind, address, text, action, items, look, onOpen }: RelatedGroup) {
  const [all, setAll] = useState(false);
  const client = useGuideClient();
  const rows = all ? items : items.slice(0, RELATED_VISIBLE);
  return (
    <GuideSection title={RELATED_GROUP_TITLE[kind]} address={address} text={text} action={action}>
      {!onOpen && rows.length > 0 && <p className="gd-text">{rows.map((i) => i.name).join(', ')}</p>}
      {onOpen && rows.length > 0 && <GuideLinkRows items={rows} look={look} onOpen={onOpen} marked={client ? (id) => hasEntry(client, kind, id) : undefined} />}
      {rows.length < items.length && (
        <button type="button" className="ds-link gd-all" onClick={(e) => { e.stopPropagation(); setAll(true); }}>
          Показать все ({items.length})
        </button>
      )}
    </GuideSection>
  );
}

import type { CSSProperties, ReactNode } from 'react';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { PaperEmpty } from '../art/PaperEmpty';
import { Layers, Pebbles } from '../art/PaperArt';
import '../../styles/cabinet-empty.css';

const KINDS = { diary: { hue: ENTITY_LOOK.diary.hue, art: Pebbles }, ysq: { hue: ENTITY_LOOK.ysq.hue, art: Layers } };

/** Пустая вкладка карточки клиента: знак и текст между линиями, ниже — действие (общий вид «Схем» и «Записей»). */
export function ClientEmptyPaper({ kind, title, text, children }: { kind: keyof typeof KINDS; title: string; text: ReactNode; children?: ReactNode }) {
  return (
    <div className="u-col8 pp-block tb-empty-paper" style={{ '--h': KINDS[kind].hue } as CSSProperties}>
      <PaperEmpty art={KINDS[kind].art} title={title}>{text}</PaperEmpty>
      {children}
    </div>
  );
}

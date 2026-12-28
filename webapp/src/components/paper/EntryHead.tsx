// Шапка окон входа (docs/archive/APP_2026-11.md, b06-entry): белый лист во всю ширину окна —
// надпись, заголовок и знак сущности в углу, на лавандовой плашке (лист рисует EntitySheet, здесь —
// место в окне). Один каркас на приглашения и донат; вид — paper/entryLook.ts.
//  • без надписи заголовок на узком листе встаёт рядом со знаком (ef-bare): иначе слева пустая строка;
//  • слово длиннее колонки у знака на телефоне (ef-long, hasLongWord) — знак строкой над заголовком, без
//    переноса; короткое слово не висит в конце строки («Данные и / конфиденциальность») — glue.
// Окно (Dialog) отдаёт шапке свои поля: entry-flows.css — `.sk-dialog-box:has(> .ef-head)`.
import type { ReactNode } from 'react';
import type { EntityId } from '../../../../shared/src/theme/entityLook';
import { glue } from '../../../../shared/src/utils/typo';
import { BrandMark } from '../art/BrandMark';
import { EntitySheet } from './EntitySheet';
import { hasLongWord, type WindowLook } from './entryLook';
import '../../styles/entry-flows.css';

export interface EntryHeadProps {
  look: EntityId | WindowLook;
  label?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  /** Своя картинка в углу листа вместо знака сущности (знак продукта). */
  art?: ReactNode;
}

export function EntryHead({ look, label, title, sub, art }: EntryHeadProps) {
  const text = typeof title === 'string' ? title : null;
  const cls = `ef-head-sheet ef-art${label ? '' : ' ef-bare'}${text && hasLongWord(text) ? ' ef-long' : ''}`;
  return (
    <div className="ef-head">
      <EntitySheet surface="window" look={look} label={label} title={text ? glue(text) : title} sub={sub} art={art} className={cls} />
    </div>
  );
}

/** Знак продукта без белой плитки — прямо на лавандовой плашке. */
export function EntryBrand() {
  return <span className="ef-brand"><BrandMark size={64} bare /></span>;
}

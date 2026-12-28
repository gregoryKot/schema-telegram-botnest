// Части «Что меня питает» (PracticesScreen): строка действия с «×» (удаление — вторым тапом) и оценка дня полоской.
import type { CSSProperties } from 'react';
import { SignArt } from '../art/SignArt';
import { GlyphX } from '../exercises/ExGlyphs';
import { inkVars } from '../history/needInk';
import { glueSpaces } from '../../../../shared/src/utils/typo';

export function NourishRow({ text, pending, onDelete }: { text: string; pending: boolean; onDelete: () => void }) {
  return (
    <div className="ds-card ds-card--row ds-card--tile sk-practice">
      <span className="pp-row-art" aria-hidden="true"><SignArt sign="leaf" size="row" /></span>
      <div className="sk-practice-text">{glueSpaces(text)}</div>
      {pending ? (
        <button type="button" onClick={onDelete} className="ds-link ds-link--danger sk-practice-del">Точно удалить?</button>
      ) : (
        <button type="button" onClick={onDelete} className="ds-btn ds-btn--icon sk-del" aria-label="Удалить" title="Удалить"><GlyphX /></button>
      )}
    </div>
  );
}

/** Оценка за сегодня полоской цвета данных потребности (inkVars — тот же цвет, что в колесе и на шкале трекера);
 *  число — для чтения с экрана. */
export function NeedScore({ id, score }: { id: string; score: number }) {
  const v = Math.max(0, Math.min(10, score));
  return (
    <span className="sk-need-score" role="img" aria-label={`${v}/10`} style={{ ...inkVars(id), '--score': `${v * 10}%` } as CSSProperties}>
      <i />
    </span>
  );
}

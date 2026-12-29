import type { ReactNode } from 'react';
import { SheetHead } from './SheetHead';
import '../styles/sheet-tasks.css';
import { sheetEnter } from '../hooks/openSheets';

/** Каркас оверлеев «Задания» / «Все цели»: верхняя полоса «Назад» + страница; шапку (лист-герой с заголовком) рисует экран. */
export function OverlayFrame({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  return (
    <div ref={sheetEnter} className="sk-overlay">
      <SheetHead kind="page" onBack={onBack} />
      <div className="sk-scroll">
        <div className="sk-page sk-page--tasks">{children}</div>
      </div>
    </div>
  );
}

import type { ReactNode } from 'react';
import { GlyphArrowLeft } from '../exercises/ExGlyphs';
import { CaseSupportBlock } from './CaseSupportFoot';

/**
 * Нижняя панель шага потока «Что случилось» (webapp): главная кнопка (на телефоне
 * во всю ширину, на компьютере справа), вторичное действие (children), карточка
 * поддержки и «Тяжело прямо сейчас →» (CaseSupportBlock) — на каждом экране потока
 * (правило №7 CLAUDE.md), не только там, где стоит текстовое поле. Черновик пишется
 * сам, поэтому «Дописать потом» не нужно: «Назад» на первом шаге и есть выход.
 * TertiaryLink живёт в caseLinks.tsx (иначе цикл модулей с CaseSupportFoot).
 */
export function CaseFlowFoot({
  primaryLabel, primaryDisabled, onPrimary, onStepBack, crisis, onHardNow, children,
}: {
  /** Опущен на экранах, где сам тап по варианту продвигает поток (выбор
   *  режима) — отдельной кнопки «Дальше» там нет. */
  primaryLabel?: string;
  primaryDisabled?: boolean;
  onPrimary?: () => void;
  /** «Назад» к прошлому шагу — на втором и дальше: на первом это выход, он в шапке. */
  onStepBack?: () => void;
  crisis: boolean;
  onHardNow: () => void;
  /** Вторичное действие шага («Не похоже…») — между кнопками и поддержкой. */
  children?: ReactNode;
}) {
  return (
    <>
      {primaryLabel && onPrimary && (
        <div className="ex2-foot">
          {onStepBack && <button type="button" className="ds-btn ds-btn--quiet" onClick={onStepBack}><GlyphArrowLeft /> Назад</button>}
          <span className="ex2-spacer" />
          <button type="button" className="ds-btn" disabled={primaryDisabled} onClick={onPrimary}>
            {primaryLabel}
          </button>
        </div>
      )}
      {children}
      <CaseSupportBlock crisis={crisis} onHardNow={onHardNow} />
    </>
  );
}

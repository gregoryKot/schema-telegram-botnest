// Кнопки «Дыши со мной» по этапу (BreathingPaperView): одно главное действие на этап.
import { useEffect, useRef } from 'react';
import type { BreathingViewProps } from '../../../../shared/src/practices/createBreathingCard';

type ActionProps = Pick<BreathingViewProps, 'stage' | 'text' | 'start' | 'stop' | 'onClose'>;

/** В листе (есть onClose) — кнопки окна: пара, а пока идёт дыхание — одно «Достаточно»; на итоге главная —
 *  «Закрыть». На странице — одна кнопка, во время дыхания тихая ссылка. */
export function BreathActions({ stage, text, start, stop, onClose }: ActionProps) {
  // Фокус окна — на главной кнопке: первой по порядку в листе стоит ссылка «поделиться» из карточки.
  const main = useRef<HTMLButtonElement>(null);
  useEffect(() => { main.current?.focus(); }, []);
  const act = stage === 'active' ? stop : start;
  if (!onClose) {
    const page = stage === 'active' ? 'ds-link pa-quiet pa-quiet--pad' : `ds-btn ds-btn--lg qb-main${stage === 'finished' ? ' ds-btn--secondary' : ''}`;
    return <button type="button" className={page} onClick={act}>{text.action}</button>;
  }
  const idle = stage === 'idle';
  const close = <button type="button" className={idle ? 'ds-btn ds-btn--secondary' : 'ds-btn'} onClick={onClose}>Закрыть</button>;
  return (
    <>
      {idle && close}
      <button ref={main} type="button" className={idle ? 'ds-btn' : 'ds-btn ds-btn--secondary'} onClick={act}>{text.action}</button>
      {stage === 'finished' && close}
    </>
  );
}

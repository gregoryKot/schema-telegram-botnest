// Печать листа A4 (path-print.css): лист рисуется в body только на время печати.
import { useEffect, useState } from 'react';
import '../styles/path-print.css';

export function usePrintSheet() {
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [printing]);

  // Без `afterprint` (часть мобильных веб-вью) лист остаётся в body — повторное нажатие печатает его снова.
  const print = () => (printing ? window.print() : setPrinting(true));
  return { printing, print };
}

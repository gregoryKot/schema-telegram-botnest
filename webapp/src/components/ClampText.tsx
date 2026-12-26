import { useEffect, useRef, useState, type ReactNode } from 'react';
import '../styles/clamp-text.css';

// Название, обрезанное по строкам (число строк — у className): если текст не влез,
// под ним «Читать целиком». Скринридер и без раскрытия читает его полностью.
export function ClampText({ as: Tag = 'p', className, children }: { as?: 'p' | 'h2'; className: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return;
    // Хвосты букв вылезают за низкую строку на пару пикселей — обрезкой считаем не меньше полстроки.
    const half = (parseFloat(getComputedStyle(el).lineHeight) || 20) / 2;
    const measure = () => setCut(el.scrollHeight > el.clientHeight + half);
    measure();
    void document.fonts?.ready.then(measure);
    document.fonts?.addEventListener?.('loadingdone', measure);
    window.addEventListener('resize', measure);
    return () => {
      document.fonts?.removeEventListener?.('loadingdone', measure);
      window.removeEventListener('resize', measure);
    };
  }, [children, open]);
  return (
    <>
      <Tag ref={ref} className={`${className} clamp-text${open ? ' is-open' : ''}`}>{children}</Tag>
      {cut && (
        <button type="button" className="clamp-more" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          {open ? 'Свернуть' : 'Читать целиком'}
        </button>
      )}
    </>
  );
}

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
    const measure = () => setCut(el.scrollHeight > el.clientHeight + 2);
    measure();
    void document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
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

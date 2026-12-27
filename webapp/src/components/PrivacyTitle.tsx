import { useEffect, useRef } from 'react';

/** Заголовок памятки берёт фокус сам: единственная кнопка внизу прокрутила бы памятку в конец (TherapistPrivacyDisclaimer). */
export function PrivacyTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return <h1 ref={ref} tabIndex={-1} className="ds-h2 sk-priv-title">{children}</h1>;
}

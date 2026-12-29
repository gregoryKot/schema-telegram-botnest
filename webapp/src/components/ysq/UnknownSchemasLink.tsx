import { lazy, Suspense, useState } from 'react';
import { haptic } from '../../haptic';

const YSQTestSheet = lazy(() => import('../YSQTestSheet').then(m => ({ default: m.YSQTestSheet })));

/** «Не знаю своих схем»: тест открывается поверх — выбранное и написанное под ним остаётся. */
export function UnknownSchemasLink() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ds-link sd-show-all" onClick={() => { haptic.tap(); setOpen(true); }}>
        Не знаю своих схем — пройти тест
      </button>
      {open && <Suspense fallback={null}><YSQTestSheet autoResume onClose={() => setOpen(false)} /></Suspense>}
    </>
  );
}

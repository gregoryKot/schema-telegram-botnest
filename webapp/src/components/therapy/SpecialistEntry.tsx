import { useState } from 'react';
import type { TherapyNudgePlace } from '../../../../shared/src/analytics/therapyNudge';
import { SpecialistSheet } from './SpecialistSheet';
import { trackTherapyNudge } from './trackTherapyNudge';
import { useTherapyBridgeTexts } from './useTherapyBridgeTexts';

/** Крошечная кнопка «Специалист» на карточке моста: открывает лист с рассказом о кабинете и заявкой. */
export function SpecialistEntry({ place }: { place: TherapyNudgePlace }) {
  const t = useTherapyBridgeTexts();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="th-back th-spec-btn"
        onClick={() => {
          trackTherapyNudge(place, 'specialist');
          setOpen(true);
        }}
      >
        {t.cardSpecialist}
      </button>
      {open && <SpecialistSheet onClose={() => setOpen(false)} />}
    </>
  );
}

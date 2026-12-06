import { useState } from 'react';
import { SignArt } from '../../components/art/SignArt';
import { MyPathSheet } from './MyPathSheet';

// Строка «Путь терапии» в карточке «Терапевт» профиля: появляется, только когда терапевт включил
// показ пути (relation.pathShown). Тап открывает лист с этапами и «мы здесь».
export function MyPathRow() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="ds-list-row ds-list-row--nav ds-list-row--inset ds-list-row--hover cpf-therapist-concept" onClick={() => setOpen(true)}>
        <span className="pp-row-art" aria-hidden="true"><SignArt sign="pattern_steps" size="row" /></span>
        <span className="ds-list-body">
          <span className="ds-list-title">Путь терапии</span>
          <span className="ds-sub">Этапы работы с терапевтом и где она сейчас</span>
        </span>
        <span className="ds-chev" aria-hidden="true" />
      </button>
      {open && <MyPathSheet onClose={() => setOpen(false)} />}
    </>
  );
}

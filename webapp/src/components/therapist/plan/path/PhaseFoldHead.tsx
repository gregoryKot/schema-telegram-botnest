interface Props {
  /** Номер фазы; у «Без фазы» нет. */
  num?: number;
  name: string;
  sub: string;
  open: boolean;
  onToggle: () => void;
  /** Что раскрывается — для имени кнопки: «фазу «…»», «„Без фазы“». */
  what: string;
}

/** Строка свёрнутой фазы: номер, serif-название с подписью, шеврон; вся строка — тап-зона шеврона (::after). */
export function PhaseFoldHead({ num, name, sub, open, onToggle, what }: Props) {
  return (
    <header className="ph-head">
      {num != null && <span className="ph-num" aria-hidden>{num}</span>}
      <div className="ph-title">
        <h3 className="ph-name">{name}</h3>
        {sub && <div className="ph-when">{sub}</div>}
      </div>
      <button
        type="button" className="ph-toggle" aria-expanded={open}
        aria-label={`${open ? 'Свернуть' : 'Раскрыть'} ${what}`} onClick={onToggle}
      >
        <span className="ds-fold-chev tcp-fold-chev" aria-hidden />
      </button>
    </header>
  );
}

import '../../styles/customize-head.css';

/** Ссылка «Настроить экран» в шапке (любая ширина); label — если лист про часть экрана. */
export function CustomizeLink({ onClick, label = 'Настроить экран' }: { onClick: () => void; label?: string }) {
  return <button type="button" className="ds-link cz-link" onClick={onClick}>{label}</button>;
}

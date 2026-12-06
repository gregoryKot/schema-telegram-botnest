import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';

interface Props {
  path: TherapyPath;
  busy: boolean;
  onToggle: (shown: boolean) => void;
}

/** Показ пути клиенту в тихой строке, как у «Концептуализации»: точка, видит ли клиент, и «Показать/Скрыть». */
export function PathShownToggle({ path, busy, onToggle }: Props) {
  // Офлайн-клиент (отрицательный id) без аккаунта: показывать некому.
  if (path.clientId.startsWith('-')) return null;
  const on = path.shownToClient;
  return (
    <>
      <span className={`tcp-status-dot${on ? ' is-on' : ''}`} aria-hidden="true" />
      <span className="tcp-status-text">{on ? 'Клиент видит этапы пути' : 'Клиенту путь не виден'}</span>
      <button type="button" className="ds-link tcp-status-act" disabled={busy} onClick={() => onToggle(!on)}>
        {on ? 'Скрыть' : 'Показать'}
      </button>
    </>
  );
}

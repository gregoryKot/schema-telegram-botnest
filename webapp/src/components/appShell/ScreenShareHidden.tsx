import type { ReactNode } from 'react';
import { toggleScreenShare } from './toggleScreenShare';
import { useScreenShare } from './screenShareMode';

// Единственный способ показать в кабинете чужих клиентов и личное терапевта: пока идёт
// «Показ экрана», содержимое не рендерится (или заменяется заглушкой). check-screen-share-names.
export function ScreenShareStub() {
  return (
    <div className="ds-card ss-stub" role="status">
      <p className="ds-label">Скрыто: показ экрана</p>
      <p className="ds-empty">Пока идёт показ, здесь не видно других клиентов и личных данных.</p>
      <button type="button" className="ds-btn ds-btn--secondary" onClick={() => toggleScreenShare(true)}>Выключить показ экрана</button>
    </div>
  );
}

export function ScreenShareHidden({ children, stub = false }: { children: ReactNode; stub?: boolean }) {
  if (!useScreenShare()) return <>{children}</>;
  return stub ? <ScreenShareStub /> : null;
}

import type { ReactNode } from 'react';
import { ScreenShareStub } from './ScreenShareStub';
import { useScreenShare } from './screenShareMode';

// Единственный способ показать в кабинете чужих клиентов и личное терапевта: пока идёт
// «Показ экрана», содержимое не рендерится (или заменяется заглушкой). check-screen-share-names.
export function ScreenShareHidden({ children, stub = false }: { children: ReactNode; stub?: boolean }) {
  if (!useScreenShare()) return <>{children}</>;
  return stub ? <ScreenShareStub /> : null;
}

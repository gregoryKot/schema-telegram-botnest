import type { ReactNode } from 'react';
import type { Look } from '../../../../shared/src/theme/entityLook';
import { SignArt } from '../../components/art/SignArt';
import { AuthShell } from '../login/AuthShell';
import '../../styles/auth-service.css';

// Рабочая служебная страница вне AppShell (сверка входа /auth/confirm): оболочка входа со знаком `look`.
// Исходы (готово, отказ, устарело, сбой) рисует PaperOutcome. Обращений к читателю нет: часть страниц — до входа.
// Знак — SignArt, не SignHero: SignHero тянет sceneKit и переставляет CSS-чанки (check-css-link-order).
export function ServicePage({ children, look }: { children: ReactNode; look: Look }) {
  return (
    <AuthShell hue={look.hue} className="al-2fa" art={<SignArt sign={look.sign} size="hero" />}>{children}</AuthShell>
  );
}

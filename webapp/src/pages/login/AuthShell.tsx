// Оболочка входа (docs/archive/APP_2026-11.md, b26): лист-герой оттенка экрана и форма. На
// ≥1024 — разворот: плитка героя слева во всю высоту; уже — компактный герой сверху (знак
// продукта, слоган, картинка справа), форма под ним. Один каркас на вход (LoginPage: персик и SceneEntry) и
// 2FA (небо и знак Limits). Страница живёт вне AppShell: корень сам красит экран (light-lock)
// и занимает всю ширину #root (flex-ряд, pageRoots.test.ts).
import type { ReactNode } from 'react';
import { ProductBrand } from '../../components/paper/ProductBrand';
import { hueStyle } from '../../lib/tone';
import '../../styles/auth-login.css';

export function AuthShell({ hue, art, pitch, className, children }: {
  /** Бумага героя: вход — персик 45, 2FA — небо 240. */
  hue: number;
  /** Картинка героя: сцена или знак крупно; размер задаёт слот `.al-hero-art`. */
  art: ReactNode;
  /** Слоган под знаком продукта; без него герой — знак продукта и картинка. */
  pitch?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`light-lock al-root${className ? ` ${className}` : ''}`} style={hueStyle(hue)}>
      <aside className="pp-paper al-hero">
        <ProductBrand className="al-brand" />
        <div className="al-hero-art" aria-hidden="true">{art}</div>
        {pitch && <div className="al-pitch">{pitch}</div>}
      </aside>
      <main className="al-side">
        <div className="al-form">{children}</div>
      </main>
    </div>
  );
}

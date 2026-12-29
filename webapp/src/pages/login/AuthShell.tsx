// Оболочка входа: лист-герой и форма. На ≥1024 герой слева во всю высоту, уже — сверху. Вход (LoginShell),
// 2FA, сверка (ServicePage), /link и /merge (MergeSpread), первый вход (в окне). Живёт вне AppShell, корень сам красит экран.
import type { ReactNode } from 'react';
import { ProductBrand } from '../../components/paper/ProductBrand';
import { hueStyle } from '../../lib/tone';
import '../../styles/auth-login.css';

export function AuthShell({ hue, art, pitch, className, inDialog = false, children }: {
  /** Бумага героя: вход — персик 45, 2FA — небо 240. */
  hue: number;
  /** Картинка героя: сцена или знак крупно; размер задаёт слот `.al-hero-art`. */
  art: ReactNode;
  /** Слоган под знаком продукта; без него герой — знак продукта и картинка. */
  pitch?: ReactNode;
  className?: string;
  /** Внутри окна (первый вход): знак продукта без ссылки, форма — не второй <main>. */
  inDialog?: boolean;
  children: ReactNode;
}) {
  const Side = inDialog ? 'div' : 'main';
  return (
    <div className={`light-lock al-root${className ? ` ${className}` : ''}`} style={hueStyle(hue)}>
      <aside className="pp-paper al-hero">
        <ProductBrand className="al-brand" link={!inDialog} />
        <div className="al-hero-art" aria-hidden="true">{art}</div>
        {pitch && <div className="al-pitch">{pitch}</div>}
      </aside>
      <Side className="al-side">
        <div className="al-form">{children}</div>
      </Side>
    </div>
  );
}

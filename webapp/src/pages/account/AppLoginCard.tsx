import { Link } from 'react-router-dom';
import { useTr } from '../../utils/addressForm';
import type { AccountProvider } from './ProviderRows';

/** Чьей сессией сервер одобряет вход — SITE_ACCOUNT_PROVIDERS (src/auth/login-ticket/site-login.ts). */
const CAN_CONFIRM = ['vk', 'yandex', 'max'];

/** «Аккаунт» → вход в приложении на телефоне по коду (экран /auth/confirm). Без VK ID, Яндекс ID и MAX сервер откажет — карточки нет. */
export function AppLoginCard({ providers }: { providers: AccountProvider[] }) {
  const tr = useTr();
  if (!providers.some((p) => CAN_CONFIRM.includes(p.provider))) return null;
  return (
    <section className="nt-tile aa-link aa-applogin">
      <div>
        <h2 className="aa-h">Войти в приложении на телефоне</h2>
        <p className="alc-sub">
          {tr(
            'Нажми в приложении «Войти через открытый кабинет» и введи здесь код, который оно покажет.',
            'Нажмите в приложении «Войти через открытый кабинет» и введите здесь код, который оно покажет.',
          )}
        </p>
      </div>
      <Link to="/auth/confirm" className="ds-btn ds-btn--secondary">Ввести код</Link>
    </section>
  );
}

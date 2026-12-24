// Что делать, когда войти не удалось — один блок на мини-апп и на сайт
// (правило №3 CLAUDE.md: экран-тупик у обоих фронтендов один и тот же).
//
// Два вопроса, на которые экран обязан ответить: что сделать самому и куда
// написать, если это не помогло. Раньше был ответ только на первый, а вместо
// второго стояло «напиши нам» — без имени и адреса.
//
// Обращения в тексте нет намеренно: экран показывается ДО входа, профиль ещё
// не загружен, и форма (ты/вы) неизвестна — вилку строить не из чего.
import type { HostId } from '../host/types';
import { supportContact } from '../utils/supportContact';
import { OutArrow } from './OutArrow';

// Подсказка — по площадке, все три явно. Раньше «всё, что не MAX, — Telegram»,
// и веб-хост (PWA с ярлыка, вкладка браузера) получал совет переоткрыть
// мессенджер, которого в этом сценарии нет (инцидент 31.08.2026).
const AUTH_FAILURE_HINTS: Record<HostId, string> = {
  max: 'Попробовать закрыть приложение полностью и открыть заново — MAX выдаст свежий пропуск. Не помогло — дело на нашей стороне.',
  telegram:
    'Попробовать закрыть приложение полностью и открыть заново — Telegram выдаст свежий пропуск. Не помогло — дело на нашей стороне.',
  web: 'Попробовать войти заново — кнопка ниже. Не помогло — дело на нашей стороне.',
};

export function AuthFailureHelp({ hostId }: { hostId: HostId | undefined }) {
  const { url, label } = supportContact(hostId);
  return (
    <>
      <div
        style={{
          fontSize: '0.875rem',
          color: 'var(--text-sub)',
          lineHeight: 1.6,
        }}
      >
        {AUTH_FAILURE_HINTS[hostId ?? 'web']}
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          fontSize: '0.875rem',
          fontWeight: 600,
          color: 'var(--accent)',
          textDecoration: 'none',
          // Зона нажатия ≥44 (CLAUDE.md: «одно очевидное действие»); ссылка
          // вторична по отношению к кнопке, поэтому не кнопка, а строка.
          minHeight: 44,
          padding: '0 12px',
          display: 'inline-flex',
          alignItems: 'center',
        }}
      >
        Написать автору: {label}
        <OutArrow />
      </a>
    </>
  );
}

import { PaperAlert } from '../../components/paper/PaperAlert';
import { PaperOutcome } from '../../components/paper/PaperOutcome';
import { ENTITY_LOOK } from '../../../../shared/src/theme/entityLook';
import { useTr } from '../../utils/addressForm';
import { botSigninUrl } from '../../utils/botConfig';
import { useFirstLoginAnswer, type FirstLoginVia } from './useFirstLoginAnswer';
import '../../styles/auth-service.css';

const NAME: Record<FirstLoginVia, string> = { vk: 'VK\u00a0ID', yandex: 'Яндекс\u00a0ID', max: 'MAX' };

// Вопрос до создания аккаунта: этим способом сюда ещё не входили. Человек из Telegram иначе оказался
// бы в новом пустом аккаунте и решил, что записи пропали. Стоит на /auth/first (VK ID, Яндекс ID) и
// на месте кабинета в MAX, когда мини-приложение открыто ссылкой входа на сайт (RequireAuth).
export function FirstLogin({ via }: { via: FirstLoginVia }) {
  const tr = useTr();
  const { step, busy, error, send } = useFirstLoginAnswer(via);
  // В MAX адреса входа нет: вопрос задаст заново перезапуск мини-приложения.
  const again = via === 'max' ? { onClick: () => window.location.reload() } : { href: '/login' };

  if (step === 'gone') {
    return (
      <PaperOutcome outcome="wait" title="Вопрос устарел" lead="Аккаунт не создан. Нужно войти ещё раз."
                    action={{ label: 'Войти ещё раз', ...again }} />
    );
  }
  if (step === 'telegram') return <LinkInTelegram via={via} again={again} />;
  return (
    <PaperOutcome
      outcome={ENTITY_LOOK.schemas}
      title="Первый раз здесь?"
      lead={tr(
        `Через ${NAME[via]} сюда ещё не входили. Если твои записи уже есть в Telegram, не создавай новый аккаунт: он откроется пустым.`,
        `Через ${NAME[via]} сюда ещё не входили. Если ваши записи уже есть в Telegram, не создавайте новый аккаунт: он откроется пустым.`,
      )}
    >
      {error && <PaperAlert title={error} text={tr('Попробуй ещё раз.', 'Попробуйте ещё раз.')} />}
      <div className="as-choice">
        <button type="button" className="ds-btn ds-btn--lg" disabled={!!busy} onClick={() => void send('new')}>
          {busy === 'new' ? 'Создаю аккаунт…' : 'Да, создать аккаунт'}
        </button>
        <button type="button" className="ds-btn ds-btn--lg ds-btn--secondary" disabled={!!busy} onClick={() => void send('telegram')}>
          Нет, записи есть в Telegram
        </button>
      </div>
    </PaperOutcome>
  );
}

function LinkInTelegram({ via, again }: { via: FirstLoginVia; again: { onClick?: () => void; href?: string } }) {
  const tr = useTr();
  // MAX к аккаунту из бота не добавляют: шаг предлагает VK ID и Яндекс ID.
  const id = via === 'max' ? 'VK\u00a0ID или Яндекс\u00a0ID' : NAME[via];
  return (
    <PaperOutcome
      outcome={ENTITY_LOOK.schemas}
      title={tr(`Добавь ${id} в Telegram`, `Добавьте ${id} в Telegram`)}
      lead="Новый аккаунт не создан, записи в Telegram на месте."
      link={{ label: via === 'max' ? 'Ответить иначе' : 'Вернуться ко входу', ...again }}
    >
      <ol className="as-steps">
        <li>{tr('Открой бота и нажми «Добавить вход».', 'Откройте бота и нажмите «Добавить вход».')}</li>
        <li>{tr(`Добавь ${id}.`, `Добавьте ${id}.`)}</li>
        <li>{via === 'max'
          ? tr('Войди этим способом на сайте или в приложении.', 'Войдите этим способом на сайте или в приложении.')
          : tr(`Вернись сюда и войди через ${id}: откроются твои записи.`, `Вернитесь сюда и войдите через ${id}: откроются ваши записи.`)}</li>
      </ol>
      <a className="ds-btn ds-btn--lg pa-outcome-action" href={botSigninUrl} target="_blank" rel="noopener noreferrer">Открыть бота</a>
    </PaperOutcome>
  );
}

import { formatUserCode } from '../../../../shared/src/auth/loginTicketCode';
import { useCopyToClipboard } from '../../../../shared/src/utils/useCopyToClipboard';
import { BrandMark } from '../../components/art/BrandMark';

// Вход в установленном приложении через кабинет, уже открытый в браузере: на компьютере или на
// этом же телефоне. На iPhone хранилище приложения отдельное, ссылка в Safari сессию не вернёт,
// поэтому код переносит человек: вводит его в «Аккаунте» (CabinetCodeConfirm), сессию забирает опрос.
export function CabinetLogin({ code, starting, disabled, onStart }: {
  /** Код билета, выписанного под кабинет; null — кнопку ещё не нажали. */
  code: string | null;
  starting: boolean;
  disabled: boolean;
  onStart: () => void;
}) {
  return (
    <>
      <button type="button" className="ds-btn ds-btn--lg al-btn-main" onClick={onStart} disabled={disabled}>
        <span className="al-ico" aria-hidden="true"><BrandMark size={28} /></span>
        {starting ? 'Готовлю код…' : 'Войти через открытый кабинет'}
      </button>
      {code ? <CabinetStep code={code} /> : null}
    </>
  );
}

function CabinetStep({ code }: { code: string }) {
  const { copied, failed, copy } = useCopyToClipboard();
  return (
    <div className="al-ticket al-cab">
      <div className="al-code">{formatUserCode(code)}</div>
      <button type="button" className="ds-btn ds-btn--secondary" onClick={() => void copy(formatUserCode(code))}>
        {copied ? 'Скопировано' : failed ? 'Не скопировалось' : 'Скопировать код'}
      </button>
      <ol className="al-cab-steps">
        <li>В браузере, где кабинет уже открыт, на компьютере или на этом телефоне, перейти в «Аккаунт» (на телефоне это «Профиль» внизу).</li>
        <li>Нажать там «Ввести код» и набрать код с этого экрана.</li>
      </ol>
      <p className="al-note">Код действует 5 минут. Приложение впустит само, как только вход подтвердят.</p>
    </div>
  );
}

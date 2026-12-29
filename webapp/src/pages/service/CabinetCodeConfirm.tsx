import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../auth/authContext';
import { rememberReturnTo } from '../../auth/returnTo';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { PaperOutcome } from '../../components/paper/PaperOutcome';
import { USER_CODE_LENGTH } from '../../../../shared/src/auth/userCodeEntry';
import { OUTCOME_LOOK } from '../../../../shared/src/theme/entityLook';
import { momentTime } from '../../../../shared/src/utils/momentDate';
import { ServicePage } from './ServicePage';
import { ServiceLoading } from './ServiceLoading';
import { TicketCodeField } from './TicketCodeField';
import { TicketDenied } from './TicketDenied';
import { ToAppLink } from './TicketNotFound';
import { trackConfirmOpen, trackConfirmResult } from './loginConfirmTracking';
import { useLoginPreview } from './useLoginPreview';
import { useTicketAction } from './useTicketAction';

// Вход в приложении через открытый кабинет: сюда ведёт «Аккаунт» (AppLoginCard). Код из адреса не
// берём — человек вводит его с экрана приложения. Кнопка «впустить» появляется только вместе с
// устройством: вслепую здесь не подтверждают. Тексты безличные — экран вне AddressFormProvider.
const PATH = '/auth/confirm';

export function CabinetCodeConfirm() {
  const { isAuthenticated, isLoading, authError, refreshToken } = useAuth();
  const guest = !isLoading && !isAuthenticated && authError !== 'transient';
  useEffect(() => { if (guest) rememberReturnTo(PATH); }, [guest]);
  if (isLoading) return <ServiceLoading />;
  if (guest) return <Navigate to="/login" replace />;
  if (!isAuthenticated) {
    return <PaperOutcome outcome="wait" title="Нет связи" lead="Кабинет не открылся. Нужно проверить интернет и повторить."
                         action={{ label: 'Повторить', onClick: () => { void refreshToken(); } }} />;
  }
  return <CodeForm />;
}

type Phase = 'ask' | 'busy' | 'stale' | 'offline' | 'done' | 'denied';

function CodeForm() {
  const [phase, setPhase] = useState<Phase>('ask');
  const [typed, setTyped] = useState('');
  const [attempt, setAttempt] = useState(0);
  const { sessionToken, call } = useTicketAction();
  const preview = useLoginPreview(typed.length === USER_CODE_LENGTH ? typed : null, sessionToken, attempt);
  const missing = preview.kind === 'notfound' || phase === 'stale';
  useEffect(() => trackConfirmOpen('cabinet'), []);
  useEffect(() => { if (missing) trackConfirmResult('notfound'); }, [missing]);

  const confirm = async () => {
    setPhase('busy');
    try {
      if (!(await call('confirm-login', typed))) return setPhase('stale');
      trackConfirmResult('confirmed');
      setPhase('done');
    } catch {
      // Ответа нет: повторное подтверждение тем же человеком сервер принимает как успех.
      setPhase('offline');
    }
  };
  const deny = async () => {
    setPhase('busy');
    trackConfirmResult('denied');
    // Не долетело — билет истечёт сам, доступа всё равно никто не получил.
    const denied = () => setPhase('denied');
    await call('deny-login', typed).then(denied, denied);
  };

  if (phase === 'done') {
    return (
      <PaperOutcome outcome="done" title="Вход подтверждён" lead="Приложение на телефоне откроется само, нужно только вернуться в него. С двухфакторной защитой оно ещё спросит код.">
        <ToAppLink label="В кабинет" />
      </PaperOutcome>
    );
  }
  if (phase === 'denied') return <TicketDenied><ToAppLink label="В кабинет" /></TicketDenied>;

  const busy = phase === 'busy';
  return (
    <ServicePage look={OUTCOME_LOOK.limit}>
      <div className="as-body">
        <h1 className="ds-h2 as-title">Вход в приложении на телефоне</h1>
        <p className="as-lead">Приложение показывает код после кнопки «Войти через открытый кабинет». Его нужно ввести здесь.</p>
        <TicketCodeField value={typed} onChange={(v) => { setTyped(v); setPhase('ask'); }} matches disabled={busy}
          error={missing ? 'Код не подошёл: в нём опечатка или он истёк. Новый код можно получить в приложении.' : undefined} />
        {preview.kind === 'failed' && (
          <PaperAlert title={preview.limited ? 'Попыток было слишком много' : 'Не получилось проверить код'}
            text={preview.limited ? 'Нужно немного подождать и повторить.' : 'Возможно, пропал интернет.'}
            onRetry={() => setAttempt((n) => n + 1)} />
        )}
        {phase === 'offline' && <PaperAlert title="Сервер не ответил" text="Вход мог уже пройти, повторить можно без риска." onRetry={() => { void confirm(); }} />}
        {preview.kind === 'ok' && !missing && (
          <>
            <div className="as-device">
              <p className="as-device-sub">Вход просит</p>
              <p className="as-device-name">{preview.deviceLabel ?? 'Устройство не определилось'}</p>
              <p className="as-device-sub">Запрошено в {momentTime(preview.createdAt)}</p>
            </div>
            <p className="as-lead">Впускать стоит только своё устройство. Если код прислали или продиктовали, вход начал кто-то другой, и он увидит все записи.</p>
            <div className="as-actions">
              <button type="button" className="ds-btn" onClick={() => { void confirm(); }} disabled={busy}>{busy ? 'Впускаю…' : 'Да, это я — впустить'}</button>
              <button type="button" className="ds-btn ds-btn--secondary as-btn-deny" onClick={() => { void deny(); }} disabled={busy}>Это не я</button>
            </div>
          </>
        )}
        <Link className="ds-link" to="/account">Назад в аккаунт</Link>
      </div>
    </ServicePage>
  );
}

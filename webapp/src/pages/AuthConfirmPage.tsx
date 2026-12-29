import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ServicePage } from './service/ServicePage';
import { TicketDenied } from './service/TicketDenied';
import { TicketNotFound, TicketUnanswered, ToAppLink } from './service/TicketNotFound';
import { TicketCodeField } from './service/TicketCodeField';
import { OwnTicketConfirm } from './service/OwnTicketConfirm';
import { CabinetCodeConfirm } from './service/CabinetCodeConfirm';
import { useTicketAction } from './service/useTicketAction';
import { normalizeUserCode, userCodesMatch } from '../../../shared/src/auth/userCodeEntry';
import { isTimeoutError } from '../../../shared/src/api/humanizeError';
import { momentTime } from '../../../shared/src/utils/momentDate';
import { useLoginPreview } from './service/useLoginPreview';
import { dropUrlFragment } from './authCallback/dropUrlFragment';
import { forgetPendingTicket, isOwnPendingTicket } from '../auth/pendingLoginTicket';
import { trackConfirmOpen, trackConfirmResult } from './service/loginConfirmTracking';

// Экран сверки входа по билету — человек в цикле (device-code phishing, разбор
// 2026-08-31): сюда попадает уже вошедший человек и подтверждает билет СВОЕЙ
// сессией. Код из ссылки не подставляется (S9) — его набирают с экрана
// приложения. Исключение — билет, выписанный приложением этого же браузера
// (OwnTicketConfirm): чужой код в наш localStorage не подставить.
// Без кода в адресе сюда ведёт «Аккаунт»: код вводят из приложения (CabinetCodeConfirm).
type Phase = 'ask' | 'busy' | 'notfound' | 'unanswered' | 'denied';

export function AuthConfirmPage() {
  const [params] = useSearchParams();
  const code = params.get('code') ?? '';
  const [own] = useState(() => isOwnPendingTicket(code));

  useEffect(() => {
    // Фрагмент не читаем (login-CSRF, аудит 2026-11): подброшенный
    // `#access_token=` одобрил бы билет ЧУЖОЙ сессией. Только стираем.
    dropUrlFragment();
    if (code) trackConfirmOpen(own ? 'own' : 'manual');
  }, [code, own]);

  if (!code) return <CabinetCodeConfirm />;
  return own ? <OwnTicketConfirm code={code} /> : <ManualConfirm code={code} />;
}

function ManualConfirm({ code }: { code: string }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>('ask');
  const [typed, setTyped] = useState('');
  const matches = userCodesMatch(typed, code);
  const { sessionToken, call } = useTicketAction();
  const preview = useLoginPreview(matches ? normalizeUserCode(typed) : null, sessionToken);

  const confirm = async () => {
    if (phase === 'busy' || !matches) return;
    setPhase('busy');
    forgetPendingTicket();
    try {
      // Сеть могла моргнуть — тогда честнее показать «код не найдён / начни
      // заново», чем тихо оставить человека на кнопке: молчаливый провал и есть
      // тот класс багов, из-за которого «сохранено», а на деле нет.
      const ok = await call('confirm-login', code);
      if (!ok) return setPhase('notfound');
      trackConfirmResult('confirmed');
      navigate('/today', { replace: true });
    } catch (e) {
      setPhase(isTimeoutError(e) ? 'unanswered' : 'notfound');
    }
  };

  const deny = async () => {
    if (phase === 'busy') return;
    setPhase('busy');
    forgetPendingTicket();
    trackConfirmResult('denied');
    // Исход для человека один — «доступ никто не получил», — даже если запрос
    // не долетел: билет тогда истечёт сам через 5 минут, но врать «впустили» нельзя.
    const denied = () => setPhase('denied');
    await call('deny-login', code).then(denied, denied);
  };

  if (phase === 'notfound' || preview.kind === 'notfound') return <TicketNotFound />;
  if (phase === 'unanswered') return <TicketUnanswered />;
  if (phase === 'denied') return <TicketDenied><ToAppLink /></TicketDenied>;

  return (
    <ServicePage look={{ hue: 266, sign: 'limits' }}>
      <div className="as-body">
        <div className="ds-eyebrow">Вход по коду</div>
        {/* Безлично: страница вне AddressFormProvider, формы взять неоткуда (как DonatePage). */}
        <h1 className="ds-h2 as-title">Это свой вход в приложение?</h1>
        <p className="as-lead">Код показан там, откуда идёт вход, — на сайте или в приложении. Его нужно набрать здесь.</p>
        <TicketCodeField value={typed} onChange={setTyped} matches={matches} disabled={phase === 'busy'} />
        {preview.kind === 'ok' && <p className="as-lead">Устройство: <b>{preview.deviceLabel ?? 'не определилось'}</b>, запрошено в {momentTime(preview.createdAt)}</p>}
        <p className="as-lead">
          Если кода перед глазами нет, вход начинал кто-то другой. Тогда — «Это не я»: ссылку могли прислать, чтобы попасть в аккаунт.
        </p>
        <div className="as-actions">
          <button type="button" onClick={confirm} disabled={phase === 'busy' || !matches || preview.kind === 'loading'} className="ds-btn">
            {phase === 'busy' ? 'Впускаю…' : 'Да, это я — впустить'}
          </button>
          <button type="button" onClick={deny} disabled={phase === 'busy'} className="ds-btn ds-btn--secondary as-btn-deny">
            Это не я
          </button>
        </div>
      </div>
    </ServicePage>
  );
}

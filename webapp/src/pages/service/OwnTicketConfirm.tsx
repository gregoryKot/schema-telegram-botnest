import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { forgetPendingTicket } from '../../auth/pendingLoginTicket';
import { ServiceLoading } from './ServiceLoading';
import { TicketNotFound, TicketUnanswered } from './TicketNotFound';
import { isTimeoutError } from '../../../../shared/src/api/humanizeError';
import { useTicketAction } from './useTicketAction';
import { reportClientError } from '../../api';
import { trackConfirmResult } from './loginConfirmTracking';

// Билет выписало установленное приложение этого же браузера (общее хранилище, pendingLoginTicket):
// набирать код неоткуда и незачем — подтверждаем сами и ведём в приложение.
export function OwnTicketConfirm({ code }: { code: string }) {
  const navigate = useNavigate();
  const { call } = useTicketAction();
  const [failed, setFailed] = useState<null | 'notfound' | 'unanswered'>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    forgetPendingTicket();
    // ok:false — билет истёк или уже использован: штатный исход, не сбой.
    call('confirm-login', code).then(
      (ok) => { if (!ok) return setFailed('notfound'); trackConfirmResult('confirmed'); navigate('/today', { replace: true }); },
      (err: unknown) => {
        reportClientError({ message: 'own ticket confirm failed', section: 'login.confirm', error: err });
        setFailed(isTimeoutError(err) ? 'unanswered' : 'notfound');
      },
    );
  });

  if (failed === 'unanswered') return <TicketUnanswered />;
  return failed ? <TicketNotFound /> : <ServiceLoading />;
}

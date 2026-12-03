import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { forgetPendingTicket } from '../../auth/pendingLoginTicket';
import { ServiceLoading } from './ServiceLoading';
import { TicketNotFound } from './TicketNotFound';
import { useTicketAction } from './useTicketAction';
import { reportClientError } from '../../api';
import { describeFailure } from '../../../../shared/src/api/describeFailure';
import { trackConfirmResult } from './loginConfirmTracking';

// Билет выписало установленное приложение этого же браузера (общее хранилище, pendingLoginTicket):
// набирать код неоткуда и незачем — подтверждаем сами и ведём в приложение.
export function OwnTicketConfirm({ code }: { code: string }) {
  const navigate = useNavigate();
  const { call } = useTicketAction();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    forgetPendingTicket();
    // ok:false — билет истёк или уже использован: штатный исход, не сбой.
    call('confirm-login', code).then(
      (ok) => { if (!ok) return setFailed(true); trackConfirmResult('confirmed'); navigate('/today', { replace: true }); },
      (err: unknown) => {
        reportClientError({ message: `own ticket confirm failed: ${describeFailure(err)}`, section: 'login.confirm' });
        setFailed(true);
      },
    );
  });

  return failed ? <TicketNotFound /> : <ServiceLoading />;
}

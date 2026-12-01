import { useEffect, useState } from 'react';
import { reportClientError } from '../../api';
import { get, postJson } from '../../apiClient';
import { useTr } from '../../utils/addressForm';
import { describeFailure } from '../../../../shared/src/api/describeFailure';
import { ConfirmDialog } from '../ConfirmDialog';
import { SRow } from './ui';

// «Отменить подписку» в настройках: строка есть, только пока у человека живая подписка.
// Ссылка из письма остаётся запасным путём (SubscribePage).
export function MySubscriptionRow() {
  const tr = useTr();
  const [active, setActive] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    get<{ subscription: { status: string } | null }>('/api/subscription/mine')
      .then(({ subscription: s }) => alive && setActive(!!s && (s.status === 'active' || s.status === 'past_due')))
      .catch((err) =>
        reportClientError({ message: `my subscription load failed: ${describeFailure(err)}`, section: 'subscription' }),
      );
    return () => {
      alive = false;
    };
  }, []);

  if (!active) return null;

  const cancel = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await postJson('/api/subscription/cancel-mine', {});
      setActive(false);
      setConfirm(false);
    } catch (err) {
      reportClientError({ message: `my subscription cancel failed: ${describeFailure(err)}`, section: 'subscription' });
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <SRow
        title="Отменить подписку"
        sub="Следующие списания прекратятся"
        danger
        onClick={() => setConfirm(true)}
      />
      {confirm && (
        <ConfirmDialog
          title="Отменить подписку?"
          message="Следующих списаний не будет. Уже оплаченное не возвращается. Оформить подписку можно снова."
          confirmLabel="Отменить подписку"
          busyLabel="…"
          cancelLabel="Оставить"
          busy={busy}
          error={failed ? tr('Не получилось отменить. Попробуй ещё раз', 'Не получилось отменить. Попробуйте ещё раз') : undefined}
          onConfirm={() => void cancel()}
          onCancel={() => setConfirm(false)}
        />
      )}
    </>
  );
}

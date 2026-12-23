import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth/authContext';
import { useStepUpFetch } from '../../components/stepUp/stepUpContext';
import { sessionPost } from '../../components/stepUp/sessionRequest';
import { humanizeThrown, isTimeoutError, readHumanError } from '../../../../shared/src/api/humanizeError';
import {
  ACCOUNT_LINK_CONFIRMED_EVENT,
  type AccountLinkHost,
} from '../../../../shared/src/analytics/accountLogin';
import { TicketHttpError, type LinkFailOutcome } from './linkFailModel';
import { reportLinkPreviewFailure } from './linkPreviewReport';
import { useSourceCode } from './useSourceCode';

export interface LinkPreview {
  provider: string;
  displayName: string | null;
  sameAccount: boolean;
  summary: Record<string, number>;
  combined?: number; // сколько записей объединится с этим аккаунтом (R3), как в merge/preview
  lost?: Record<string, number>; // что удалится без объединения; ответ не разбирается — фильтрует lostLines
  twoFactorLost: boolean;
}

// Безлично: сервер мог успеть объединить, повтор вслепую не предлагаем.
export const APPROVE_TIMEOUT_TEXT = 'Сервер не ответил вовремя. Объединение могло уже пройти — сначала стоит проверить приложение';

export type LinkPhase = 'ask' | 'done' | 'denied';

// Билет привязки мессенджера (`intent: 'link'`) со стороны браузера: сводка, подтверждение, отказ.
export function useLinkTicket(code: string) {
  const [preview, setPreview] = useState<LinkPreview | null>(null);
  const [error, setError] = useState<string | null>(null); // сводка не загрузилась — тупик с отчётом
  const [actionError, setActionError] = useState<string | null>(null); // подтверждение не прошло — у кнопки
  const [failOutcome, setFailOutcome] = useState<LinkFailOutcome | null>(null);
  const [busy, setBusy] = useState<null | 'approve' | 'deny'>(null);
  const [phase, setPhase] = useState<LinkPhase>('ask');
  const { accessToken } = useAuth(), stepUp = useStepUpFetch(), src = useSourceCode();
  const call = useCallback(async (path: string, extra?: Record<string, string>) => {
    const res = await stepUp(sessionPost(`/api/auth/ticket/${path}`, accessToken, { code, ...extra }));
    if (!res) return null; // окно кода закрыто — ничего не подтверждено
    if (!res.ok) {
      const body = await readHumanError(res, 'Не получилось');
      throw new TicketHttpError(body.message, res.status, body.reason);
    }
    return res.json().catch(() => ({})) as Promise<unknown>;
  }, [code, accessToken, stepUp]);

  useEffect(() => {
    let alive = true;
    call('preview')
      .then((p) => { if (alive) setPreview(p as LinkPreview); })
      .catch((e: unknown) => { if (alive) { setError(humanizeThrown(e, 'Не получилось')); setFailOutcome(reportLinkPreviewFailure(e)); } });
    return () => { alive = false; };
  }, [call]);

  const approve = async () => {
    setBusy('approve');
    setActionError(null);
    const sent = src.needCode ? src.code.trim() : '';
    try {
      const res = (await call('approve', sent ? { sourceCode: sent } : undefined)) as { merged?: boolean; repeat?: boolean } | null;
      if (!res) return;
      // Успех считает этот экран (мини-апп ещё ждёт) ровно раз: повтор из второй вкладки уже посчитан.
      if (!res.repeat) api.trackEvent(ACCOUNT_LINK_CONFIRMED_EVENT, {
        host: (preview?.provider ?? 'max') as AccountLinkHost,
        merged: res.merged === true,
      });
      setPhase('done');
    } catch (e) {
      if (isTimeoutError(e)) setActionError(APPROVE_TIMEOUT_TEXT);
      else if (!src.absorb(e, !!sent, setActionError)) setActionError(humanizeThrown(e, 'Не получилось'));
    } finally {
      setBusy(null);
    }
  };

  // «Это не я»: `deny-login` общий с входом (гасит билет любого intent); события нет — отказ не провал.
  const deny = async () => {
    setBusy('deny');
    setActionError(null);
    try {
      await call('deny-login');
      setPhase('denied');
    } catch {
      // Не долетело — код всё равно никто не подтвердил, билет истечёт сам.
      setPhase('denied');
    } finally {
      setBusy(null);
    }
  };

  return { preview, error: error ?? actionError, failOutcome, busy, phase, approve, deny, src };
}

/** Текст галочки — по реальному эффекту approve (TicketLinkService.approve). */
export function linkAckText(messenger: string, sameAccount: boolean): string {
  const access = `Я понимаю, что приложение в ${messenger} получит полный доступ к этому аккаунту`;
  return sameAccount
    ? `${access}.`
    : `${access}, его данные необратимо переедут сюда, а прежний аккаунт приложения будет удалён.`;
}

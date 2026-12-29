import { useEffect, useRef, useState } from 'react';
import { createLoginTicketApi, type LoginProvider } from '../../../../shared/src/auth/loginTicketApi';
import {
  loginUrl,
  useLoginTicket,
} from '../../../../shared/src/auth/useLoginTicket';
import { LoginTicketWait } from '../../../../shared/src/components/LoginTicketWait';
import { reportClientError } from '../../api';
import { isStandalone } from '../../../../shared/src/host/web';
import { maxLoginLink } from '../../../../shared/src/host/startParam';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { maxBotUsername } from '../../utils/botConfig';
import { MaxLoginStep } from './MaxLoginStep';
import { CabinetLogin } from './CabinetLogin';
import { useRememberPendingTicket } from '../../auth/pendingLoginTicket';
import '../../styles/auth-login.css';

// Вход через ВКонтакте, Яндекс и MAX. Кнопки Telegram здесь нет с 2026-11: запрос
// Роскомнадзора (п. 4 ч. 10 ст. 8 149-ФЗ) — пользователей из России нельзя
// авторизовать на сайте через иностранный сервис. Ни ссылки в бота, ни
// перехода на oauth.telegram.org; тем, кто входил через Telegram, путь
// называет LoginFormerNote. Возвращать кнопку нельзя.
//
// Билет (shared/src/auth/useLoginTicket) — только у установленного приложения
// (во вкладке вход прямой): вход открывается снаружи, сессию забирает опрос.
// Один билет на оба сервиса подтверждают на /auth/confirm; браузер с общим
// хранилищем (Android, ПК) узнаёт его сам, без кода (pendingLoginTicket).
// MAX — всегда билет, и во вкладке: OAuth для сайтов у MAX нет, вход
// подтверждают в мини-приложении, а сессию вкладка забирает опросом.

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
const api = createLoginTicketApi(API_BASE);
// Прямой вход во вкладке. Адреса — литералами: по ним потребителя маршрута
// находит сверка src/auth/providers/registry-consumers.spec.ts.
const DIRECT = { vk: `${API_BASE}/api/auth/vk`, yandex: `${API_BASE}/api/auth/yandex` } as const;
type OAuthId = keyof typeof DIRECT;
type CodeWay = 'max' | 'cabinet'; // код виден сразу, билет выписывает нажатие
const ticketUrl = (p: LoginProvider, c: string, d: { apiBase: string }) =>
  p === 'max' ? maxLoginLink(maxBotUsername, c) : loginUrl(p, c, d);

export function LoginProviderButtons({
  onSession,
  consented = true,
}: {
  onSession: (accessToken: string, expiresIn: number) => void;
  /** Отмечено ли согласие на ПДн: без него кнопки неактивны (вход сайта; привязка из кабинета — всегда true). */
  consented?: boolean;
}) {
  const standalone = isStandalone();
  const started = useRef(false);
  // Чью кнопку нажали — тот сервис называет ожидание и открывает «Открыть ещё раз».
  const [chosen, setChosen] = useState<OAuthId | CodeWay>('vk');
  const { state, begin, reset } = useLoginTicket({
    api,
    hostId: 'web',
    apiBase: API_BASE,
    onSession,
    urlFor: ticketUrl,
    reportError: reportClientError,
  });
  // Билет выписывает нажатие: код нужен ДО перехода, его набирают в MAX или в открытом кабинете.
  const startWay = (way: CodeWay) => {
    setChosen(way);
    if (state.kind === 'starting' || (state.kind === 'waiting' && state.provider === way)) return;
    void begin(way);
  };
  const byCode = chosen === 'max' || chosen === 'cabinet';
  useRememberPendingTicket(standalone && state.kind === 'waiting' && state.provider !== 'max' ? state.code : null);
  const failed = state.kind === 'denied' || state.kind === 'expired' || state.kind === 'failed';

  // Билет выписывается при открытии экрана, а не по нажатию: иначе на ссылку
  // пришлось бы жать дважды — открыть окно после `await` браузеры блокируют.
  useEffect(() => {
    if (!standalone || started.current) return;
    started.current = true;
    void begin('vk');
  }, [begin, standalone]);

  if (failed || (standalone && state.kind === 'idle')) {
    // Билет сорвался (отказ, истечение, старт не прошёл): на месте кнопки — лист сбоя с повтором,
    // без эмодзи. Во вкладке билет бывает только у MAX — VK и Яндекс ведут на сервис напрямую.
    return (
      <LoginTicketWait state={state} onRetry={() => { reset(); void begin(byCode ? chosen : 'vk'); }} renderFailure={(f, onRetry) => (
        <PaperAlert title={f.text} sign={f.kind === 'denied' ? 'limits' : 'cup'}
                    onRetry={onRetry} retryLabel="Попробовать снова" className="al-alert" />
      )} />
    );
  }

  const code = state.kind === 'waiting' ? state.code : null;
  const urlFor = (id: OAuthId, c: string) => loginUrl(id, c, { apiBase: API_BASE });
  const oauthLink = (id: OAuthId) => {
    if (!consented) return { 'aria-disabled': true, className: 'ds-btn ds-btn--lg al-btn-main al-btn-off' };
    return standalone
      ? { href: code ? urlFor(id, code) : undefined, target: '_blank', rel: 'noopener noreferrer', onClick: () => setChosen(id) }
      : { href: DIRECT[id] };
  };
  const maxWait = chosen === 'max' && state.kind === 'waiting' && state.provider === 'max' ? state : null;
  const waiting = state.kind === 'waiting' && !byCode ? { ...state, provider: chosen, url: urlFor(chosen, state.code) } : state;

  return (
    <>
      {/* Знаки — цвета сервисов (VK #0077FF, Яндекс #FC3F1D, MAX — сине-фиолетовый), заданы в auth-login.css */}
      <a className="ds-btn ds-btn--lg al-btn-main" {...oauthLink('vk')}>
        <span className="al-ico al-vk" aria-hidden="true">VK</span>
        Войти через ВКонтакте
      </a>
      <a className="ds-btn ds-btn--lg al-btn-main" {...oauthLink('yandex')}>
        <span className="al-ico al-ya" aria-hidden="true">Я</span>
        Войти через Яндекс
      </a>
      {maxBotUsername ? (
        <button type="button" className="ds-btn ds-btn--lg al-btn-main" onClick={() => startWay('max')} disabled={!consented || state.kind === 'starting'}>
          <span className="al-ico al-max" aria-hidden="true">M</span>
          {state.kind === 'starting' && chosen === 'max' ? 'Готовлю код…' : 'Войти через MAX'}
        </button>
      ) : null}
      {maxWait ? <MaxLoginStep code={maxWait.code} url={maxWait.url} /> : null}
      {standalone ? (
        <CabinetLogin code={chosen === 'cabinet' && state.kind === 'waiting' && state.provider === 'cabinet' ? state.code : null}
                      starting={state.kind === 'starting' && chosen === 'cabinet'} disabled={!consented || state.kind === 'starting'} onStart={() => startWay('cabinet')} />
      ) : null}
      {code && !byCode ? <div className="al-ticket"><LoginTicketWait state={waiting} onRetry={reset} /></div> : null}
    </>
  );
}

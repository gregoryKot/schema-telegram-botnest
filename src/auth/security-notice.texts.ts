// Тексты уведомлений владельцу аккаунта о событиях безопасности (S11/S12,
// аудит 2026-11): привязан или отвязан способ входа, кто-то подбирает код 2FA.
// Один текст на оба канала — письмо (security-notice.service.ts) и сообщение
// бота (renderTemplate, `security_notice`): две копии фразы разъезжаются (№4).
import { t, type AddressForm } from '../notification/address-form';
import { totpEnabledText, totpLockedText } from './security-notice.totp';

export type SecurityNoticeKind =
  'provider_linked' | 'provider_unlinked' | 'totp_locked' | 'totp_enabled';

export interface SecurityNotice {
  kind: SecurityNoticeKind;
  provider?: string;
}

const PROVIDER_NAMES: Record<string, string> = {
  telegram: 'Telegram',
  google: 'Google',
  vk: 'VK ID',
  yandex: 'Яндекс ID',
  max: 'MAX',
};

function providerName(id: string | undefined): string {
  if (!id) return 'способ входа';
  return PROVIDER_NAMES[id] ?? id;
}

// Почта — не способ входа, а адрес для писем: о ней письмо говорит отдельно.
function emailNoticeText(
  linked: boolean,
  form: AddressForm,
): { subject: string; body: string } {
  if (linked) {
    return {
      subject: 'Почта привязана ко «Всё по схеме»',
      body: t(
        form,
        'К твоему аккаунту во «Всё по схеме» привязана почта для писем.\n\nЕсли это не ты — открой «Аккаунт» на сайте, отвяжи почту и включи двухфакторную защиту.',
        'К вашему аккаунту во «Всё по схеме» привязана почта для писем.\n\nЕсли это не вы — откройте «Аккаунт» на сайте, отвяжите почту и включите двухфакторную защиту.',
      ),
    };
  }
  return {
    subject: 'Почта отвязана от «Всё по схеме»',
    body: t(
      form,
      'От твоего аккаунта во «Всё по схеме» отвязана почта для писем.\n\nЕсли это не ты — открой «Аккаунт» на сайте и проверь способы входа: у кого-то может быть доступ к твоей сессии.',
      'От вашего аккаунта во «Всё по схеме» отвязана почта для писем.\n\nЕсли это не вы — откройте «Аккаунт» на сайте и проверьте способы входа: у кого-то может быть доступ к вашей сессии.',
    ),
  };
}

export function securityNoticeText(
  notice: SecurityNotice,
  form: AddressForm,
): { subject: string; body: string } {
  if (notice.provider === 'email' && notice.kind !== 'totp_locked') {
    return emailNoticeText(notice.kind === 'provider_linked', form);
  }
  const p = providerName(notice.provider);
  if (notice.kind === 'provider_linked') {
    return {
      subject: 'Новый способ входа во «Всё по схеме»',
      body: t(
        form,
        `К твоему аккаунту во «Всё по схеме» привязан новый способ входа: ${p}.\n\nЕсли это не ты — открой «Аккаунт» на сайте, отвяжи ${p} и включи двухфакторную защиту.`,
        `К вашему аккаунту во «Всё по схеме» привязан новый способ входа: ${p}.\n\nЕсли это не вы — откройте «Аккаунт» на сайте, отвяжите ${p} и включите двухфакторную защиту.`,
      ),
    };
  }
  if (notice.kind === 'provider_unlinked') {
    return {
      subject: 'Способ входа отвязан от «Всё по схеме»',
      body: t(
        form,
        `От твоего аккаунта во «Всё по схеме» отвязан способ входа: ${p}.\n\nЕсли это не ты — открой «Аккаунт» на сайте и проверь способы входа: у кого-то может быть доступ к твоей сессии.`,
        `От вашего аккаунта во «Всё по схеме» отвязан способ входа: ${p}.\n\nЕсли это не вы — откройте «Аккаунт» на сайте и проверьте способы входа: у кого-то может быть доступ к вашей сессии.`,
      ),
    };
  }
  if (notice.kind === 'totp_enabled') return totpEnabledText(form);
  return totpLockedText(form);
}

/** Сообщение бота из очереди уведомлений (payload строки — SecurityNotice). */
export function renderSecurityNotice(
  payload: Record<string, unknown> | undefined,
  form: AddressForm,
): { text: string } | null {
  const kind = payload?.kind;
  if (
    kind !== 'provider_linked' &&
    kind !== 'provider_unlinked' &&
    kind !== 'totp_locked' &&
    kind !== 'totp_enabled'
  )
    return null;
  const provider =
    typeof payload?.provider === 'string' ? payload.provider : undefined;
  const { subject, body } = securityNoticeText({ kind, provider }, form);
  return { text: `🔐 ${subject}\n\n${body}` };
}

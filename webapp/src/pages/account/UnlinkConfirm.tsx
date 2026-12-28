import { HistoryConfirmDialog } from '../../components/HistoryConfirmDialog';
import { PROVIDER_NAMES } from './providerNames';
import type { ProviderId } from './ProviderRows';

/** Подтверждение отвязки. Своя запись истории: «Назад» закрывает диалог; отвязка (и окно кода 2FA) — после снятия записи. */
export function UnlinkConfirm({ provider, onConfirm, onCancel }: { provider: ProviderId; onConfirm: (provider: ProviderId) => Promise<unknown>; onCancel: () => void }) {
  return (
    <HistoryConfirmDialog
      title={`Отвязать ${PROVIDER_NAMES[provider]}?`}
      message={provider === 'email' ? 'Письма о безопасности аккаунта на этот адрес больше не придут.' : 'Понадобится другой способ входа в аккаунт.'}
      confirmLabel="Отвязать"
      onConfirm={() => { void onConfirm(provider); }}
      onCancel={onCancel}
    />
  );
}

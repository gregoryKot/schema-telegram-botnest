// Решения о шифровании модели BroadcastRun (журнал рассылок админа). Отдельным
// файлом: encryption-policy.infra.ts под храповиком размера (правило №10).
import { Policy, plain, ID } from './encryption-policy';

export const BROADCAST_FIELD_POLICY: Record<string, Record<string, Policy>> = {
  BroadcastRun: {
    id: ID,
    text: plain('объявление админа пользователям, не данные клиента'),
    status: ID,
    kind: ID,
    erid: ID,
    advertiser: plain('рекламодатель, не данные клиента'),
  },
};

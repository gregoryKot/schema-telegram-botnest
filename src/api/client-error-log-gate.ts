import { AlertBudget, AlertThrottle } from '../utils/alert-throttle';

// Лог и счётчик отчёта фронтенда решает один вердикт: ручка без входа не должна забить ротацию логов. Ключ
// `source|section|ip` без message (иначе обход сменой текста) раз в 5 мин + общий бюджет; лишнее считается.
export type ClientErrorVerdict =
  { kind: 'repeat' } | { kind: 'full' | 'unlogged'; repeats: number };

const DEVICE_WINDOW_MS = 5 * 60_000;
const DETAIL_BUDGET_WINDOW_MS = 60_000;
const DETAIL_BUDGET_PER_WINDOW = 20;

export class ClientErrorLogGate {
  private readonly perDevice = new AlertThrottle(DEVICE_WINDOW_MS);
  private readonly detailBudget = new AlertBudget(
    DETAIL_BUDGET_WINDOW_MS,
    DETAIL_BUDGET_PER_WINDOW,
  );

  take(key: string, now: number = Date.now()): ClientErrorVerdict {
    const device = this.perDevice.take(key, now);
    if (!device.allow) return { kind: 'repeat' };
    const budget = this.detailBudget.take('detail', now);
    return {
      kind: budget.allow ? 'full' : 'unlogged',
      repeats: device.suppressed,
    };
  }
}

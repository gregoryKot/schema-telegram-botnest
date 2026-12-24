// Блок «Сверка входа» для /stats (правило №8): сколько раз открыли экран
// /auth/confirm и чем кончилось. Тупик «код не найден» владелец нашёл руками —
// брошенную сверку видно только по числам. Считаем открытия, а не людей.
// Чистый форматтер, тест — включая пустую БД; язык без терминов.
import { plural } from '../bot/plural';

export interface LoginConfirmMetrics {
  opened: number;
  confirmed: number;
  denied: number;
  notFound: number;
}

const times = (n: number) => plural(n, 'раз', 'раза', 'раз');

/** Ушли без ответа: открыли, но ни «впустить», ни «это не я», ни тупика. */
export function abandonedConfirms(m: LoginConfirmMetrics): number {
  return Math.max(0, m.opened - m.confirmed - m.denied - m.notFound);
}

/** Текстовый блок для /stats. Чистая функция. */
export function formatLoginConfirm(m: LoginConfirmMetrics): string {
  const lines = ['🔐 <b>Сверка входа</b> (за неделю)'];
  if (m.opened === 0) {
    lines.push('Экран сверки входа за неделю не открывали.');
    return lines.join('\n');
  }
  lines.push(`Открыли сверку входа: ${m.opened} ${times(m.opened)}`);
  lines.push(`Впустили: ${m.confirmed}`);
  if (m.denied > 0) lines.push(`Ответили «это не я»: ${m.denied}`);
  if (m.notFound > 0) {
    lines.push(
      `Упёрлись в «код не найден»: ${m.notFound} — код истёк, уже ` +
        'использован или сеть подвела.',
    );
  }
  const left = abandonedConfirms(m);
  if (left > 0) lines.push(`Бросили, ничего не нажав: ${left}`);
  return lines.join('\n');
}

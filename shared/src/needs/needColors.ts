import { NEED_HUE, toneHex } from '../theme/entityHue';

/**
 * Цвет пяти потребностей (из таблицы hue) — один источник на оба фронтенда: цвет опознавательный знак.
 * Рядом всегда название потребности (цветовая слепота). */
/** Порядок потребностей — совпадает с NEED_ORDER контент-реестров. */
export const NEED_COLOR_ORDER = [
  'attachment',
  'autonomy',
  'expression',
  'play',
  'limits',
] as const;

export const NEED_COLORS: Record<string, string> = Object.fromEntries(
  NEED_COLOR_ORDER.map((id) => [id, toneHex(NEED_HUE[id])]),
);

/**
 * Цвет потребности с нейтральным фолбэком: неизвестный id не должен красить
 * строку в чужой цвет — лучше приглушённый серый токен.
 */
export function needColor(id: string): string {
  return NEED_COLORS[id] ?? 'var(--muted)';
}

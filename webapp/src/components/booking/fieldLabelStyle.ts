/** Подпись группы в записи («Выберите день», «Время», «Формат встречи», выбор валюты) —
 * одна для формы на визитке и листа записи из приложения (правило №3).
 * Кегль, насыщенность, разрядка и регистр — токены `--label-*` (index.css): визитка меняет их в `.plaque`. */
export const fieldLabel: React.CSSProperties = {
  display: 'block', fontSize: 'var(--label-size)', fontWeight: 'var(--label-weight)', letterSpacing: 'var(--label-spacing)',
  textTransform: 'var(--label-transform)' as React.CSSProperties['textTransform'], color: 'var(--text-faint)', marginBottom: 8,
};

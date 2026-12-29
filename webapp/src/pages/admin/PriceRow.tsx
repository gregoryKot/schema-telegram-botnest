import { parsePriceInput, PRICE_MAX } from './priceInput';

/** Строка «название · поле суммы · знак валюты · Сохранить» для цен сессии и подписки. Пустое или недопустимое значение не сохраняется: кнопка неактивна. */
export function PriceRow({ label, value, min, unit = '₽', onChange, onSave }: {
  label: string;
  value: string;
  min: number;
  unit?: string; // знак валюты после поля, по умолчанию рубли
  onChange: (raw: string) => void;
  onSave: (price: number) => void;
}) {
  const price = parsePriceInput(value, min);
  return (
    <div className="adm-form u-mb8">
      <span style={{ flex: '1 1 240px', color: 'var(--text)', font: 'var(--type-caption)' }}>{label}</span>
      <input type="number" min={min} max={PRICE_MAX} value={value} aria-invalid={price === null}
        onChange={(e) => onChange(e.target.value)} className="ds-input ds-input--sm adm-num" />
      <span className="u-faint">{unit}</span>
      <button className="ds-btn ds-btn--secondary" disabled={price === null}
        onClick={() => price !== null && onSave(price)}>Сохранить</button>
      {price === null && (
        <span style={{ width: '100%', font: 'var(--type-caption)', color: 'var(--accent-red)' }}>
          Сумма — от {min} до {PRICE_MAX.toLocaleString('ru-RU')} {unit}
        </span>
      )}
    </div>
  );
}

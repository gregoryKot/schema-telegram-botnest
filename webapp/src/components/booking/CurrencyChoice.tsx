// Выбор валюты при поясе без места (решение владельца Р5). UTC и его синонимы
// не говорят, где человек: по умолчанию цена в рублях, а
// посетитель не из России и СНГ выбирает валюту сам. При настоящем поясе блока нет —
// валюта по поясу, и сервер выбор тоже не примет (resolvePriceCurrency).
import { CURRENCIES, CURRENCY_SYMBOL, isPlacelessTimeZone, type Currency } from '../../../../shared/src/booking/priceRegion';
import { trackGoal } from '../../lib/metrika';
import { Chip } from './Chip';
import { setChosenCurrency, useChosenCurrency } from './priceCurrency';
import { VY, type Tr } from './slotsCopy';

const IN_CURRENCY: Record<Currency, string> = { RUB: 'в рублях', ILS: 'в шекелях', EUR: 'в евро', USD: 'в долларах' };
const FOREIGN = CURRENCIES.filter((c) => c !== 'RUB');
const noteSt: React.CSSProperties = { fontSize: '0.75rem', color: 'var(--text-faint)', lineHeight: 1.6, margin: '8px 0 0' };

/** `tr` — как у выбора слота: визитка публичная и говорит «вы» по умолчанию. */
export function CurrencyChoice({ tz, labelStyle, tr = VY }: { tz: string; labelStyle: React.CSSProperties; tr?: Tr }) {
  const chosen = useChosenCurrency();
  if (!isPlacelessTimeZone(tz)) return null;
  const pick = (c: Currency) => {
    const next = chosen === c ? null : c; // повторное нажатие возвращает рубли
    if (next) trackGoal('booking_currency', { currency: next });
    setChosenCurrency(next);
  };
  return (
    <div>
      <div id="bp-currency" style={labelStyle}>Я не в России и не в СНГ — показать цену</div>
      <div className="pa-chips-line" role="group" aria-labelledby="bp-currency">
        {FOREIGN.map((c) => (
          <Chip key={c} active={chosen === c} onClick={() => pick(c)}>
            {IN_CURRENCY[c]} {CURRENCY_SYMBOL[c]}
          </Chip>
        ))}
      </div>
      <p style={noteSt}>
        {chosen
          ? tr('Цена в этой валюте, об оплате договоримся после записи. Чтобы вернуть рубли, нажми на валюту ещё раз.',
            'Цена в этой валюте, об оплате договоримся после записи. Чтобы вернуть рубли, нажмите на валюту ещё раз.')
          : tr('Часовой пояс не определился, поэтому цена в рублях. Если ты не в России и не в СНГ, выбери валюту.',
            'Часовой пояс не определился, поэтому цена в рублях. Если вы не в России и не в СНГ, выберите валюту.')}
      </p>
    </div>
  );
}

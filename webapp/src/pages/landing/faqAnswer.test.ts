import { describe, it, expect } from 'vitest';
import { FAQ_ITEMS } from './constants';
import { faqAnswer } from './faqAnswer';

const priceItem = FAQ_ITEMS.find((i) => i.a.includes('{PRICE}'))!;

describe('faqAnswer — ответ про цену', () => {
  it('в FAQ ровно один ответ с {PRICE}, и в нём нет захардкоженного знака валюты', () => {
    expect(FAQ_ITEMS.filter((i) => i.a.includes('{PRICE}'))).toHaveLength(1);
    expect(priceItem.a).not.toMatch(/\{PRICE\} ₽/);
  });

  it.each(['4 000 ₽', '70 $'])('цена %s подставлена; об оплате договариваемся после записи, без СБП и чека', (price) => {
    const text = faqAnswer(priceItem.a, price);
    expect(text).toContain(`(50 минут) – ${price}.`);
    expect(text).toContain('Об оплате договоримся после записи: напишу, какие способы вам доступны.');
    expect(text).not.toMatch(/\{PRICE\}|СБП|Мой налог|Robokassa/);
  });

  it('ответ без {PRICE} не трогается', () => {
    const other = FAQ_ITEMS.find((i) => !i.a.includes('{PRICE}'))!;
    expect(faqAnswer(other.a, '70 $')).toBe(other.a);
  });
});

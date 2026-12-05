import type { Currency } from '../../../../shared/src/booking/priceRegion';

/** Площадка, где цена консультации вписана руками: сайт её не обновит. */
export interface ExternalPricePlatform {
  name: string;
  /** Где на площадке искать цену. */
  where: string;
  url: string;
  /** В какой валюте там цена: напоминание — только при смене этой валюты. */
  currency: Currency;
}

// Новая площадка — одна строка здесь; напоминание в «Ценах» подхватит её само.
export const EXTERNAL_PRICE_PLATFORMS: readonly ExternalPricePlatform[] = [
  { name: 'Яндекс Бизнес', where: 'прайс-лист, услуга «Онлайн-консультация в подходе схема-терапия»', url: 'https://yandex.ru/sprav/100527956315/p/edit/price-lists/', currency: 'RUB' },
  { name: 'Яндекс Исполнители', where: 'профиль исполнителя, услуги и цены', url: 'https://uslugi.yandex.ru/cab/personal', currency: 'RUB' },
  { name: 'Авито', where: 'объявление «Онлайн-консультации в подходе схема-терапия», «Редактировать»', url: 'https://www.avito.ru/moskva/predlozheniya_uslug/onlayn-konsultatsii_v_podhode_shema-terapiya_8541363296', currency: 'RUB' },
];

/** Площадки, где цену надо поменять вручную после сохранения; цена не изменилась — никуда. */
export function platformsToUpdate(currency: Currency, before: number | undefined, after: number): ExternalPricePlatform[] {
  if (before === after) return [];
  return EXTERNAL_PRICE_PLATFORMS.filter((p) => p.currency === currency);
}

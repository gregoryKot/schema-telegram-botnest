import { expect } from '@playwright/test';
import { USERS, apiAs } from './helpers';

/** Код карточки клиента C у терапевта T: therapy-API принимает только код (Т8), не числовой id. */
export async function clientCode(): Promise<string> {
  const list = (await (
    await (await apiAs(USERS.T)).get('/api/therapy/clients')
  ).json()) as { name: string; urlCode: string }[];
  const card = list.find((x) => /Мария/.test(x.name));
  expect(card, 'карточка клиента C у терапевта').toBeTruthy();
  return card!.urlCode;
}

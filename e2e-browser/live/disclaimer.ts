import { expect, type Page } from '@playwright/test';

/** Новичок первым делом закрывает подсказку о вечернем напоминании: она стоит внизу поверх остальных кнопок. */
export async function dismissReminderHint(p: Page) {
  const ok = p
    .getByRole('status')
    .filter({ hasText: 'Вечернее напоминание' })
    .getByRole('button', { name: /Хорошо|Не сейчас/ });
  if (
    await ok.waitFor({ state: 'visible', timeout: 6_000 }).then(
      () => true,
      () => false,
    )
  ) {
    await ok.click();
    await expect(ok).toBeHidden();
  }
}

export async function openCabinetDisclaimerFree(t: Page) {
  await t.goto('/cabinet');
  await dismissReminderHint(t);
  const thanks = t.getByRole('button', {
    name: 'Спасибо, буду иметь в виду',
  });
  if (
    await thanks.waitFor({ state: 'visible', timeout: 4_000 }).then(
      () => true,
      () => false,
    )
  ) {
    await thanks.click();
    await expect(thanks).toBeHidden();
  }
}

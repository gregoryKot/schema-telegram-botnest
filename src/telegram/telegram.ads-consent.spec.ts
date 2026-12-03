// Согласие на рекламу в боте: тумблер в /settings — «нажал → экран показал»
// (экран читает adsConsentAt через getUserSettings), /ads_off — отказ из рассылки.
import { TelegramAdsConsentService } from './telegram.ads-consent';
import { adsBroadcastText } from './telegram.ads-consent.view';
import {
  makeFakeBot,
  runAction,
  runCommand,
} from './telegram.test-helpers.spec';

function setup() {
  let adsConsentAt: Date | null = null;
  const settings = () => ({
    notifyEnabled: true,
    notifyReminderEnabled: true,
    notifyLocalHour: 21,
    notifyTimezone: 'Europe/Moscow',
    notifyFrequency: 0,
    notifyQuietStart: 23,
    notifyQuietEnd: 7,
    notifyGamified: false,
    notifyPausedUntil: null,
    addressForm: 'ty',
    adsConsentAt,
  });
  const botService = { getUserSettings: jest.fn(async () => settings()) };
  const ads = {
    isOn: jest.fn(async () => adsConsentAt !== null),
    set: jest.fn(async (_u: bigint, on: boolean) => {
      adsConsentAt = on ? new Date() : null;
    }),
  };
  const accountService = {
    canonicalUserId: jest.fn(async (id: number) => BigInt(id)),
  };
  const fakeBot = makeFakeBot();
  new TelegramAdsConsentService(
    fakeBot.bot,
    botService as never,
    accountService as never,
    ads as never,
  ).onModuleInit();
  return { fakeBot, ads };
}

describe('согласие на рекламу в боте', () => {
  it('по умолчанию нет; тумблер даёт согласие, экран показывает его и кнопку отказа', async () => {
    const { fakeBot, ads } = setup();
    const ctx = await runAction(fakeBot, 'settings:toggle_ads');
    expect(ctx.answerCbQuery).toHaveBeenCalled();
    expect(ads.set).toHaveBeenCalledWith(expect.any(BigInt), true, 'bot');
    const [text, kb] = ctx.editMessageText.mock.calls[0];
    expect(text).toContain('Рекламные сообщения: согласие дано');
    expect(JSON.stringify(kb)).toContain('Отказаться от рекламы');
  });

  it('повторное нажатие отзывает', async () => {
    const { fakeBot, ads } = setup();
    await runAction(fakeBot, 'settings:toggle_ads');
    const ctx = await runAction(fakeBot, 'settings:toggle_ads');
    expect(ads.set).toHaveBeenLastCalledWith(expect.any(BigInt), false, 'bot');
    expect(ctx.editMessageText.mock.calls[0][0]).toContain(
      'Рекламные сообщения: не приходят',
    );
  });

  it('/ads_off из рекламной рассылки отзывает согласие', async () => {
    const { fakeBot, ads } = setup();
    const ctx = await runCommand(fakeBot, 'ads_off', { from: { id: 7 } });
    expect(ads.set).toHaveBeenCalledWith(7n, false, 'ad');
    expect(ctx.reply.mock.calls[0][0]).toMatch(/больше не придут/);
  });

  it('рекламный текст — с пометкой и командой отказа', () => {
    expect(adsBroadcastText('скидка')).toBe(
      'Реклама\n\nскидка\n\nОтказаться от рекламных сообщений: /ads_off',
    );
  });
});

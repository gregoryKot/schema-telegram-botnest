import { TelegramService } from './telegram.service';
import { makeFakeBot } from './telegram.test-helpers.spec';

// Шов: хендлеры разнесены по register*-модулям — onModuleInit подключает все.
describe('TelegramService.onModuleInit: регистрация хендлеров', () => {
  it('команды и кнопки на месте', () => {
    const fake = makeFakeBot();
    const service = new (TelegramService as any)(fake.bot, {}, {}, {});
    service.onModuleInit();
    service.onModuleDestroy();

    for (const name of [
      'start',
      'ping',
      'subscribe',
      'donate',
      'therapist',
      'about',
    ]) {
      expect(fake.commands.has(name)).toBe(true);
    }
    const actions = fake.actions.map((a) => String(a.matcher));
    expect(actions).toEqual(
      expect.arrayContaining([
        'cancel',
        'back:welcome',
        '/^accept:(ty|vy)$/',
        '/^(consent:accept|accept_consent)$/',
        'snooze_reminder',
        '/^plan_(done|skip):(\\d+)$/',
      ]),
    );
  });
});

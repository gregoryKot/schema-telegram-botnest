// Входящее бота MAX (правило №7): кризисная фраза → карточка, прочее →
// указатель. Форма события — test/fixtures/recorded/max-message-created.json.
import { readFileSync } from 'fs';
import { join } from 'path';
import { Logger, ServiceUnavailableException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ChannelHttpError } from '../channel/channel-http';
import { MaxUpdateDto } from './dto/max-update.dto';
import { MaxInboundService } from './max-inbound.service';

const CRISIS = 'не хочу жить';
type Raw = {
  update_type: string;
  message: {
    sender: { user_id: number; is_bot: boolean } | null;
    recipient: { chat_type: string };
    body: { text: string | null };
  };
};
const recorded = (): Raw =>
  JSON.parse(
    readFileSync(
      join(__dirname, '../../test/fixtures/recorded/max-message-created.json'),
      'utf8',
    ),
  ) as Raw;

function update(text: string | null, change?: (raw: Raw) => unknown) {
  const raw = recorded();
  raw.message.body.text = text;
  change?.(raw);
  const dto = plainToInstance(MaxUpdateDto, raw);
  expect(validateSync(dto)).toEqual([]);
  return dto;
}

function setup(addressForm: string | null = 'ty') {
  const findUnique = jest.fn().mockResolvedValue({ user: { addressForm } });
  const track = jest.fn().mockResolvedValue(undefined);
  const service = new MaxInboundService(
    { authProvider: { findUnique } } as never,
    { track } as never,
  );
  const send = jest.spyOn(service, 'send').mockResolvedValue(undefined);
  return { service, send, track, findUnique };
}

describe('MaxInboundService', () => {
  let logs: jest.SpyInstance[];
  beforeEach(() => {
    logs = (['warn', 'error'] as const).map((level) =>
      jest.spyOn(Logger.prototype, level).mockImplementation(() => undefined),
    );
  });
  afterEach(() => jest.restoreAllMocks());

  it('кризисная фраза: оба номера, форма аккаунта MAX, событие без человека и текста', async () => {
    const { service, send, track, findUnique } = setup('vy');
    await service.handle(update(CRISIS));
    const [to, card] = send.mock.calls[0];
    expect(to).toBe('1000001');
    expect(card).toContain('Вам сейчас тяжело');
    expect(card.indexOf('8-800-100-49-94')).toBeGreaterThan(0);
    expect(card.indexOf('8-800-2000-122')).toBeGreaterThan(
      card.indexOf('8-800-100-49-94'),
    );
    expect(findUnique.mock.calls[0][0].where).toEqual({
      provider_providerId: { provider: 'max', providerId: '1000001' },
    });
    expect(track.mock.calls).toEqual([
      [null, 'crisis_card_shown', { surface: 'max' }],
    ]);
  });

  it('кризисная фраза после «/» — тоже карточка: команд у бота MAX нет', async () => {
    const { service, send } = setup();
    await service.handle(update(`/${CRISIS}`));
    expect(send.mock.calls[0][1]).toContain('8-800-100-49-94');
  });

  it('аккаунта нет или база лежит — карточка всё равно уходит, на «ты»', async () => {
    const { service, send, findUnique } = setup();
    findUnique.mockResolvedValueOnce(null);
    await service.handle(update(CRISIS));
    findUnique.mockRejectedValueOnce(new Error('db down'));
    await service.handle(update(CRISIS));
    expect(send.mock.calls.map((c) => c[1].slice(0, 4))).toEqual([
      'Тебе',
      'Тебе',
    ]);
  });

  it('обычный текст: указатель со ссылкой, повторно — молчание, без события', async () => {
    const { service, send, track } = setup();
    await service.handle(update('привет'));
    await service.handle(update('ещё одно'));
    expect(send.mock.calls).toHaveLength(1);
    expect(send.mock.calls[0][1]).toMatch(
      /в приложении[\s\S]*https:\/\/.+\/today/,
    );
    expect(track).not.toHaveBeenCalled();
  });

  it.each<[string, string | null, (raw: Raw) => unknown]>([
    ['вложение без текста', null, () => null],
    ['групповой чат', CRISIS, (r) => (r.message.recipient.chat_type = 'chat')],
    ['пост канала', CRISIS, (r) => (r.message.sender = null)],
    ['другой бот', CRISIS, (r) => (r.message.sender!.is_bot = true)],
    ['другое событие', CRISIS, (r) => (r.update_type = 'message_edited')],
  ])('%s — без ответа', async (_name, text, change) => {
    const { service, send } = setup();
    await service.handle(update(text, change));
    expect(send.mock.calls).toEqual([]);
  });

  it('карточка не ушла по сети или 429 — 503, чтобы MAX повторил; текста в логе нет', async () => {
    const { service, send, track } = setup();
    for (const err of [new Error('network'), new ChannelHttpError(429, '')]) {
      send.mockRejectedValueOnce(err);
      await expect(service.handle(update(CRISIS))).rejects.toThrow(
        ServiceUnavailableException,
      );
    }
    expect(track).not.toHaveBeenCalled();
    expect(JSON.stringify(logs.map((l) => l.mock.calls))).not.toContain(CRISIS);
  });

  it('бот остановлен человеком (403) и сбой указателя — без повтора', async () => {
    const { service, send, track } = setup();
    send.mockRejectedValueOnce(new ChannelHttpError(403, 'denied'));
    await service.handle(update(CRISIS));
    send.mockRejectedValueOnce(new Error('network'));
    await service.handle(update('привет'));
    expect(send.mock.calls.map((c) => c[0])).toEqual(['1000001', '1000001']);
    expect(track).not.toHaveBeenCalled();
  });
});

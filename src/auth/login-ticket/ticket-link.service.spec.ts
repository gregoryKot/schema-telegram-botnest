// Привязка аккаунта мессенджера к существующему (`intent: 'link'`).
//
// Перенесено с device-link.service.spec.ts — механизм тот же, изменилось имя.
// Главное, что держится тестами: порядок в approve (хозяин строки меняется ДО
// merge, иначе merge унесёт её вместе с исчезающим аккаунтом и забирать сессию
// будет неоткуда, хотя данные уже переехали).
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import {
  makeDeps,
  startLink,
  startLogin,
  MAX_USER,
  WEB_USER,
} from './login-ticket.harness.spec';

describe('preview — что человек видит до подтверждения', () => {
  it('показывает имя из мессенджера и сводку переезжающих данных', async () => {
    const { links, tickets } = makeDeps();
    const { userCode } = await startLink(tickets);

    expect(await links.preview(userCode, WEB_USER)).toEqual({
      provider: 'max',
      displayName: 'Гриша',
      sameAccount: false,
      summary: { Rating: 12 },
      combined: 0,
      twoFactorLost: false,
    });
  });

  // Экран привязки называет, сколько записей сольётся (волна 6): число —
  // из той же сводки, что и на /account/merge.
  it('сколько сольётся и сколько удалится — из сводки слияния; тот же аккаунт — 0 и {}', async () => {
    const { links, tickets, merge } = makeDeps();
    (merge.summarize as unknown as jest.Mock).mockResolvedValue({
      counts: { Note: 2 },
      combined: 3,
      lost: { Rating: 2 },
      twoFactorLost: false,
    });
    const { userCode } = await startLink(tickets);

    const other = await links.preview(userCode, WEB_USER);
    expect([other.combined, other.lost]).toEqual([3, { Rating: 2 }]);
    const same = await links.preview(userCode, MAX_USER);
    expect([same.combined, same.lost]).toEqual([0, {}]);
  });

  // Этот поток тоже зовёт merge.merge() в approve, значит второй фактор
  // переносимого аккаунта здесь так же пропадает. Предпросмотр обязан сказать
  // об этом — иначе человек молча остаётся без 2FA (аудит 2026-07, M4).
  it('второй фактор переносимого аккаунта пропадёт — предпросмотр предупреждает', async () => {
    const { links, tickets, merge } = makeDeps();
    (merge.summarize as unknown as jest.Mock).mockResolvedValue({
      counts: { Rating: 12 },
      twoFactorLost: true,
    });
    const { userCode } = await startLink(tickets);

    const preview = await links.preview(userCode, WEB_USER);
    expect(preview.twoFactorLost).toBe(true);
  });

  it('тот же аккаунт — переносить нечего, про 2FA не пугаем', async () => {
    const { links, tickets, merge } = makeDeps();
    (merge.summarize as unknown as jest.Mock).mockResolvedValue({
      counts: { Rating: 12 },
      twoFactorLost: true,
    });
    const { userCode } = await startLink(tickets);

    const preview = await links.preview(userCode, MAX_USER);
    expect(preview.sameAccount).toBe(true);
    expect(preview.twoFactorLost).toBe(false);
  });

  it('подтверждающий вошёл под тем же аккаунтом — переносить нечего', async () => {
    const { links, tickets } = makeDeps();
    const { userCode } = await startLink(tickets);

    const preview = await links.preview(userCode, MAX_USER);
    expect(preview.sameAccount).toBe(true);
    expect(preview.summary).toEqual({});
  });

  it('чужой код → отказ, ничего не подсказывая', async () => {
    const { links, tickets } = makeDeps();
    await startLink(tickets);
    await expect(links.preview('ZZZZZZZZ', WEB_USER)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('код просрочен → отказ', async () => {
    const { links, tickets, rows } = makeDeps();
    const { userCode } = await startLink(tickets);
    rows[0].expiresAt = new Date(Date.now() - 1000);
    await expect(links.preview(userCode, WEB_USER)).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('approve — 2FA переносимого аккаунта (аудит 11-29, Б1)', () => {
  it('без кода аккаунт с 2FA не сливается, билет остаётся годным', async () => {
    const { links, tickets, totp, merge, rows } = makeDeps();
    totp.isEnabled.mockResolvedValue(true);
    const { userCode } = await startLink(tickets);

    await expect(links.approve(userCode, WEB_USER)).rejects.toThrow(
      ForbiddenException,
    );
    expect(merge.merge).not.toHaveBeenCalled();
    expect(rows[0].approvedUserId).toBeNull();
  });

  it('неверный код — отказ, верный — перенос', async () => {
    const { links, tickets, totp, merge } = makeDeps();
    totp.isEnabled.mockResolvedValue(true);
    const { userCode } = await startLink(tickets);

    await expect(
      links.approve(userCode, WEB_USER, undefined, undefined, '000000'),
    ).rejects.toThrow(ForbiddenException);
    expect(merge.merge).not.toHaveBeenCalled();

    totp.verifyCode.mockResolvedValue(true);
    expect(
      await links.approve(userCode, WEB_USER, undefined, undefined, '123456'),
    ).toEqual({ merged: true });
    expect(totp.verifyCode).toHaveBeenLastCalledWith(MAX_USER, '123456');
  });

  it('тот же аккаунт — код не нужен', async () => {
    const { links, tickets, totp } = makeDeps();
    totp.isEnabled.mockResolvedValue(true);
    const { userCode } = await startLink(tickets);
    expect(await links.approve(userCode, MAX_USER)).toEqual({ merged: false });
  });
});

describe('approve — подтверждение привязки', () => {
  it('хозяин строки меняется ДО merge, иначе забирать сессию будет неоткуда', async () => {
    const { links, tickets, rows, merge } = makeDeps();
    const { userCode } = await startLink(tickets);

    let ownerAtMergeTime: bigint | null = null;
    (merge.merge as jest.Mock).mockImplementation(() => {
      ownerAtMergeTime = rows[0].userId;
      return Promise.resolve(undefined);
    });

    await links.approve(userCode, WEB_USER);
    expect(ownerAtMergeTime).toBe(WEB_USER);
  });

  it('привязывает провайдера мессенджера к целевому аккаунту и пишет аудит', async () => {
    const { links, tickets, auth, merge, securityLog } = makeDeps();
    const { userCode } = await startLink(tickets);

    expect(await links.approve(userCode, WEB_USER, '9.9.9.9')).toEqual({
      merged: true,
    });
    expect(merge.merge).toHaveBeenCalledWith(MAX_USER, WEB_USER);
    expect(auth.linkProviderToUser).toHaveBeenCalledWith(
      WEB_USER,
      'max',
      '777',
    );
    expect(securityLog.log).toHaveBeenCalledWith('merge_confirmed', {
      target: WEB_USER,
      source: MAX_USER,
      provider: 'max',
      ip: '9.9.9.9',
    });
  });

  it('тот же аккаунт — merge не запускается', async () => {
    const { links, tickets, merge } = makeDeps();
    const { userCode } = await startLink(tickets);

    expect(await links.approve(userCode, MAX_USER)).toEqual({ merged: false });
    expect(merge.merge).not.toHaveBeenCalled();
  });

  it('merge упал — билет уничтожен, повторно подтвердить нечего', async () => {
    const { links, tickets, rows, merge } = makeDeps();
    const { userCode } = await startLink(tickets);
    (merge.merge as jest.Mock).mockRejectedValue(new Error('таймаут'));

    await expect(links.approve(userCode, WEB_USER)).rejects.toThrow(
      BadRequestException,
    );
    expect(rows).toHaveLength(0);
  });

  it('второе подтверждение ТЕМ ЖЕ человеком — повтор: без второго переноса и второго аудита', async () => {
    const { links, tickets, merge, securityLog } = makeDeps();
    const { userCode } = await startLink(tickets);

    await links.approve(userCode, WEB_USER);
    await expect(links.approve(userCode, WEB_USER)).resolves.toEqual({
      merged: false,
      repeat: true,
    });
    expect(merge.merge).toHaveBeenCalledTimes(1);
    expect(securityLog.log).toHaveBeenCalledTimes(1);
  });

  it('второе подтверждение ЧУЖИМ человеком — по-прежнему отказ', async () => {
    const { links, tickets, merge } = makeDeps();
    const { userCode } = await startLink(tickets);

    await links.approve(userCode, WEB_USER);
    await expect(links.approve(userCode, 777n)).rejects.toThrow(
      'Код уже подтверждён',
    );
    expect(merge.merge).toHaveBeenCalledTimes(1);
  });

  it('билетом ВХОДА привязку не подтвердить — намерения не подменяются', async () => {
    const { links, tickets } = makeDeps();
    const { userCode } = await startLogin(tickets);
    await expect(links.approve(userCode, WEB_USER)).rejects.toThrow(
      BadRequestException,
    );
  });
});

describe('связка привязки целиком', () => {
  it('начал в мини-аппе → подтвердил в браузере → забрал сессию ЦЕЛЕВОГО аккаунта', async () => {
    const { links, tickets, auth } = makeDeps();
    const { deviceCode, userCode } = await startLink(tickets);

    await links.approve(userCode, WEB_USER);
    const result = await tickets.poll(deviceCode);

    expect(result.status).toBe('linked');
    expect(auth.issueTokens).toHaveBeenCalledWith(
      WEB_USER,
      undefined,
      undefined,
    );
  });
});

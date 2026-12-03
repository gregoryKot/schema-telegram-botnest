import { BotService } from './bot.service';

// Что именно сервис просит у Prisma: `where` и `select` чтений пользователя.
// Фейк с состоянием (bot.service.settings.spec.ts) отдаёт строку целиком и
// не заметит ни чужого id, ни выпавшего из select поля.
function makeSvc(row: Record<string, unknown> | null) {
  const findUnique = jest.fn((_args: unknown) => Promise.resolve(row));
  const svc = new BotService({ user: { findUnique } } as never);
  return { svc, findUnique };
}

describe('BotService.userToday — пояс уведомлений пользователя', () => {
  // 20:00 UTC: в Токио уже 2 января, в Москве ещё 1-е.
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01T20:00:00Z'));
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it('читает только notifyTimezone своего пользователя и считает день в этом поясе', async () => {
    const { svc, findUnique } = makeSvc({ notifyTimezone: 'Asia/Tokyo' });

    expect(await svc.userToday(7n)).toBe('2026-01-02');
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7n },
      select: { notifyTimezone: true },
    });
  });

  it('пользователя нет в БД → день по Москве, а не падение', async () => {
    const { svc } = makeSvc(null);

    expect(await svc.userToday(7n)).toBe('2026-01-01');
  });
});

describe('BotService.getConsentState / hasAcceptedDisclaimer — чтение согласия', () => {
  it('getConsentState читает согласие и редакцию своего пользователя', async () => {
    const { svc, findUnique } = makeSvc({
      disclaimerAccepted: true,
      consentVersion: '2026-11-27',
    });

    expect(await svc.getConsentState(7n)).toEqual({
      accepted: true,
      version: '2026-11-27',
    });
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7n },
      select: { disclaimerAccepted: true, consentVersion: true },
    });
  });

  it('getConsentState: пользователя нет → не принято, редакции нет', async () => {
    const { svc } = makeSvc(null);

    expect(await svc.getConsentState(7n)).toEqual({
      accepted: false,
      version: null,
    });
  });

  // Поля нет (undefined), а не false: только так срабатывает `?? false`.
  it('getConsentState: строка без полей согласия → не принято, редакция null', async () => {
    const { svc } = makeSvc({});

    expect(await svc.getConsentState(7n)).toEqual({
      accepted: false,
      version: null,
    });
  });

  it('hasAcceptedDisclaimer читает только disclaimerAccepted своего пользователя', async () => {
    const { svc, findUnique } = makeSvc({ disclaimerAccepted: true });

    expect(await svc.hasAcceptedDisclaimer(7n)).toBe(true);
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7n },
      select: { disclaimerAccepted: true },
    });
  });
});

describe('BotService.getUserSettings — набор полей', () => {
  // Поле, выпавшее из select, молча пропадает из настроек кабинета и из
  // расписания напоминаний: список сверяется целиком.
  it('просит у Prisma ровно поля настроек своего пользователя', async () => {
    const { svc, findUnique } = makeSvc({ notifyEnabled: true });

    await svc.getUserSettings(7n);

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 7n },
      select: {
        notifyEnabled: true,
        notifyLocalHour: true,
        notifyTimezone: true,
        notifyReminderEnabled: true,
        notifySummaryEnabled: true,
        adsConsentAt: true,
        notifyWeeklyRepeatEnabled: true,
        notifyFrequency: true,
        notifyQuietStart: true,
        notifyQuietEnd: true,
        notifyGamified: true,
        notifyPausedUntil: true,
        notifyNextRemindDate: true,
        disclaimerAccepted: true,
        addressForm: true,
        pairCardDismissed: true,
        mySchemaIds: true,
        myModeIds: true,
        therapistShareCards: true,
        therapistShareProfile: true,
        uiPrefs: true,
      },
    });
  });
});

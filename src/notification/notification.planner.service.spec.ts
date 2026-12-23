import {
  NotificationPlannerService,
  PlannerUser,
} from './notification.planner.service';

// 2026-07-02 — четверг; 2026-07-05 — воскресенье
const NOW = new Date('2026-07-02T00:05:00Z');
const SUNDAY = new Date('2026-07-05T00:05:00Z');
const FIRST_OF_MONTH = new Date('2026-08-01T00:05:00Z'); // суббота

function makeUser(overrides: Partial<PlannerUser> = {}): PlannerUser {
  return {
    id: BigInt(42),
    notifyTimezone: 'Europe/Moscow',
    notifyLocalHour: 21,
    notifyReminderEnabled: true,
    notifyFrequency: 0,
    notifyAdaptiveLevel: 0,
    notifyIgnoredCount: 0,
    notifyNextRemindDate: null,
    notifySkipAckDate: null,
    notifyLastEvalDate: null,
    notifyPausedUntil: null,
    ...overrides,
  };
}

function makeDeps() {
  const notifications = {
    schedule: jest.fn().mockResolvedValue(undefined),
    cancel: jest.fn().mockResolvedValue(undefined),
    hasPending: jest.fn().mockResolvedValue(false),
  } as any;
  // «Снять + поставить» одной транзакцией (replace-pending.ts): мок раскладывает
  // его на те же вызовы — проверки по schedule не зависят от пути.
  notifications.replacePending = jest.fn(
    async (u: bigint, t: string, at: Date, p?: object) => {
      await notifications.cancel(u, t);
      await notifications.schedule(u, t, at, p);
    },
  );
  // Перерыв/сводка вместо напоминания — та же транзакция (swapReminder);
  // «такое уже стоит» проверяется под её локом (SwapGuard).
  notifications.swapReminder = jest.fn(
    async (
      u: bigint,
      t: string,
      at: Date,
      p?: object,
      guard?: { unlessPending?: boolean },
    ) => {
      if (guard?.unlessPending && (await notifications.hasPending(u, t)))
        return;
      await notifications.cancel(u, 'reminder');
      await notifications.schedule(u, t, at, p);
    },
  );
  const cadence = {
    claimPlanDay: jest.fn().mockResolvedValue(true),
    expirePauseIfDue: jest.fn().mockResolvedValue('none'),
    evaluate: jest.fn().mockResolvedValue({ remindToday: true }),
    nextReminderSeq: jest.fn().mockResolvedValue(1),
  } as any;
  const botService = {
    getNeeds: jest.fn().mockReturnValue([
      { id: 'attachment', emoji: '🤝', chartLabel: 'Привязанность' },
      { id: 'autonomy', emoji: '🚀', chartLabel: 'Автономия' },
    ]),
  } as any;
  const practices = {
    getMissedPlans: jest.fn().mockResolvedValue([]),
  } as any;
  const analytics = {
    getDaysSinceLastFill: jest.fn().mockResolvedValue(1),
    getWeeklyStats: jest.fn().mockResolvedValue([]),
    getBestDayOfWeek: jest.fn().mockResolvedValue(null),
    getConsecutiveDays: jest.fn().mockResolvedValue(0),
    getHistoryRatings: jest.fn().mockResolvedValue([]),
    getLowStreakNeeds: jest.fn().mockResolvedValue([]),
    getTotalDaysFilled: jest.fn().mockResolvedValue(0),
    getProfileInsight: jest.fn().mockResolvedValue(null),
  } as any;
  return { notifications, cadence, botService, practices, analytics };
}

function make(deps = makeDeps()) {
  return {
    deps,
    svc: new NotificationPlannerService(
      deps.notifications,
      deps.cadence,
      deps.botService,
      deps.analytics,
      deps.practices,
    ),
  };
}

function scheduledTypes(deps: ReturnType<typeof makeDeps>): string[] {
  return deps.notifications.schedule.mock.calls.map((c: any[]) => c[1]);
}

describe('NotificationPlannerService.planDay — дневной бюджет', () => {
  it('пауза активна → ничего не планируется', async () => {
    const { svc, deps } = make();
    deps.cadence.expirePauseIfDue.mockResolvedValue('paused');
    const user = makeUser();
    await svc.planDay(user, NOW);
    expect(deps.cadence.expirePauseIfDue).toHaveBeenCalledWith(
      user,
      NOW,
      '2026-07-02',
    );
    expect(deps.notifications.schedule).not.toHaveBeenCalled();
    expect(deps.cadence.evaluate).not.toHaveBeenCalled();
  });

  // Аудит 2026-10: доделка полуночного обхода после рестарта зовёт planDay
  // повторно для уже обойдённого человека. evaluate второй раз отвечает «не
  // день напоминания», и без захвата дня планировщик добавлял practice_missed
  // или инсайт к уже стоящему reminder — два проактивных за день.
  it('день уже забран (повтор обхода) → ни оценки, ни снятия паузы, ни одного уведомления', async () => {
    const { svc, deps } = make();
    deps.cadence.claimPlanDay.mockResolvedValue(false);
    deps.practices.getMissedPlans.mockResolvedValue([
      { practiceText: 'дыхание' },
    ]);
    const user = makeUser();
    await svc.planDay(user, NOW);
    expect(deps.cadence.claimPlanDay).toHaveBeenCalledWith(
      user,
      NOW,
      '2026-07-02',
    );
    expect(scheduledTypes(deps)).toEqual([]);
    expect(deps.cadence.expirePauseIfDue).not.toHaveBeenCalled();
    expect(deps.cadence.evaluate).not.toHaveBeenCalled();
  });

  it('день забран этим вызовом → обычное планирование с тем же now', async () => {
    const { svc, deps } = make();
    const user = makeUser();
    await svc.planDay(user, NOW);
    expect(deps.cadence.claimPlanDay).toHaveBeenCalledWith(
      user,
      NOW,
      '2026-07-02',
    );
    expect(scheduledTypes(deps)).toEqual(['reminder']);
  });

  it('пауза истекла → только welcome_back', async () => {
    const { svc, deps } = make();
    deps.cadence.expirePauseIfDue.mockResolvedValue('expired');
    await svc.planDay(makeUser(), NOW);
    expect(scheduledTypes(deps)).toEqual(['welcome_back']);
    expect(deps.cadence.evaluate).not.toHaveBeenCalled();
  });

  it('обычный день напоминания → ровно один reminder', async () => {
    const { svc, deps } = make();
    await svc.planDay(makeUser(), NOW);
    expect(scheduledTypes(deps)).toEqual(['reminder']);
  });

  it('remindToday=false и нет других причин → тишина', async () => {
    const { svc, deps } = make();
    deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
    const user = makeUser();
    await svc.planDay(user, NOW);
    expect(deps.cadence.evaluate).toHaveBeenCalledWith(
      user,
      NOW,
      '2026-07-02',
      expect.anything(),
    );
    expect(deps.notifications.schedule).not.toHaveBeenCalled();
  });

  it('notifyReminderEnabled=false → reminder не планируется', async () => {
    const { svc, deps } = make();
    await svc.planDay(makeUser({ notifyReminderEnabled: false }), NOW);
    expect(scheduledTypes(deps)).not.toContain('reminder');
  });

  it('движок оценивается каждую ночь даже когда день занят lapsing-сообщением', async () => {
    const { svc, deps } = make();
    deps.analytics.getDaysSinceLastFill.mockResolvedValue(3);
    const user = makeUser();
    await svc.planDay(user, NOW);
    expect(deps.cadence.evaluate).toHaveBeenCalledWith(
      user,
      NOW,
      '2026-07-02',
      expect.anything(),
    );
  });

  describe('перерывы', () => {
    it.each([
      [3, 'lapsing_3'],
      [7, 'dormant_7'],
      [30, 'reengagement_30'],
      [75, 'nudge'], // 30 + 45
      [120, 'nudge'], // 30 + 90
    ])('день %i → %s (и отмена reminder)', async (days, type) => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(days);
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual([type]);
      expect(deps.notifications.cancel).toHaveBeenCalledWith(
        BigInt(42),
        'reminder',
      );
    });

    it('день 2 больше НЕ триггерит ничего (lapsing_2 удалён) — идёт обычный reminder', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(2);
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['reminder']);
    });

    it('lapsing_3 подавляется когда юзер САМ выбрал редкую частоту (notifyFrequency≥2)', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(3);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      const user = makeUser({ notifyFrequency: 2 });
      await svc.planDay(user, NOW);
      expect(deps.cadence.evaluate).toHaveBeenCalledWith(
        user,
        NOW,
        '2026-07-02',
        expect.anything(),
      );
      expect(deps.notifications.schedule).not.toHaveBeenCalled();
    });

    // Регрессия на инцидент 2026-07-15: адаптивно-задавленный юзер (частоту снизил
    // движок из-за игноров, сам он редкий контакт не выбирал) ДОЛЖЕН получать мягкие
    // сообщения про перерыв, а не оставаться с сухими напоминаниями.
    it('адаптивно-задавленный юзер (frequency=0, adaptive=2) на 3 день ВСЁ ЕЩЁ получает lapsing_3', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(3);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      await svc.planDay(
        makeUser({ notifyFrequency: 0, notifyAdaptiveLevel: 2 }),
        NOW,
      );
      expect(scheduledTypes(deps)).toEqual(['lapsing_3']);
    });

    it('dormant_7 подавляется когда юзер сам выбрал редкую частоту, но reengagement_30 — нет', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(7);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      await svc.planDay(makeUser({ notifyFrequency: 3 }), NOW);
      expect(deps.notifications.schedule).not.toHaveBeenCalled();

      deps.analytics.getDaysSinceLastFill.mockResolvedValue(30);
      await svc.planDay(makeUser({ notifyFrequency: 3 }), NOW);
      expect(scheduledTypes(deps)).toEqual(['reengagement_30']);
    });

    it('не дублирует lapsing при уже стоящем pending', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(3);
      deps.notifications.hasPending.mockResolvedValue(true);
      await svc.planDay(makeUser(), NOW);
      expect(deps.notifications.hasPending).toHaveBeenCalledWith(
        BigInt(42),
        'lapsing_3',
      );
      expect(deps.notifications.schedule).not.toHaveBeenCalled();
    });

    // Долгий перерыв (≥7 дней, но не milestone-день): сухое напоминание молчит совсем —
    // контакт держат только мягкие milestone-сообщения. Это авто-затихание.
    it.each([8, 10, 20, 40])(
      'день %i (не milestone) + remindToday → напоминание подавлено, тишина',
      async (days) => {
        const { svc, deps } = make();
        deps.analytics.getDaysSinceLastFill.mockResolvedValue(days);
        deps.cadence.evaluate.mockResolvedValue({ remindToday: true });
        await svc.planDay(makeUser(), NOW);
        expect(deps.analytics.getDaysSinceLastFill).toHaveBeenCalledWith(
          BigInt(42),
          'Europe/Moscow',
        );
        expect(deps.notifications.schedule).not.toHaveBeenCalled();
        expect(deps.cadence.nextReminderSeq).not.toHaveBeenCalled();
      },
    );

    it('короткий перерыв (день 5) + remindToday → напоминание всё же идёт, но перерыв-осознающее', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(5);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: true });
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['reminder']);
      expect(deps.notifications.schedule.mock.calls[0][3]).toMatchObject({
        onBreak: true,
        compactControls: false,
      });
    });

    // Граница daysSince>=7 (строка "if (daysSince >= 7) return") ловится ТОЛЬКО
    // ровно на 7 — при 8+ мутация >= → > даёт тот же результат (8>7 тоже true).
    // Чтобы дойти сюда с daysSince=7 (не быть перехваченным dormant_7 выше),
    // юзер должен САМ выбрать редкую частоту (chosenSparse).
    it('день 7 (ровно граница) + редкая частота + remindToday → напоминание подавлено', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(7);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: true });
      await svc.planDay(makeUser({ notifyFrequency: 2 }), NOW);
      expect(scheduledTypes(deps)).toEqual([]);
    });

    // Граница onBreak (daysSince>=3): день 2 не onBreak, день 3 — onBreak.
    // День 3 при обычной частоте перехватывается lapsing_3, поэтому здесь тоже
    // нужна редкая частота, чтобы дойти до scheduleReminder именно с daysSince=3.
    it('день 2 → onBreak=false (граница снизу)', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(2);
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['reminder']);
      expect(deps.notifications.schedule.mock.calls[0][3]).toMatchObject({
        onBreak: false,
      });
    });

    it('день 3 (ровно граница) + редкая частота → onBreak=true', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(3);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: true });
      await svc.planDay(makeUser({ notifyFrequency: 2 }), NOW);
      expect(scheduledTypes(deps)).toEqual(['reminder']);
      expect(deps.notifications.schedule.mock.calls[0][3]).toMatchObject({
        onBreak: true,
      });
    });

    it('nudge-уведомление несёт daysSince в payload', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(75);
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['nudge']);
      expect(deps.notifications.schedule.mock.calls[0][3]).toEqual({
        daysSince: 75,
      });
    });
  });

  describe('перерыв-осознающий тон и компактные кнопки', () => {
    it('активный вовлечённый юзер (daysSince<3, ignored=0) → onBreak=false, компактные кнопки', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(1);
      await svc.planDay(makeUser({ notifyIgnoredCount: 0 }), NOW);
      const payload = deps.notifications.schedule.mock.calls[0][3];
      expect(payload).toMatchObject({ onBreak: false, compactControls: true });
    });

    it('юзер с признаком усталости (ignored>0) → полный набор кнопок даже без перерыва', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(1);
      await svc.planDay(makeUser({ notifyIgnoredCount: 1 }), NOW);
      expect(deps.notifications.schedule.mock.calls[0][3].compactControls).toBe(
        false,
      );
    });

    it('variant берётся из seq (ротация без календарных совпадений)', async () => {
      const { svc, deps } = make();
      deps.cadence.nextReminderSeq.mockResolvedValue(7);
      await svc.planDay(makeUser(), NOW);
      const payload = deps.notifications.schedule.mock.calls[0][3];
      expect(payload.variant).toBe(2); // 7 % 5
    });
  });

  describe('weekly / donate', () => {
    it('воскресенье + активен → weekly вместо reminder', async () => {
      const { svc, deps } = make();
      deps.analytics.getWeeklyStats.mockResolvedValue([
        { needId: 'attachment', avg: 6, trend: '→' },
      ]);
      await svc.planDay(makeUser(), SUNDAY);
      expect(scheduledTypes(deps)).toEqual(['weekly']);
      expect(deps.notifications.cancel).toHaveBeenCalledWith(
        BigInt(42),
        'reminder',
      );
    });

    it('воскресенье + спит ≥7 дней → weekly не шлём', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(10);
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      await svc.planDay(makeUser(), SUNDAY);
      expect(scheduledTypes(deps)).not.toContain('weekly');
    });

    it('1-е число + активен → donate_reminder (один в день)', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      await svc.planDay(makeUser(), FIRST_OF_MONTH);
      expect(scheduledTypes(deps)).toEqual(['donate_reminder']);
    });

    // Порог ужат до <7: на перерыве ≥7 дней всё молчит, донат не должен выбиваться.
    it('1-е число + перерыв ≥7 дней → donate_reminder НЕ шлём', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(9);
      await svc.planDay(makeUser(), FIRST_OF_MONTH);
      expect(scheduledTypes(deps)).not.toContain('donate_reminder');
    });

    // Граница daysSince>=0 (снизу) для weekly и donate — оба условия начинаются
    // с ">=0"; мутация на ">0" отсекла бы ровно daysSince=0 и только его.
    it('воскресенье + daysSince=0 (граница снизу) → weekly шлём', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(0);
      await svc.planDay(makeUser(), SUNDAY);
      expect(scheduledTypes(deps)).toEqual(['weekly']);
    });

    it('1-е число + daysSince=0 (граница снизу) → donate_reminder шлём', async () => {
      const { svc, deps } = make();
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(0);
      await svc.planDay(makeUser(), FIRST_OF_MONTH);
      expect(scheduledTypes(deps)).toEqual(['donate_reminder']);
    });
  });

  describe('дни без напоминания', () => {
    it('вчерашний невыполненный план → practice_missed', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.practices.getMissedPlans.mockResolvedValue([
        { practiceText: 'Позвонить другу' },
      ]);
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['practice_missed']);
    });

    it('низкая потребность → low_streak_insight без payload (РКН, #1135)', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.analytics.getLowStreakNeeds.mockResolvedValue(['attachment']);
      await svc.planDay(makeUser({ hasPush: true }), NOW);
      expect(scheduledTypes(deps)).toEqual(['low_streak_insight']);
      expect(deps.notifications.schedule.mock.calls[0][3]).toBeUndefined();
    });

    // Инсайт выведен из оценок — в Telegram не уходит (PUSH_ONLY_TYPES): без
    // подписки в приложении его не ставят, и напоминание он не вытесняет.
    it.each([[{ hasPush: false }], [{}]])(
      'без подписки в приложении (%j) низкая потребность — тишина',
      async (over) => {
        const { svc, deps } = make();
        deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
        deps.analytics.getLowStreakNeeds.mockResolvedValue(['attachment']);
        await svc.planDay(makeUser(over), NOW);
        expect(scheduledTypes(deps)).toEqual([]);
        expect(deps.notifications.swapReminder.mock.calls).toEqual([]);
        // Оценки для того, кому инсайт не дойдёт, даже не читаются.
        expect(deps.analytics.getLowStreakNeeds.mock.calls).toEqual([]);
      },
    );

    // Хвост волны 9: донат, план и инсайт ставились мимо замены напоминания —
    // правка настроек до обхода оставляла напоминание рядом. Теперь все три
    // встают вместо него тем же локом (swapReminder, replace-pending.ts).
    it.each([
      [
        'donate_reminder',
        FIRST_OF_MONTH,
        (d: ReturnType<typeof makeDeps>) => d,
      ],
      [
        'practice_missed',
        NOW,
        (d: ReturnType<typeof makeDeps>) => {
          d.practices.getMissedPlans.mockResolvedValue([
            { practiceText: 'Позвонить другу' },
          ]);
          return d;
        },
      ],
      [
        'low_streak_insight',
        NOW,
        (d: ReturnType<typeof makeDeps>) => {
          d.analytics.getLowStreakNeeds.mockResolvedValue(['attachment']);
          return d;
        },
      ],
    ])(
      '%s встаёт вместо напоминания (swapReminder)',
      async (type, now, prep) => {
        const deps = prep(makeDeps());
        deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
        const { svc } = make(deps);
        await svc.planDay(makeUser({ hasPush: true }), now);
        expect(
          deps.notifications.swapReminder.mock.calls.map(
            (c: unknown[]) => c[1],
          ),
        ).toEqual([type]);
        expect(deps.notifications.cancel).toHaveBeenCalledWith(
          expect.anything(),
          'reminder',
        );
      },
    );

    it('в день напоминания practice_missed уступает reminder (бюджет)', async () => {
      const { svc, deps } = make();
      deps.practices.getMissedPlans.mockResolvedValue([
        { practiceText: 'Позвонить другу' },
      ]);
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['reminder']);
    });
  });

  describe('value_recap (день 14)', () => {
    it('день 14 + есть портрет → value_recap только с числом дней', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(14);
      deps.analytics.getProfileInsight.mockResolvedValue({
        totalDays: 20,
        strongest: 'attachment',
        strongestAvg: 7.2,
        weakest: 'autonomy',
        weakestAvg: 4.1,
      });
      await svc.planDay(makeUser(), NOW);
      expect(scheduledTypes(deps)).toEqual(['value_recap']);
      const payload = deps.notifications.schedule.mock.calls[0][3];
      // Потребностей и средних в очереди нет (РКН, #1135).
      expect(payload).toEqual({ totalDays: 20 });
    });

    it('день 14 без портрета → тишина (не шлём value_recap)', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(14);
      deps.analytics.getProfileInsight.mockResolvedValue(null);
      await svc.planDay(makeUser(), NOW);
      expect(deps.analytics.getProfileInsight).toHaveBeenCalledWith(BigInt(42));
      expect(deps.notifications.schedule).not.toHaveBeenCalled();
    });

    it('день 14, value_recap уже стоит → портрет не считается, нового нет', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.analytics.getDaysSinceLastFill.mockResolvedValue(14);
      deps.notifications.hasPending.mockImplementation(
        async (_u: bigint, t: string) => t === 'value_recap',
      );
      await svc.planDay(makeUser(), NOW);
      expect(deps.notifications.hasPending).toHaveBeenCalledWith(
        BigInt(42),
        'value_recap',
      );
      expect(deps.analytics.getProfileInsight).not.toHaveBeenCalled();
      expect(scheduledTypes(deps)).toEqual([]);
    });
  });

  describe('игровой режим', () => {
    it('gamified + серия 6 → reminder с approachingStreak=7', async () => {
      const { svc, deps } = make();
      deps.analytics.getConsecutiveDays.mockResolvedValue(6);
      await svc.planDay(makeUser({ notifyGamified: true }), NOW);
      const payload = deps.notifications.schedule.mock.calls[0][3];
      expect(payload.gamified).toBe(true);
      expect(payload.approachingStreak).toBe(7);
    });

    it('не gamified → approachingStreak undefined', async () => {
      const { svc, deps } = make();
      deps.analytics.getConsecutiveDays.mockResolvedValue(6);
      await svc.planDay(makeUser(), NOW);
      const payload = deps.notifications.schedule.mock.calls[0][3];
      expect(payload.gamified).toBe(false);
      expect(payload.approachingStreak).toBeUndefined();
    });
  });

  describe('value-anchored донат', () => {
    it('1-е число → donate_reminder с totalDays', async () => {
      const { svc, deps } = make();
      deps.cadence.evaluate.mockResolvedValue({ remindToday: false });
      deps.analytics.getTotalDaysFilled.mockResolvedValue(45);
      await svc.planDay(makeUser(), FIRST_OF_MONTH);
      expect(scheduledTypes(deps)).toEqual(['donate_reminder']);
      const payload = deps.notifications.schedule.mock.calls[0][3];
      expect(payload.totalDays).toBe(45);
    });
  });
});

describe('пакетные чтения обхода', () => {
  const reads = (days: number) =>
    ({
      daysSinceLastFill: jest.fn().mockResolvedValue(days),
      currentStreak: jest.fn().mockResolvedValue(0),
    }) as any;

  it('снимок говорит 14, а запись уже есть → reminder, не value_recap', async () => {
    const { svc, deps } = make();
    deps.analytics.getDaysSinceLastFill.mockResolvedValue(0);
    await svc.planDay(makeUser(), NOW, reads(14));
    expect(scheduledTypes(deps)).toEqual(['reminder']);
  });

  it('не день перерыва → по человеку не перечитываем', async () => {
    const { svc, deps } = make();
    await svc.planDay(makeUser(), NOW, reads(1));
    expect(deps.analytics.getDaysSinceLastFill).not.toHaveBeenCalled();
    expect(scheduledTypes(deps)).toEqual(['reminder']);
  });

  it('chunkReads отдаёт чтения пачки', () => {
    const { svc } = make();
    expect(svc.chunkReads([], NOW).daysSinceLastFill).toEqual(
      expect.any(Function),
    );
  });
});

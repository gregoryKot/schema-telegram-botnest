/** Payload напоминания: серия и ротация текста (потребностей в нём нет — РКН, #1135). */
export function reminderPayload(
  streak: number,
  seq: number,
  fill: { gamified: boolean; daysSince: number; ignoredCount: number },
) {
  const { gamified, daysSince, ignoredCount } = fill;
  // Ротация текста — по монотонному счётчику отправленных напоминаний (seq),
  // а не по календарному дню: при фиксированном интервале dayIndex % N совпадал
  // и юзер видел один и тот же текст подряд (инцидент со скриншотом 2026-07-15).
  // seq растёт на 1 на каждое реальное напоминание → соседние всегда различаются.
  const onBreak = daysSince >= 3;
  // В игровом режиме подсвечиваем ближайшую веху: если завтра серия достигнет 7/14/30.
  const approachingStreak = gamified
    ? [7, 14, 30].find((m) => streak + 1 === m)
    : undefined;
  return {
    streak,
    variant: seq % 5,
    gamified,
    approachingStreak,
    onBreak,
    // Компактная клавиатура только для вовлечённого юзера без признаков усталости.
    compactControls: ignoredCount === 0 && !onBreak,
  };
}

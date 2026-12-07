// «Сейчас» стаба: даты данных (dayBack, «сегодня» ручек) и Date страницы считаются от одного
// момента. Спек с данными, зависящими от дня (свёртки по месяцу), фиксирует его — test.use({ now }).
let fixed: number | null = null;

/** Текущий момент стаба: зафиксированный спеком или настоящий. */
export function stubNow(): Date {
  return new Date(fixed ?? Date.now());
}

/** Фиксирует «сейчас» стаба; `null` — снова настоящее время. */
export function setStubNow(at: Date | null): void {
  fixed = at ? at.getTime() : null;
}

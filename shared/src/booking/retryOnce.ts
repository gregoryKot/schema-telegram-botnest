// Загрузка расписания с одним повтором после паузы: короткий сбой сети или
// перезапуск сервера не выдаёт себя за «расписание не загрузилось».
export const RETRY_DELAY_MS = 1000;

export function retryOnce<T>(
  load: () => Promise<T>,
  delayMs = RETRY_DELAY_MS,
): Promise<T> {
  return load().catch(
    () =>
      new Promise<T>((resolve, reject) => {
        setTimeout(() => {
          load().then(resolve, reject);
        }, delayMs);
      }),
  );
}

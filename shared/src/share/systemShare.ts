// Единственный вход к системной шторке для файлов. Промис шторки бывает вечным (она закрыта, а
// ответа нет), поэтому кнопку отпускают в onHandOff, а не по его итогу.

/** Второе касание, пока шторка только открывается, — не новая попытка и не сбой. */
const OPENING_MS = 1500;
let openedAt: number | null = null;

export async function systemShare(
  data: ShareData,
  onHandOff?: () => void,
): Promise<void> {
  if (openedAt !== null && Date.now() - openedAt < OPENING_MS) {
    onHandOff?.();
    throw new DOMException('share is opening', 'AbortError');
  }
  const mine = Date.now();
  openedAt = mine;
  try {
    const done = navigator.share(data);
    onHandOff?.();
    await done;
  } finally {
    if (openedAt === mine) openedAt = null;
  }
}

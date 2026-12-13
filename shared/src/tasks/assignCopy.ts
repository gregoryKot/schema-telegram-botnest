// Что форма «Новое задание» обещает терапевту — общее для обоих фронтендов.
// До 2026-10-26 лист обещал «Появится у клиента в мини-аппе – он выполняет
// самостоятельно» любому клиенту: неверно для клиента сайта, мужской род, а
// офлайн-клиенту (без аккаунта) задание не показывалось нигде, и
// закрыть его было нельзя (QA-проход). Офлайн-клиенту задание — пометка
// терапевта: выполненным её отмечает сам терапевт в карточке клиента.

export const ASSIGN_LEAD_ONLINE =
  'Задание появится у клиента в приложении. Когда оно будет выполнено, статус обновится здесь.';

export const ASSIGN_LEAD_OFFLINE =
  'Клиент не пользуется приложением, поэтому задание останется пометкой в карточке: отметить его выполненным можно на вкладке «Задания».';

/** Строка под плитками офлайн-клиенту: почему плитка одна и что есть взамен. */
export const ASSIGN_OFFLINE_TILES_NOTE =
  'Упражнения приложения появятся здесь, когда клиент подключится. Пока — своё задание или задание из справочника ниже.';

export function assignTilesNote(
  clientId: string | undefined,
  offline?: boolean,
): string | null {
  return clientId !== undefined && offline ? ASSIGN_OFFLINE_TILES_NOTE : null;
}

/** Подпись под заголовком формы; своей цели клиента она не нужна. */
export function assignLead(
  clientId: string | undefined,
  offline?: boolean,
): string | null {
  if (clientId === undefined) return null;
  return offline ? ASSIGN_LEAD_OFFLINE : ASSIGN_LEAD_ONLINE;
}

/**
 * Типы, которые можно назначить. Офлайн-клиенту — только «Своё задание»:
 * упражнения и серии живут в приложении, которого у клиента нет, прогресс
 * серии считать не из чего.
 */
export function assignableOptions<T extends { type: string }>(
  options: T[],
  clientId: string | undefined,
  offline?: boolean,
): T[] {
  if (clientId === undefined || !offline) return options;
  return options.filter((o) => o.type === 'custom');
}

// Текст подтверждения «Удалить клиента» — один на оба фронтенда (правило №3).
// removeClient на бэке стирает насовсем заметки по сессиям, концептуализацию
// и карты режимов терапевта. У виртуального (оффлайн) клиента, offline,
// нет аккаунта: удаляется вся карточка вместе с заданиями. У клиента с
// аккаунтом его данные остаются у него, терапевт теряет доступ. Что обещает
// текст, делает removeClient (e2e therapy-remove-client). Тексты безличные.
export interface RemoveClientConfirmInput {
  offline?: boolean;
  clientAlias?: string | null;
  name?: string | null;
}

export function removeClientConfirmCopy(client: RemoveClientConfirmInput): {
  title: string;
  message: string;
} {
  const name = client.clientAlias ?? client.name;
  const title = name ? `Удалить клиента «${name}»?` : 'Удалить клиента?';
  const message = client.offline === true
    ? 'Карточка, заметки по сессиям, концептуализация, графические карты и задания удалятся насовсем. Вернуть их не получится.'
    : 'Заметки по сессиям, концептуализация и графические карты удалятся насовсем. Дневники, оценки и задания останутся в аккаунте клиента, но доступ к ним закроется.';
  return { title, message };
}

// Текст уведомления для MAX: шаблон Telegram без кнопок. Кнопки-ссылки (сайт,
// «Поддержать») становятся строкой «подпись: адрес»; кнопки-действия бота
// (callback: «Через час», «Пауза») в MAX не работают и отбрасываются — то же
// самое делается на сайте, куда ведёт ссылка «Открыть».
type Button = { text?: unknown; url?: unknown; web_app?: { url?: unknown } };

/** Строки «подпись: адрес» по кнопкам-ссылкам разметки, без повторов адреса. */
export function linkLines(markup: unknown): string[] {
  const rows = (markup as { inline_keyboard?: unknown } | null)
    ?.inline_keyboard;
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  const lines: string[] = [];
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    for (const btn of row as Button[]) {
      const href = btn?.web_app?.url ?? btn?.url;
      if (typeof href !== 'string' || !/^https:\/\//.test(href)) continue;
      if (seen.has(href)) continue;
      seen.add(href);
      const label = typeof btn.text === 'string' ? btn.text.trim() : '';
      lines.push(label ? `${label}: ${href}` : href);
    }
  }
  return lines;
}

/** Текст шаблона + ссылки из его кнопок (чистая функция). */
export function toMaxText(text: string, markup?: unknown): string {
  const links = linkLines(markup);
  return links.length ? `${text}\n\n${links.join('\n')}` : text;
}

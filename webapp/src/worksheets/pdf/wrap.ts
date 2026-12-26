// Перенос текста по ширине. Свой, а не splitTextToSize: нужны абзацы пользователя
// и разрыв слова длиннее строки (ссылка, «ааааа»), иначе текст уходит за поле.
export function wrapText(text: string, width: number, measure: (s: string) => number): string[] {
  const out: string[] = [];
  for (const para of cleanText(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word;
      if (measure(next) <= width) { line = next; continue; }
      if (line) out.push(line);
      line = word;
      while (measure(line) > width && line.length > 1) {
        let n = line.length - 1;
        while (n > 1 && measure(line.slice(0, n)) > width) n--;
        out.push(line.slice(0, n));
        line = line.slice(n);
      }
    }
    out.push(line);
  }
  return out;
}

/** Знаки, которых нет в шрифтах листа (эмодзи, стрелки), печатались бы пустыми квадратами. */
export function cleanText(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[\t\u2009\u202f]/g, ' ')
    .replace(/[\u2010\u2011]/g, '-')
    .replace(/[^\n\u0020-\u007e\u00a0-\u00ff\u0401-\u045f\u2013\u2014\u2018\u2019\u201c-\u201e\u2022\u2026\u2116\u2212]/gu, '')
    .replace(/ {2,}/g, ' ')
    .trim();
}

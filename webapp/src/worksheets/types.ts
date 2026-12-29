// Печатный лист упражнения: описание без единой команды рисования. Лист собирает
// sheets/*, рисует pdf/renderSheet.ts — новое упражнение добавляет только описание.

/** Строка «номер · вопрос · место для ответа». Без answer — пустое поле бланка. */
export interface SheetRow { title: string; hint?: string; answer?: string }

/** Клетка таблицы: текст, квадратик для галочки или пустое место. */
export interface SheetCell { text?: string; check?: boolean; checked?: boolean }

export interface SheetColumn { title: string; hint?: string; /** Доля ширины, по умолчанию 1. */ w?: number }

/** blankH — высота пустой строки, мм: блок не последний и страницу не забирает. Без неё строки делят остаток поровну. */
export type SheetBlock =
  | { kind: 'rows'; rows: SheetRow[]; /** Без номеров. */ plain?: boolean; blankH?: number }
  /** Таблица; labels — подписи строк слева (дни недели). Строк не меньше, чем labels или cells. */
  | { kind: 'grid'; columns: SheetColumn[]; labels?: string[]; cells?: SheetCell[][]; rows?: number; blankH?: number }
  /** Линованное поле под длинный текст. */
  | { kind: 'lines'; lead?: string; text?: string }
  /** Колесо 0–10 и таблица оценок к нему. */
  | { kind: 'wheel'; sectors: WheelSector[] }
  /** Заголовок раздела: остаётся на одной странице с началом следующего блока. */
  | { kind: 'heading'; text: string }
  | { kind: 'note'; lead?: string; text: string };

export interface WheelSector { title: string; hint: string; color: readonly [number, number, number]; value?: number }

export interface Sheet {
  /** Имя файла без расширения, латиницей. */
  file: string;
  eyebrow: string;
  title: string;
  lede: string;
  /** Поля справа от заголовка: одна дата или «неделя с … по …». */
  date: { kind: 'day'; value?: string } | { kind: 'week' };
  /** lede — само задание, а не пояснение: крупно и чёрным. */
  task?: boolean;
  landscape?: boolean;
  blocks: SheetBlock[];
}

/** Расхождение авторов: один спор — одна запись, остальные места на неё ссылаются (`divergenceIds`). */
export interface AuthorDivergence {
  id: string;
  title: string;
  /** О чём спор, одной фразой. */
  question: string;
  /** Кто как отвечает и при каком условии; метки книг — в тексте. */
  positions: { authors: string; stance: string }[];
  /** Как выбирать на сессии: только то, что сказано в источниках. */
  practice?: string;
  sources: string;
  /** Фраза, по которой текст записи считается касающимся спора: такая запись ссылается на него. */
  marker: RegExp;
}

/** Записи, которых касается спор авторов: сама позиция лежит в divergences.ts, здесь только id. */
export interface DivergenceLinks {
  divergenceIds?: string[];
}

/** Заголовок блока на листе: один блок на лист, тексты — guide/divergences.ts. */
export const DIVERGENCE_TITLE = 'Авторы расходятся';

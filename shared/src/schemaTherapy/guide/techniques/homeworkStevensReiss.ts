import { cognitive, flashcards as flashcardsStevens } from './homeworkStevens';
import { flashcardsReiss } from './flashcardsReiss';

/** Цепочка homework.ts: Стивенс–Рёдигер + Райс–Фогель (homeworkStevens.ts в бейслайне размера и не растёт). */
export { cognitive };
export const flashcards: string[] = [...flashcardsStevens, ...flashcardsReiss];

// Что нужно «Моему пути» от api-клиента, чтобы открыть запись.
import type { YsqHistoryEntry } from '../hooks/useYsqTest';

// Минимальные структурные типы записей — api-клиент им соответствует.
export interface JourneyContentApi {
  getSchemaDiaryEntry(
    id: number,
  ): Promise<{ trigger: string; healthyView?: string | null }>;
  getModeDiaryEntry(
    id: number,
  ): Promise<{ situation: string; actualNeed?: string | null }>;
  getGratitudeDiaryEntry(id: number): Promise<{ items: string[] }>;
  getBeliefCheck(
    id: number,
  ): Promise<{ belief: string; reframe?: string | null }>;
  getPhraseCheck(
    id: number,
  ): Promise<{ phrase: string; marks: string[]; rewrite?: string | null }>;
  getLetter(id: number): Promise<{ text: string }>;
  getFlashcard(
    id: number,
  ): Promise<{ reflection?: string | null; action?: string | null }>;
  getSafePlace(): Promise<{ description: string } | null>;
  getNote(date: string): Promise<{ text: string | null }>;
  getPractices(needId: string): Promise<Array<{ id: number; text: string }>>;
  getPlanEntry(id: number): Promise<{ practiceText: string }>;
  ratings(date?: string): Promise<Record<string, number>>;
  getSchemaNotes(): Promise<Array<{ schemaId: string }>>;
  getModeNotes(): Promise<Array<{ modeId: string }>>;
  getYsqHistoryEntry(id: number): Promise<YsqHistoryEntry>;
  getYsqResult(): Promise<{ answers: number[] } | null>;
}

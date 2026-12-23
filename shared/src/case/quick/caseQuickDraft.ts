/**
 * Черновик потока «Что случилось» (сайт). Свой ключ, не `diary_draft_case`: у старого
 * потока другая форма данных. Отказ хранилища не глотается молча (console.error):
 * в черновике лежит начатая человеком работа.
 */
import { parseJsonAs } from '../../utils/localJson';
import type { CaseQuickFields, CaseQuickStep } from './caseQuick';
import { isQuickDraft } from './caseQuickDraftGuard';

const DRAFT_KEY = 'diary_draft_case_quick';

export interface CaseQuickDraft extends CaseQuickFields {
  step: CaseQuickStep;
}

export function saveQuickDraft(data: CaseQuickDraft): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('case quick draft save failed', e);
  }
}

export function loadQuickDraft(): CaseQuickDraft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return parseJsonAs(raw, isQuickDraft, null);
  } catch (e) {
    console.error('case quick draft load failed', e);
    return null;
  }
}

export function clearQuickDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (e) {
    console.error('case quick draft clear failed', e);
  }
}

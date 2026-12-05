// @vitest-environment jsdom
// Редакция согласий: одно «г.» в дате; оглавление видит главы-функции (операторская и «Распространение»).
import { describe, it, expect } from 'vitest';
import { editionLabel } from './consentTexts';
import { consentNotPublicChapter, consentOperatorChapter } from './ConsentParts';
import { tocFromChapters } from './LegalTocModel';

describe('editionLabel', () => {
  it('«г.» ровно один раз', () => {
    expect(editionLabel('2026-11-30')).toBe('30 ноября 2026 г.');
    expect(editionLabel('2026-12-02').match(/г\./g)).toHaveLength(1);
  });
});

describe('главы согласий в оглавлении', () => {
  it('операторская и «Распространение» попадают в пункты', () => {
    const items = tocFromChapters([consentOperatorChapter(), consentNotPublicChapter('6')]);
    expect(items.map((i) => i.label)).toEqual(['1. Кому я даю согласие', '6. Распространение']);
  });
});

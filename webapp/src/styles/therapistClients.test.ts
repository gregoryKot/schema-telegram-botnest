// @vitest-environment node
// «Все клиенты» терапевта. QA 2026-11: длинное имя в карточке клиента рвалось
// посреди слова в 3–4 строки (overflow-wrap: anywhere). CSS в jsdom не
// исполняется, поэтому сверяем строки therapist-clients.css (приём safeTop.test.ts).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, 'therapist-clients.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string) =>
  css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.-]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

describe('therapist-clients.css: плитка клиента', () => {
  it('.tc-name — до двух строк по словам, многоточие на третьей, без overflow-wrap: anywhere; колонка сжимается', () => {
    const d = rule('.tc-name');
    expect(d).toContain('-webkit-line-clamp: 2');
    expect(d).toContain('overflow: hidden');
    expect(d).toContain('min-width: 0');
    expect(d).not.toContain('white-space: nowrap');
    expect(d).not.toContain('anywhere');
  });
  it('плитка — бумага Справочника кнопкой целиком, без шеврона', () => {
    const markup = readFileSync(join(__dirname, '../components/therapist/ClientCard.tsx'), 'utf8');
    expect(markup).toContain('gr-row pp-paper gr-row--paper tc-tile');
    expect(markup).not.toMatch(/ds-chev|pp-leaf/);
  });
  // Без импорта точка состояния на «Сегодня» была, только если до этого открывали «Клиентов».
  it.each(['sections/TherapistTodaySection.tsx', 'components/therapist/ClientListView.tsx'])('%s рисует плитку и подключает её стиль', (file) => {
    const markup = readFileSync(join(__dirname, '..', file), 'utf8');
    expect(markup).toMatch(/<ClientCard|<ClientGroup/);
    expect(markup).toMatch(/styles\/therapist-clients\.css';/);
  });
});

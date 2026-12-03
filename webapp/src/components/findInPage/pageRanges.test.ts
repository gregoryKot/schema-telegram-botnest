// @vitest-environment jsdom
// Совпадения на открытом листе: какие узлы смотрятся, фраза против слов, выбор нового листа, скрытые вкладки.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { expandFolds, newTarget, pageRanges, revealRange } from './pageRanges';

const mount = (html: string) => {
  const root = document.createElement('div');
  root.innerHTML = html;
  document.body.append(root);
  return root;
};
const texts = (ranges: Range[]) => ranges.map((r) => r.toString());

afterEach(() => { document.body.innerHTML = ''; });

describe('pageRanges', () => {
  it('фраза целиком где-то есть — берутся только её вхождения, в порядке текста', () => {
    const root = mount('<h2>Карающий Критик</h2><p>Критик ругает, <b>карающий критик</b> молчит</p>');
    expect(texts(pageRanges(root, 'карающий критик'))).toEqual(['Карающий Критик', 'карающий критик']);
  });

  it('фразы нет — слова запроса по стему', () => {
    const root = mount('<p>Уязвимый Ребёнок</p><p>ребёнку страшно</p>');
    expect(texts(pageRanges(root, 'ребёнка'))).toEqual(['Ребёнок', 'ребёнк']);
  });

  it('декор, поля и скрытое не считаются; вкладка hidden="until-found" — считается', () => {
    const root = mount(`
      <span aria-hidden="true">критик</span><textarea>критик</textarea>
      <div hidden>критик</div><div hidden="until-found"><p>Критик во вкладке</p></div>`);
    expect(texts(pageRanges(root, 'критик'))).toEqual(['Критик']);
  });
});

describe('newTarget', () => {
  it('лист, открытый после запроса; вложенный в него диалог не выбирается', () => {
    const old = mount('<div role="dialog">старый</div>').firstElementChild!;
    const fresh = mount('<div class="ss-sheet"><div role="dialog">внутри</div></div>').firstElementChild!;
    expect(newTarget(new Set([old]))).toBe(fresh);
    expect(newTarget(new Set([old, fresh, fresh.firstElementChild!]))).toBeNull();
  });
});

describe('expandFolds и revealRange', () => {
  it('свёрнутые «Подробнее» раскрываются кликом; раскрытых — нечего', () => {
    const root = mount('<button class="ds-fold-btn" aria-expanded="false"></button>');
    const click = vi.fn();
    root.querySelector('button')!.addEventListener('click', click);
    expect(expandFolds(root)).toBe(true);
    expect(click).toHaveBeenCalledOnce();
    root.querySelector('button')!.setAttribute('aria-expanded', 'true');
    expect(expandFolds(root)).toBe(false);
  });

  it('совпадение в скрытой вкладке шлёт ей beforematch', () => {
    const root = mount('<div hidden="until-found"><p>Критик</p></div>');
    const tab = root.firstElementChild!;
    const match = vi.fn();
    tab.addEventListener('beforematch', match);
    revealRange(pageRanges(root, 'критик')[0]);
    expect(match).toHaveBeenCalledOnce();
  });
});

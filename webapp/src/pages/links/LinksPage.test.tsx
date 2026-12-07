// @vitest-environment jsdom
// Страница ссылок: кнопка записи и строки таблицы рисуются по массиву (ссылка без адреса скрыта),
// строка с текстом раскрывается тапом, клик шлёт links_page_click со своей целью и источником из адреса.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { LinksPage } from './LinksPage';
import { BOOKING, LINKS } from './linksData';
import { isFold, itemLinks, readyLinks, type LinkItem } from './linksModel';
import { botUrl } from '../../utils/botConfig';
import { api } from '../../api';

vi.mock('../../api', () => ({ api: { trackPublicEvent: vi.fn(), } }));

// jsdom не умеет переходить по ссылке — сам переход здесь не проверяется.
const stopNavigation = (e: Event) => e.preventDefault();

beforeEach(() => {
  vi.mocked(api.trackPublicEvent).mockClear();
  document.addEventListener('click', stopNavigation);
});
afterEach(() => {
  document.removeEventListener('click', stopNavigation);
  window.history.replaceState({}, '', '/');
});

const table = () => screen.getByRole('navigation', { name: 'Ссылки' });
const rowButton = (title: string) => within(table()).getByRole('button', { name: new RegExp(title) });
const openAll = () => within(table()).getAllByRole('button').forEach((b) => fireEvent.click(b));

describe('readyLinks', () => {
  it('ссылка без адреса не рисуется; строка, которой некуда вести, скрыта', () => {
    const items: LinkItem[] = [
      { label: 'а', title: 'А', main: { id: 'about', href: '/' }, places: [{ id: 'project_max', title: 'MAX', href: null }] },
      { label: 'б', title: 'Б', main: { id: 'write', href: null } },
      { label: 'в', title: 'В', places: [{ id: 'channel_ha', title: 'Telegram', href: 'https://t.me/x' }, { id: 'ha_vk', title: 'ВКонтакте', href: null }] },
      { label: 'г', title: 'Г', places: [{ id: 'ha_threads', title: 'Threads', href: null }] },
    ];
    expect(readyLinks(items).map((l) => [l.title, itemLinks(l).map((x) => x.id), isFold(l)])).toEqual([
      ['А', ['about'], false],
      ['В', ['channel_ha'], true],
    ]);
  });
});

describe('LinksPage', () => {
  it('свёрнуто по умолчанию: в таблице видны только строки-ссылки, по порядку', () => {
    render(<LinksPage />);
    expect(within(table()).getAllByRole('link').map((a) => a.getAttribute('href')))
      .toEqual(readyLinks(LINKS).filter((l) => !isFold(l)).map((l) => l.main!.href));
    expect(within(table()).getAllByRole('button').map((b) => b.getAttribute('aria-expanded'))).toEqual(['false', 'false', 'false']);
  });

  it('раскрыто всё: ссылки из массива в том же порядке, в той же вкладке, ссылок внутри ссылок и кнопок нет', () => {
    const { container } = render(<LinksPage />);
    openAll();
    const shown = within(table()).getAllByRole('link').map((a) => [a.getAttribute('href'), a.getAttribute('target')]);
    expect(shown).toEqual(readyLinks(LINKS).flatMap(itemLinks).map((l) => [l.href, null]));
    expect(container.querySelector('a a, button a, a button')).toBeNull();
  });

  it('строки: подпись слева и название, «Здоровый Взрослый» не стоит рядом со вторым каналом', () => {
    render(<LinksPage />);
    const rows = [...table().querySelectorAll('.pq-row')].map((r) => [r.querySelector('.pq-label')!.textContent, r.querySelector('.pq-answer')!.textContent]);
    expect(rows).toEqual([
      ['Обо мне', 'Как я работаю'], ['Приложение', 'Всё по схеме'], ['Канал', 'О схема-терапии'],
      ['Читать', 'Статьи'], ['На каждый день', 'Здоровый Взрослый'], ['Связь', 'Написать лично'],
    ]);
  });

  it.each(LINKS.filter((l) => l.text).map((l) => [l.title, l] as const))('«%s»: тап открывает текст строки, повторный закрывает', (title, link) => {
    render(<LinksPage />);
    const btn = rowButton(title);
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!;
    expect(panel.hidden).toBe(true);
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    for (const t of [...link.text!, ...(link.quotes ?? [])]) expect(panel.textContent).toContain(t);
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
  });

  it.each([
    ['Всё по схеме', 'Открыть приложение', 'https://schemehappens.ru', 'project'],
    ['Всё по схеме', 'Бот «Всё по схеме» в Telegram', botUrl, 'project_tg'],
    ['Всё по схеме', 'Бот «Всё по схеме» в MAX', 'https://max.ru/se13646337_bot', 'project_max'],
    ['Здоровый Взрослый', 'Здоровый Взрослый в Telegram', 'https://t.me/MyHealthyAdult', 'channel_ha'],
    ['Здоровый Взрослый', 'Здоровый Взрослый в Threads', 'https://www.threads.com/@yourhealthyadult', 'ha_threads'],
    ['Здоровый Взрослый', 'Здоровый Взрослый во ВКонтакте', 'https://vk.ru/healthyadult', 'ha_vk'],
    ['Здоровый Взрослый', 'Здоровый Взрослый в MAX', 'https://max.ru/join/I-uqSia8bTFSfwNswMeNIDTKcbydSmUntfPcVMEz2Ts', 'ha_max'],
    ['О схема-терапии', 'Канал о схема-терапии в Telegram', 'https://t.me/SchemeHappens', 'channel_schema'],
    ['О схема-терапии', 'Канал о схема-терапии в MAX', 'https://max.ru/se13646337_biz', 'schema_max'],
    ['О схема-терапии', 'Канал о схема-терапии во ВКонтакте', 'https://vk.ru/kotlarewski_gr', 'schema_vk'],
    ['О схема-терапии', 'Канал о схема-терапии в Дзене', 'https://dzen.ru/kotlarewski', 'schema_dzen'],
  ])('раскрытая «%s» → ссылка «%s»: свой адрес и своя цель клика', (row, name, href, target) => {
    render(<LinksPage />);
    const btn = rowButton(row);
    fireEvent.click(btn);
    const link = within(btn.closest('.pq-row') as HTMLElement).getByRole('link', { name });
    expect(link.getAttribute('href')).toBe(href);
    fireEvent.click(link);
    expect(api.trackPublicEvent).toHaveBeenCalledWith('links_page_click', { target, from: 'direct' }, { keepalive: true });
  });

  it('кнопка записи ведёт к форме на визитке; без метки в адресе источник — direct', () => {
    render(<LinksPage />);
    const booking = screen.getByRole('link', { name: BOOKING.title });
    expect(booking.getAttribute('href')).toBe('/#booking');
    expect(screen.getByText('Первая встреча бесплатно · 15 минут')).toBeTruthy();
    fireEvent.click(booking);
    expect(api.trackPublicEvent).toHaveBeenCalledWith('links_page_click', { target: 'booking', from: 'direct' }, { keepalive: true });
  });

  it('клик по строке-ссылке шлёт событие с целью и источником из utm_source', () => {
    window.history.replaceState({}, '', '/privet?utm_source=instagram');
    render(<LinksPage />);
    fireEvent.click(screen.getByText('Статьи', { selector: '.pq-answer' }));
    expect(api.trackPublicEvent).toHaveBeenCalledWith('links_page_click', { target: 'articles', from: 'instagram' }, { keepalive: true });
  });

  it('оболочка визитки: домен в шапке ведёт на главную, фото с подписью — как на главной, футера нет', () => {
    render(<LinksPage />);
    expect(screen.getByRole('link', { name: 'kotlarewski.gr' }).getAttribute('href')).toBe('/');
    expect(document.querySelector('.pq-photo figcaption')!.textContent).toContain('Принимаю онлайн');
    expect(document.querySelector('.pq-hi-photo')!.getAttribute('src')).toBe('/gregory.jpg');
    expect(document.querySelector('.pq-top')).toBeTruthy();
    expect(document.querySelector('.pq-foot')).toBeNull();
  });
});

// @vitest-environment jsdom
// Карточки схемы и режима теряли написанное при выходе: «Сохранить» — на последнем вопросе, а ответы
// жили только в useState (путь клиента 2026-12-27). Проверяем через экраны: написал → вышел → нашёл.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SchemaEx, ModeEx } from '../FlashcardEx';

vi.mock('../../../api', () => ({
  api: {
    saveSchemaNote: vi.fn(), saveModeNote: vi.fn(), deleteSchemaNote: vi.fn(),
    getSchemaNotes: vi.fn(), getModeNotes: vi.fn(), trackEvent: vi.fn(),
  },
}));
import { api } from '../../../api';
const mocked = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

const SCHEMA = 'emotional_deprivation';
const openSchema = (id: string | undefined = SCHEMA) =>
  render(<MemoryRouter><SchemaEx onBack={vi.fn()} initialSchemaId={id} /></MemoryRouter>);
const field = async () => (await screen.findByRole('textbox')) as HTMLTextAreaElement;
const write = async (value: string) => fireEvent.change(await field(), { target: { value } });
const next = () => fireEvent.click(screen.getByRole('button', { name: /Дальше|Пропустить/ }));
const NOTICE = /правки, которых ещё нет в карточке/;
const drafts = () => Object.keys(localStorage).filter(k => k.startsWith('exercise_draft_card_'));

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  for (const fn of ['saveSchemaNote', 'saveModeNote', 'deleteSchemaNote']) mocked[fn].mockResolvedValue(undefined);
  mocked.getSchemaNotes.mockResolvedValue([]);
  mocked.getModeNotes.mockResolvedValue([]);
});
afterEach(cleanup);

describe('Черновик карточки схемы и режима', () => {
  it('схема: написал на двух вопросах, вышел, открыл снова — текст на месте и сказано, что он не сохранён', async () => {
    openSchema();
    await write('молчание в ответ');
    expect(screen.queryByText(NOTICE)).toBeNull();
    next();
    await write('пустота');
    cleanup();

    openSchema();
    expect((await field()).value).toBe('молчание в ответ');
    expect(screen.getByText(NOTICE)).toBeTruthy();
    next();
    expect((await field()).value).toBe('пустота');
  });

  it('режим: черновик тоже переживает выход', async () => {
    const open = () => render(<MemoryRouter><ModeEx onBack={vi.fn()} initialModeId="vulnerable_child" /></MemoryRouter>);
    localStorage.setItem('mode_portrait_seen_vulnerable_child', '1');
    open();
    await write('одиноко вечером');
    cleanup();
    open();
    expect((await field()).value).toBe('одиноко вечером');
  });

  it('у каждой схемы свой черновик: другая открывается пустой, первая возвращается с текстом', async () => {
    openSchema();
    await write('молчание в ответ');
    fireEvent.click(screen.getByRole('button', { name: /Сменить схему/ }));
    cleanup();
    openSchema('abandonment');
    expect((await field()).value).toBe('');
    cleanup();
    openSchema();
    expect((await field()).value).toBe('молчание в ответ');
  });

  it('поле, не тронутое в черновике, берётся с сервера, а не из прошлого захода', async () => {
    mocked.getSchemaNotes.mockResolvedValue([{ schemaId: SCHEMA, triggers: 'старое', feelings: 'старое' }]);
    openSchema();
    await write('моя правка');
    cleanup();
    mocked.getSchemaNotes.mockResolvedValue([{ schemaId: SCHEMA, triggers: 'старое', feelings: 'с телефона' }]);
    openSchema();
    expect((await field()).value).toBe('моя правка');
    next();
    expect((await field()).value).toBe('с телефона');
  });

  it('стёртое поле тоже переживает выход', async () => {
    mocked.getSchemaNotes.mockResolvedValue([{ schemaId: SCHEMA, triggers: 'старое' }]);
    openSchema();
    await write('');
    cleanup();
    openSchema();
    expect((await field()).value).toBe('');
    expect(screen.getByText(NOTICE)).toBeTruthy();
  });

  it('то же поле изменили на другом устройстве — остаются оба текста, повторный заход их не множит', async () => {
    mocked.getSchemaNotes.mockResolvedValue([{ schemaId: SCHEMA, triggers: 'старое' }]);
    openSchema();
    await write('моя правка');
    cleanup();
    mocked.getSchemaNotes.mockResolvedValue([{ schemaId: SCHEMA, triggers: 'с телефона' }]);
    for (let i = 0; i < 2; i++) {
      openSchema();
      expect((await field()).value).toBe('с телефона\n\nмоя правка');
      cleanup();
    }
  });

  it('после сохранения черновика нет; сбой сохранения его оставляет', async () => {
    openSchema();
    await write('молчание в ответ');
    for (let i = 0; i < 6; i++) next();
    mocked.saveSchemaNote.mockRejectedValueOnce(new Error('offline'));
    fireEvent.click(screen.getByRole('button', { name: /Сохранить карточку/ }));
    await screen.findByRole('alert');
    expect(drafts()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /Сохранить карточку/ }));
    await screen.findByText(/Карточка сохранена/);
    expect(drafts()).toEqual([]);
  });

  it('удаление карточки стирает и черновик', async () => {
    mocked.getSchemaNotes.mockResolvedValue([{ schemaId: SCHEMA, triggers: 'старое' }]);
    openSchema();
    await write('моя правка');
    expect(drafts()).toHaveLength(1);
    mocked.getSchemaNotes.mockResolvedValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'Удалить карточку' }));
    fireEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(mocked.deleteSchemaNote).toHaveBeenCalled());
    await waitFor(() => expect(drafts()).toEqual([]));
  });
});

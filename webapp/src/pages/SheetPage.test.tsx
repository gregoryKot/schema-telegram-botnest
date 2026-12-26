// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ makePdf: vi.fn() }));
vi.mock('../worksheets/pdf/makePdf', () => ({ makePdf: h.makePdf }));
vi.mock('./NotFoundPage', () => ({ NotFoundPage: () => <div>Нет такой страницы</div> }));

import { SheetPage } from './SheetPage';

const open = (path: string) => render(
  <MemoryRouter initialEntries={[path]}><Routes><Route path="/sheet/:id" element={<SheetPage />} /></Routes></MemoryRouter>,
);

beforeEach(() => {
  h.makePdf.mockReset().mockResolvedValue(new File(['x'], 'Карточка.pdf'));
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});

describe('страница бланка по ссылке', () => {
  it('собирает лист из адреса и отдаёт файл ссылкой', async () => {
    open('/sheet/schema?of=mistrust&form=vy');
    const link = await screen.findByRole('link', { name: 'Скачать PDF' });
    expect([link.getAttribute('href'), link.getAttribute('download')]).toEqual(['blob:x', 'Карточка.pdf']);
    expect(h.makePdf).toHaveBeenCalledWith({ id: 'schema', schemaId: 'mistrust' }, 'vy');
  });

  it('сбой: «Собрать ещё раз» собирает снова', async () => {
    h.makePdf.mockRejectedValueOnce(new Error('net'));
    open('/sheet/safe');
    fireEvent.click(await screen.findByRole('button', { name: 'Собрать ещё раз' }));
    expect(await screen.findByRole('link', { name: 'Скачать PDF' })).toBeTruthy();
  });

  it('неизвестный бланк — «нет страницы»', () => {
    open('/sheet/nope');
    expect(screen.getByText('Нет такой страницы')).toBeTruthy();
  });
});

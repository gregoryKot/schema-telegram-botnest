// @vitest-environment jsdom
// Постоянная карточка моста: без терапевта / подключён терапевт / сам терапевт / «Скрыть».
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TherapyBridgeCard } from './TherapyBridgeCard';
import { plain } from '../../test-support/plainText';

const track = vi.hoisted(() => vi.fn());
vi.mock('./trackTherapyNudge', () => ({ trackTherapyNudge: track }));
vi.mock('../../api', () => ({ api: { getTherapistRequest: vi.fn().mockResolvedValue(null) } }));

const renderCard = () => render(<MemoryRouter><TherapyBridgeCard place="practice" /></MemoryRouter>);

beforeEach(() => { localStorage.clear(); track.mockClear(); });
afterEach(cleanup);

describe('TherapyBridgeCard', () => {
  it('без своего терапевта: спокойный заголовок и кнопка, без подписи про автора; кнопка открывает лист', () => {
    renderCard();
    expect(screen.getByText('Терапия')).toBeTruthy();
    expect(screen.getByText(/Разобраться глубже — на встречах с терапевтом/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/[Аа]втор/);
    expect(screen.queryByRole('button', { name: 'Не сейчас' })).toBeNull();
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith('practice', 'shown');
    fireEvent.click(screen.getByRole('button', { name: 'Поговорить с кем-то' }));
    expect(track).toHaveBeenLastCalledWith('practice', 'open', undefined);
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('«Специалист»: событие и лист с рассказом о кабинете, ценой и заявкой', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Специалист' }));
    expect(track).toHaveBeenLastCalledWith('practice', 'specialist');
    const sheet = screen.getByRole('dialog');
    expect(sheet.textContent).toMatch(/Здесь могут рекомендовать тебя/);
    expect(sheet.textContent).toMatch(/Сейчас кабинет бесплатный/);
    expect(await screen.findByRole('button', { name: 'Я психолог — подать заявку' })).toBeTruthy();
  });

  it('терапевт подключён: ссылка на него и своя подпись', () => {
    localStorage.setItem('therapy_contact_url', 'tg://user?id=42');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    renderCard();
    expect(screen.getByText('Терапевт рядом — это как раз повод написать.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Специалист' })).toBeNull();
    const link = screen.getByRole('link', { name: 'Написать терапевту' });
    fireEvent.click(link);
    expect(track).toHaveBeenLastCalledWith('practice', 'write', undefined);
  });

  // U4-хвост (аудит 2026-11): у своего терапевта без Telegram карточка звала к автору приложения.
  it('свой терапевт без канала связи: о нём и ближайшей встрече, без «автора приложения»', () => {
    localStorage.setItem('therapy_contact_url', '');
    localStorage.setItem('therapy_contact_name', 'терапевту');
    const { container } = renderCard();
    expect(screen.getByText('Твой терапевт рядом: что всплыло, можно принести на ближайшую встречу.')).toBeTruthy();
    expect(container.textContent).not.toMatch(/Автор приложения/);
    fireEvent.click(screen.getByRole('button', { name: 'Ближайшая встреча' }));
    expect(track).toHaveBeenLastCalledWith('practice', 'open', undefined);
    expect(screen.getByRole('dialog').textContent).toMatch(/Терапевт рядом/);
  });

  it('«Скрыть»: карточки нет ни сейчас, ни при следующем показе; событие dismiss', () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Скрыть' }));
    expect(track).toHaveBeenLastCalledWith('practice', 'dismiss');
    expect(screen.queryByText('Терапия')).toBeNull();
    cleanup();
    track.mockClear();
    const { container } = renderCard();
    expect(container.textContent).toBe('');
    expect(track).not.toHaveBeenCalled();
  });

  // Ревью g4 r7: на 390 строка заголовка начиналась с тире («глубже / — на встречах»), на 360 и 768 висело «с».
  it('заголовок склеен (glue в TherapyCardFrame): тире не начинает строку, «с терапевтом» вместе; слова те же', () => {
    renderCard();
    const title = screen.getByRole('heading', { level: 2 }).textContent ?? '';
    expect(title).toContain('глубже —');
    expect(title).toContain('с терапевтом');
    expect(plain(title)).toBe('Самопомощь помогает держаться. Разобраться глубже — на встречах с терапевтом.');
  });

  it('пользователь сам терапевт: пусто, событий нет', () => {
    localStorage.setItem('therapy_contact_url', 'tg://user?id=1');
    localStorage.setItem('therapy_contact_name', 'вам');
    localStorage.setItem('therapy_is_therapist', '1');
    const { container } = renderCard();
    expect(container.textContent).toBe('');
    expect(track).not.toHaveBeenCalled();
  });
});

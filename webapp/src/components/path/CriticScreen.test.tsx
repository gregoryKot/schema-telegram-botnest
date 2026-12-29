// @vitest-environment jsdom
// Экран про Карающего Критика: без «Ответить», человек — главной кнопкой, всё пишет событие.
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { CriticContent } from './CriticScreen';

vi.mock('../../api', () => ({
  api: { trackEvent: vi.fn().mockResolvedValue(undefined), createSelfAnswer: vi.fn() },
  reportClientError: vi.fn(),
}));
vi.mock('./NeedPersonLink', () => ({
  NeedPersonLink: ({ main, onShow }: { main?: boolean; onShow?: () => void }) =>
    <button type="button" data-main={String(main)} onClick={onShow}>Мне нужен человек</button>,
}));
vi.mock('../practice/QuickPracticeSheet', () => ({ QuickPracticeSheet: ({ id }: { id: string }) => <div>практика {id}</div> }));
vi.mock('../../sections/practice/CrisisContactsSheet', () => ({ CrisisContactsSheet: () => <div>телефоны доверия</div> }));
import { api } from '../../api';

const track = vi.mocked(api.trackEvent);
const sent = () => track.mock.calls.map((c) => (c[1] as { to: string }).to);
const tap = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe('CriticContent', () => {
  it('«Сказать это себе» сохраняет готовую фразу ответом себе — шаг пути закрывается и с Критиком', async () => {
    vi.mocked(api.createSelfAnswer).mockResolvedValue(undefined as never);
    const onSaid = vi.fn();
    render(<CriticContent from="map" onBack={vi.fn()} onSaid={onSaid} />);
    tap('Сказать это себе');
    expect(await screen.findByText('Фраза сохранена на «Моей карте».')).toBeTruthy();
    expect(api.createSelfAnswer).toHaveBeenCalledWith({ text: 'Сейчас тяжело. Ошибка не делает меня плохим человеком.', modeId: 'punitive_critic' });
    expect(onSaid).toHaveBeenCalled();
    // Своё событие: «Ответить себе» (reply_*) здесь не открывали.
    expect(sent()).toEqual(['critic', 'critic_say']);
  });

  it('не сохранилось — кнопка остаётся, «сохранено» не пишется', async () => {
    vi.mocked(api.createSelfAnswer).mockRejectedValue(new Error('offline'));
    render(<CriticContent from="map" onBack={vi.fn()} />);
    tap('Сказать это себе');
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Сказать это себе' })).toBeTruthy();
    expect(screen.queryByText('Фраза сохранена на «Моей карте».')).toBeNull();
  });

  it('фраза говорится себе, «Ответить» нет, «Мне нужен человек» — главная', () => {
    render(<CriticContent from="map" onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Вышел Карающий Критик' })).toBeTruthy();
    expect(screen.getByText(/Ошибка не делает меня плохим/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Ответить/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Мне нужен человек' }).getAttribute('data-main')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Моя карта' })).toBeNull();
    expect(sent()).toEqual(['critic']);
    expect(screen.queryByText('Запись сохранена.')).toBeNull();
  });

  it('детская часть: своя фраза себе и свои события, спорить и разбирать не зовёт', async () => {
    vi.mocked(api.createSelfAnswer).mockResolvedValue(undefined as never);
    render(<CriticContent modeId="angry_child" from="map" onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Вышел Сердитый Ребёнок' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Мне нужен человек' }).getAttribute('data-main')).toBe('true');
    expect(screen.queryByRole('button', { name: /Разобрать|Ответить/ })).toBeNull();
    tap('Сказать это себе');
    expect(await screen.findByText('Фраза сохранена на «Моей карте».')).toBeTruthy();
    expect(api.createSelfAnswer).toHaveBeenCalledWith({ text: 'Злиться можно. Сначала выдох, потом слова.', modeId: 'angry_child' });
    expect(sent()).toEqual(['child', 'child_say']);
  });

  it('дыхание и «Мне очень плохо» открывают существующие экраны; события различаются', () => {
    render(<CriticContent from="diary" onBack={vi.fn()} />);
    expect(screen.getByText('Запись сохранена.')).toBeTruthy();
    tap('Мне нужен человек');
    tap('Подышать одну минуту');
    expect(screen.getByText('практика breathing')).toBeTruthy();
    tap('Мне очень плохо');
    expect(screen.getByText('телефоны доверия')).toBeTruthy();
    expect(sent()).toEqual(['critic_diary', 'critic_person', 'critic_breathe', 'critic_help']);
  });
});

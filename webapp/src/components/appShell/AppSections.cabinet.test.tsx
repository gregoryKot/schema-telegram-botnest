// @vitest-environment jsdom
// Кабинет терапевта в оболочке (b29):
//  • «Сегодня» и «Справочник» лежат в обёртке .page — своя прокрутка: на ≥768 .canvas режет
//    переполнение (overflow: hidden), и без неё низ экрана был недостижим (на 1280×900 «Сегодня»
//    прятал 123px — третью строку «Требуют внимания», «Справочник» — 581px).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, useNavigate, useLocation } from 'react-router-dom';
import { useRef } from 'react';
import { AppSections } from './AppSections';
import { setScreenShare } from './screenShareMode';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));
afterEach(() => { localStorage.clear(); });

vi.mock('../TherapistClientSheet', () => ({
  TherapistClientSheet: () => <h1>Клиенты</h1>,
}));
vi.mock('../../sections/TherapistTodaySection', () => ({ TherapistTodaySection: () => <h1>Сегодня</h1> }));
vi.mock('../../sections/TherapistGuideSection', () => ({ TherapistGuideSection: () => <h1>Справочник</h1> }));

function Host({ ov, client = null }: { ov: object; client?: string | null }) {
  const nav = useNavigate();
  const loc = useLocation();
  const back = useRef(() => {});
  return (
    <AppSections
      inert={false} account={null} therapistMode pathname={loc.pathname} section="today" needs={[]} ratings={{}} displayName={null}
      navigate={nav} openClientRef={client} clients={[]} switchTherapistMode={() => {}} therapistBackHandlerRef={back}
      setTherapistClients={() => {}} setSection={() => {}} ov={ov as never} todayRefreshKey={0} userRole="THERAPIST"
      profileRefreshKey={0} childhoodRatings={{}} helpTasksKey={0} setHelpTasksKey={() => {}}
    />
  );
}
const mount = (path: string, ov: object = {}, client: string | null = null) =>
  render(<MemoryRouter initialEntries={[path]}><Host ov={ov} client={client} /></MemoryRouter>);

describe('AppSections: кабинет терапевта', () => {
  it.each([['/cabinet/today', 'Сегодня'], ['/cabinet/guide', 'Справочник']])('%s — в прокручиваемой обёртке .page', async (path, title) => {
    mount(path);
    const h = await screen.findByRole('heading', { name: title });
    expect(h.parentElement?.classList.contains('page')).toBe(true);
  });
});

describe('AppSections: «Показ экрана»', () => {
  it.each(['/cabinet/today', '/cabinet'])('%s — заглушка вместо экрана', async (path) => {
    setScreenShare(true);
    mount(path);
    expect(await screen.findByText('Скрыто: показ экрана')).toBeTruthy();
    expect(screen.queryByRole('heading')).toBeNull();
  });
  it.each([['/cabinet/guide', null, 'Справочник'], ['/cabinet/anna', 'anna', 'Клиенты']])('%s — виден', async (path, client, title) => {
    setScreenShare(true);
    mount(path, {}, client);
    expect(await screen.findByRole('heading', { name: title })).toBeTruthy();
    expect(screen.queryByText('Скрыто: показ экрана')).toBeNull();
  });
});

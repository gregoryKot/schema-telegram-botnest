// @vitest-environment jsdom
// Сборка пропсов листа предложений: сам лист проверен в PathDraftSheet.test.tsx.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { PathDraftEntry } from './PathDraftEntry';

const sheet = vi.hoisted(() => vi.fn());
vi.mock('./PathDraftSheet', () => ({
  PathDraftSheet: (props: { onClose: () => void }) => {
    sheet(props);
    return <button onClick={props.onClose}>закрыть лист</button>;
  },
}));

const draft = {
  clientId: 7, modeIds: ['vulnerable_child'], schemaIds: ['failure'],
  onOpen: vi.fn(), onOpenConcept: vi.fn(), onAdded: vi.fn(),
};
const items: never[] = [];
const open = (templateId: string | null) => {
  const path = { id: 1, templateId, phases: [] } as unknown as TherapyPath;
  render(<PathDraftEntry draft={draft} path={path} items={items} />);
  fireEvent.click(screen.getByRole('button', { name: /Предложить по концептуализации/ }));
  return path;
};

beforeEach(() => { cleanup(); sheet.mockClear(); });

describe('PathDraftEntry', () => {
  it('лист получает поля черновика, путь, пункты плана и шаблон этого пути', () => {
    const path = open('general');
    expect(sheet.mock.lastCall![0]).toMatchObject({ ...draft, path, items, template: { id: 'general' } });
  });

  it('путь собран с нуля → шаблона нет; закрытие убирает лист', async () => {
    open(null);
    expect(sheet.mock.lastCall![0].template).toBeNull();
    await act(async () => { fireEvent.click(screen.getByText('закрыть лист')); });
    expect(screen.queryByText('закрыть лист')).toBeNull();
  });
});

// @vitest-environment jsdom
// Тест из задания: «Читать карточку схемы» открывает карточку и не закрывает задание.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { YsqTaskSheet } from './YsqTaskSheet';
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import { SCHEMAS } from '../../../../shared/src/hooks/ysqSchemas';

const first = SCHEMA_DOMAINS[0].schemas[0];
vi.mock('../../components/YSQTestSheet', () => ({
  YSQTestSheet: (p: { onClose: (toSchema?: boolean) => void; onViewSchemas: (name: string) => void }) => (
    <>
      <button onClick={() => { p.onClose(true); p.onViewSchemas(first.name); }}>Читать карточку схемы</button>
      <button onClick={() => p.onClose(false)}>Закрыть тест</button>
    </>
  ),
}));
vi.mock('../../components/SchemaDetailSheet', () => ({
  SchemaDetailSheet: (p: { schemaId: string }) => <div>карточка {p.schemaId}</div>,
}));
afterEach(() => cleanup());

describe('YsqTaskSheet', () => {
  it('карточка открывается, задание остаётся открытым', () => {
    const onClose = vi.fn();
    render(<YsqTaskSheet onClose={onClose} />);
    fireEvent.click(screen.getByText('Читать карточку схемы'));
    expect(screen.getByText(`карточка ${first.id}`)).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('обычное закрытие теста закрывает задание', () => {
    const onClose = vi.fn();
    render(<YsqTaskSheet onClose={onClose} />);
    fireEvent.click(screen.getByText('Закрыть тест'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('у каждой схемы теста есть карточка с тем же названием', () => {
    const cards = new Set(SCHEMA_DOMAINS.flatMap((d) => d.schemas).map((s) => s.name));
    expect(SCHEMAS.map((s) => s.name).filter((n) => !cards.has(n))).toEqual([]);
  });
});

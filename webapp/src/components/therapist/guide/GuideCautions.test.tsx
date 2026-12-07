// @vitest-environment jsdom
// «Когда не делать» (GuideCautions.tsx): несколько условий — список, одно — абзац.
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GuideCautions } from './GuideCautions';

describe('GuideCautions', () => {
  it('несколько условий — пункт списка на каждое', () => {
    render(<GuideCautions title="Когда не делать" text="При психозе — осторожно [Келлогг, гл. 6]. Суицидальный риск — сначала безопасность. Диссоциация — пауза." />);
    const items = screen.getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['При психозе — осторожно.', 'Суицидальный риск — сначала безопасность.', 'Диссоциация — пауза.']);
  });

  it('одно условие — абзац без списка', () => {
    render(<GuideCautions title="Когда не делать" text="При психозе — сначала безопасность." />);
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByText('При психозе — сначала безопасность.').tagName).toBe('P');
  });
});

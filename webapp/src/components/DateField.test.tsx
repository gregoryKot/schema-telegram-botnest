// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DateField } from './DateField';
import { forEachTimeZone } from '../../../shared/src/utils/timeZone.test-helpers';

describe('DateField', () => {
  it('подпись — дата словами, выбор в календаре уходит в onChange значением YYYY-MM-DD', () => {
    const onChange = vi.fn();
    const { container } = render(<DateField label="Дата заметки" value="2020-11-26" onChange={onChange} />);
    expect(container.textContent).toBe('26 ноября 2020');
    fireEvent.change(screen.getByLabelText('Дата заметки'), { target: { value: '2020-11-20' } });
    expect(onChange).toHaveBeenCalledWith('2020-11-20');
  });

  it('момент полночью UTC с сервера — тот же день в поле и подписи в любой зоне; выбор уходит днём', () => {
    forEachTimeZone(() => {
      const onChange = vi.fn();
      const { container, unmount } = render(<DateField label="Начало" value="2020-09-03T00:00:00.000Z" onChange={onChange} />);
      expect((screen.getByLabelText('Начало') as HTMLInputElement).value).toBe('2020-09-03');
      expect(container.textContent).toBe('3 сентября 2020');
      fireEvent.change(screen.getByLabelText('Начало'), { target: { value: '2020-09-04' } });
      expect(onChange).toHaveBeenCalledWith('2020-09-04');
      unmount();
    });
  });
});

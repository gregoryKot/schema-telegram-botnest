// @vitest-environment jsdom
// Ошибки листа «Настройки» озвучиваются и привязаны к полю (WCAG 3.3.1, 4.1.3).
import { describe, expect, it, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { readdirSync, readFileSync } from 'node:fs';
import { TherapistCodeForm } from './TherapistCodeForm';
import type { TherapyCodeJoin } from '../../../../shared/src/therapy/useTherapyCodeJoin';

afterEach(cleanup);

const join = (error: string) => ({ code: 'AB', setCode: () => {}, submit: async () => {}, busy: false, canSubmit: true, error }) as unknown as TherapyCodeJoin;

describe('ошибки настроек', () => {
  it('ошибка кода объявляется и описывает поле', () => {
    render(<TherapistCodeForm join={join('Код не найден')} />);
    const alert = screen.getByRole('alert');
    const field = screen.getByRole('textbox');
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe(alert.id);
  });

  it('без ошибки поле не помечено', () => {
    render(<TherapistCodeForm join={join('')} />);
    expect(screen.getByRole('textbox').hasAttribute('aria-invalid')).toBe(false);
  });

  it('каждый блок st-err объявляется', () => {
    const bad = readdirSync(__dirname).filter((f) => /(?<!\.test)\.tsx$/.test(f))
      .flatMap((f) => readFileSync(`${__dirname}/${f}`, 'utf8').split('\n')
        .filter((l) => /<div[^>]*className="st-err"/.test(l) && !l.includes('role="alert"')).map((l) => `${f}: ${l.trim()}`));
    expect(bad).toEqual([]);
  });
});

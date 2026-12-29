import type { ReactNode } from 'react';

/** Статус в админке: чип-пилюля; тон — готово, требует внимания или нейтрально. */
export function StatusChip({ tone, children }: { tone?: 'ok' | 'warn'; children: ReactNode }) {
  return <span className={tone ? `adm-chip adm-chip--${tone}` : 'adm-chip'}>{children}</span>;
}

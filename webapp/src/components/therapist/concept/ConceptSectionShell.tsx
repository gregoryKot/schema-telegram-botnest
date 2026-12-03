import type { ReactNode } from 'react';

// Раздел текста вида «Поля»: заголовок над полем, без номера, знака и подсказки.
export function ConceptSectionShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="tcp-sec">
      <h3 className="ds-h3">{title}</h3>
      <div className="tcp-sec-body">{children}</div>
    </section>
  );
}

export interface FieldProps { value: string; onChange: (v: string) => void; placeholder: string }

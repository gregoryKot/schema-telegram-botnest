// Ещё один план при непустой истории: плитки потребностей открываются по кнопке,
// чтобы не занимать экран, где главное — уже намеченные шаги.
import { useState } from 'react';
import { PlanNeedPicker } from './PlanNeedPicker';

export function NewPlan({ onPlanned }: { onPlanned: () => void }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return <button type="button" className="ds-btn ds-btn--secondary sk-self-start" onClick={() => setOpen(true)}>Новый план</button>;
  }
  return (
    <div className="sk-group">
      <h2 className="sk-group-title">Для какой потребности шаг на завтра?</h2>
      <PlanNeedPicker onPlanned={() => { setOpen(false); onPlanned(); }} />
    </div>
  );
}

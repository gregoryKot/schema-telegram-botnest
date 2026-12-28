// Образцы с состоянием: вкладки и галочка.
import { useState } from 'react';
import { LineTabs } from '../../../components/LineTabs';

export function Tabs({ look }: { look: 'scroll' | 'quiet' }) {
  const [value, setValue] = useState<'a' | 'b'>('a');
  return (
    <LineTabs look={look} value={value} onPick={setValue} label="Образец вкладок"
      tabs={[{ id: 'a', label: 'Дневник' }, { id: 'b', label: 'Тесты', count: 2 }]} />
  );
}

export function Switch() {
  const [on, setOn] = useState(true);
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Образец галочки" className="ds-switch" onClick={() => setOn(!on)}>
      <span className="ds-switch-knob" />
    </button>
  );
}

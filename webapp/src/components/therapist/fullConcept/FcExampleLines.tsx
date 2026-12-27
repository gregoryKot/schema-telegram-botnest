// Строки вымышленного примера: только читать, ни кнопок «взять», ни записи.
import type { FcExample } from './help/fcHelpTypes';

export function FcExampleLines({ example }: { example: FcExample }) {
  return (
    <>
      <dl className="fc-example-lines">
        {example.lines.map(([label, text]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {example.link && <p className="fc-example-link">→ {example.link}</p>}
    </>
  );
}

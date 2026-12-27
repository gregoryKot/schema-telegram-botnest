// Строки вымышленного примера: только читать, ни кнопок «взять», ни записи.
import type { FcExample } from './help/fcHelpTypes';

/** brief — под вопросом: без строки о связях, она нужна в примере целиком. */
export function FcExampleLines({ example, brief }: { example: FcExample; brief?: boolean }) {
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
      {example.link && !brief && <p className="fc-example-link">→ {example.link}</p>}
    </>
  );
}

// Знаки листов «Клиент молчит» и «Клиент просит совета»: два круга — терапевт (мох) и клиент (глина).
import { PAPER, type ArtProps } from './paper';
import { PaperSvg as Svg } from './PaperSvg';

const ROUND = {
  fill: 'none',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Круг терапевта и пустой пунктирный круг, внутри которого маленький круг клиента: реплики нет, но за тишиной кто-то есть. */
export function QuietReply({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="34" cy="34" r="17" fill={PAPER.moss} />
      <circle cx="82" cy="32" r="22" {...ROUND} stroke={PAPER.slate} strokeWidth="3" strokeDasharray="1 8" />
      <circle cx="82" cy="38" r="8" fill={PAPER.clay} />
    </Svg>
  );
}

/** Вопрос уходит дугой от клиента к терапевту, решение возвращается стрелкой обратно. */
export function ReturnedChoice({ size }: ArtProps) {
  return (
    <Svg size={size} viewBox="0 0 120 64">
      <circle cx="26" cy="34" r="12" fill={PAPER.clay} />
      <circle cx="94" cy="34" r="16" fill={PAPER.moss} />
      <path d="M34 16 C46 5 66 5 78 14" {...ROUND} stroke={PAPER.sage} strokeWidth="4" />
      <path d="M78 54 C66 62 48 62 38 52" {...ROUND} stroke={PAPER.moss} strokeWidth="4" />
      <path d="M38 61 V52 H47" {...ROUND} stroke={PAPER.moss} strokeWidth="4" />
    </Svg>
  );
}

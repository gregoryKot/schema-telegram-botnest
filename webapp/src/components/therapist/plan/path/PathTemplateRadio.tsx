import type { CreateOption } from './pathCreateOptions';

interface Props { option: CreateOption; picked: string; onPick: (id: string) => void }

/** Строка радио-списка листа «Собрать путь»: название и подписи. */
export function PathTemplateRadio({ option: o, picked, onPick }: Props) {
  return (
    <label className={`ph-tpl${picked === o.id ? ' is-picked' : ''}`}>
      <input type="radio" name="path-template" checked={picked === o.id} onChange={() => onPick(o.id)} />
      <span className="ph-tpl-text">
        <span className="ph-tpl-name">{o.name}</span>
        {o.sub.map((s) => <span key={s} className="ph-tpl-sub">{s}</span>)}
      </span>
    </label>
  );
}

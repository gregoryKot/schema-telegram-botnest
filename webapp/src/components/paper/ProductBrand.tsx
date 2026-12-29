// Знак продукта ссылкой на главную: оболочка входа (AuthShell) и /install (InstallFrame). `plate` даёт знаку
// бумагу на фоне страницы. `link={false}` — в окне согласий: уход со знака обошёл бы отметки. Зона 44px.
import { BrandMark } from '../art/BrandMark';

export function ProductBrand({ plate = false, className, link = true }: { plate?: boolean; className?: string; link?: boolean }) {
  const cls = className ? `pb-brand ${className}` : 'pb-brand';
  const inner = (
    <>
      <span className={plate ? 'pb-mark pb-mark--plate' : 'pb-mark'}><BrandMark size={plate ? 30 : 36} /></span>
      <span className="pb-name">Всё по схеме</span>
    </>
  );
  return link ? <a href="/" className={cls} aria-label="На главную" title="На главную">{inner}</a> : <div className={cls}>{inner}</div>;
}

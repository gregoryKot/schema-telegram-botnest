import { BrandMark } from '../art/BrandMark';
import '../../styles/entry-flows.css';

/** Знак продукта без белой плитки: в шапке окна (WindowHead) и на плитках «Держи под рукой». */
export function EntryBrand() {
  return <span className="ef-brand"><BrandMark size={64} bare /></span>;
}

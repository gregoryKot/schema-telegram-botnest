// Вкладка «Стиль» админки: живая страница Книги стиля.
import { useState } from 'react';
import { LineTabs } from '../../../components/LineTabs';
import { TypeBlock } from './TypeBlock';
import { ColorBlock } from './ColorBlock';
import { SizeBlock } from './SizeBlock';
import { ElementsBlock } from './ElementsBlock';
import '../../../styles/admin-style-book.css';

type Part = 'type' | 'color' | 'size' | 'elements';
const PARTS: { id: Part; label: string }[] = [
  { id: 'type', label: 'Шрифты' }, { id: 'color', label: 'Цвета' },
  { id: 'size', label: 'Размеры' }, { id: 'elements', label: 'Элементы' },
];
const BLOCKS = { type: TypeBlock, color: ColorBlock, size: SizeBlock, elements: ElementsBlock };

export function StyleBookSection() {
  const [part, setPart] = useState<Part>('type');
  const Block = BLOCKS[part];
  return (
    <div className="stb">
      <LineTabs tabs={PARTS} value={part} onPick={setPart} label="Разделы Книги стиля" look="scroll" />
      <Block />
    </div>
  );
}

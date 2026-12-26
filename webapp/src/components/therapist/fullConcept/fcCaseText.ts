// «Весь случай» простым текстом — вставить в письмо или заметку для супервизии.
import { FC_SCALES } from './fcCase';
import type { FcCaseModel, FcItem } from './fcCaseBase';

const item = ({ head, tags, lines }: FcItem) => [
  [head, tags?.join(', ')].filter(Boolean).join(': '),
  ...(lines ?? []).map((l) => `- ${l.label ? `${l.label}: ` : ''}${l.text}`),
].filter(Boolean).join('\n');

export function fcCaseText(model: FcCaseModel, title: string, date: string): string {
  const brief = [
    ...(model.schemas.length ? [`Главные схемы: ${model.schemas.map((s) => s.name).join(', ')}`] : []),
    ...(model.copings.length ? [`Копинги: ${model.copings.map((c) => c.name).join(', ')}`] : []),
  ].join('\n');
  return [
    `${title}\n${date}\n${FC_SCALES}`,
    brief,
    ...model.parts.map((p) => `${p.title.toUpperCase()}\n${p.items.map(item).join('\n\n')}`),
  ].filter(Boolean).join('\n\n');
}

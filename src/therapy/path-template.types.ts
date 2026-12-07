// Личные шаблоны пути терапевта: потолки. Двойник — shared/src/therapy/path/ownTemplate.ts
// (сверка — path-template.types.sync.spec.ts).
export const OWN_TEMPLATES_MAX = 30;
export const OWN_TEMPLATE_NAME_MAX = 120;
export const OWN_TEMPLATE_ITEMS_MAX = 60;

/** Тело шаблона (двойник OwnTemplateBody в shared): без данных клиента. */
export interface OwnTemplateBody {
  v: 1;
  phases: {
    name: string;
    weeks: number | null;
    items: {
      rubric: string;
      text: string;
      sourceAddress: string | null;
    }[];
  }[];
}

export interface OwnTemplateView {
  id: number;
  name: string;
  body: OwnTemplateBody;
  createdAt: string;
  updatedAt: string;
}

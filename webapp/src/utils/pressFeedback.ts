// Safari на iOS зажигает :active, только если у документа есть слушатель touchstart (styles/press.css).
const noop = () => {};

export function enablePressFeedback(doc: Document = document): void {
  doc.addEventListener('touchstart', noop, { passive: true });
}

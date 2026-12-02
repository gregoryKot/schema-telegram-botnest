// Тело статьи: единственное место с dangerouslySetInnerHTML для статей (allowlist xss.invariants.test.ts), HTML всегда через DOMPurify.
import DOMPurify from 'dompurify';
import type { Article } from '../api';
import { withDiagram } from './articleData';

const sanitize = (html: string) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      'h2', 'h3', 'p', 'strong', 'b', 'em', 'i', 'ul', 'ol', 'li', 'hr', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'a', 'br',
      // inline diagrams (SVG). No <marker>/<script> — arrowheads are polygons.
      'figure', 'figcaption', 'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'defs',
    ],
    ALLOWED_ATTR: [
      'href', 'target', 'rel', 'class', 'viewBox', 'role', 'aria-label',
      'd', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap',
      'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'points',
      'transform', 'text-anchor', 'width', 'height', 'opacity', 'font-size',
    ],
  });;

export function ArticleBody({ article, className }: { article: Article; className: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: sanitize(withDiagram(article)) }} />;
}

import type { BoardElement, BoardPage } from '../types/board';
import { richTextToPlainText } from '../canvas/richText';

function extractElementText(el: BoardElement): string {
  if (el.type === 'text') {
    return richTextToPlainText(el.textHtml).trim();
  }
  if (el.type === 'sticky') {
    const body = richTextToPlainText(el.textHtml).trim();
    return body ? `Note: ${body}` : '';
  }
  if (el.type === 'shape' && el.textHtml) {
    const body = richTextToPlainText(el.textHtml).trim();
    return body ? `Box: ${body}` : '';
  }
  if (el.type === 'equation') {
    return `Formula: $${el.latex}$`;
  }
  if (el.type === 'image' && el.alt && el.alt !== 'Picture') {
    return `Image/Page: ${el.alt}`;
  }
  return '';
}

/**
 * Extracts readable text context from either selected items or the active slide
 * so the AI Helper understands the teacher's current lesson content.
 */
export function extractBoardContext(page: BoardPage, selectedIds: string[] = []): {
  text: string;
  sourceLabel: string;
} {
  const selected =
    selectedIds.length > 0 ? page.elements.filter((el) => selectedIds.includes(el.id)) : [];
  const target = selected.length > 0 ? selected : page.elements;

  const lines = target.map(extractElementText).filter(Boolean);
  if (selected.length === 0 && page.notes?.trim()) {
    lines.push(`Teacher Notes: ${page.notes.trim()}`);
  }

  return {
    text: lines.join('\n').trim(),
    sourceLabel:
      selected.length > 0
        ? `Using ${selected.length} selected item${selected.length === 1 ? '' : 's'}`
        : `Using slide "${page.title}"`,
  };
}

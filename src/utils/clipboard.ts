/**
 * Utilities for copying chapter HTML as formatted rich text (RTF + HTML + plain text)
 * so pasting into Word, Google Docs, LibreOffice, Scrivener, or plain editors preserves
 * headings, paragraph breaks, bold, italics, and underline without web-only artifacts.
 */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeRtfText(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code === 0x5c) {
      out += '\\\\';
    } else if (code === 0x7b) {
      out += '\\{';
    } else if (code === 0x7d) {
      out += '\\}';
    } else if (code === 0x0a) {
      out += '\\line ';
    } else if (code === 0x0d) {
      continue;
    } else if (code === 0x09) {
      out += '\\tab ';
    } else if (code >= 0x20 && code <= 0x7e) {
      out += text[i];
    } else {
      // RTF signed 16-bit unicode escape (\uN?)
      const signed = code > 32767 ? code - 65536 : code;
      out += `\\u${signed}?`;
    }
  }
  return out;
}

function nodeToCleanHtml(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeHtml(node.textContent || '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const childrenHtml = Array.from(el.childNodes).map(nodeToCleanHtml).join('');

  switch (tag) {
    case 'p':
    case 'div':
      return childrenHtml.trim() ? `<p>${childrenHtml}</p>` : '';
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
      return childrenHtml.trim() ? `<${tag}>${childrenHtml}</${tag}>` : '';
    case 'strong':
    case 'b':
      return `<strong>${childrenHtml}</strong>`;
    case 'em':
    case 'i':
      return `<em>${childrenHtml}</em>`;
    case 'u':
      return `<u>${childrenHtml}</u>`;
    case 'br':
      return '<br />';
    case 'hr':
      return '<hr />';
    default:
      // Unwrap spans (e.g. data-glossary-term) and unknown wrappers into clean inline content
      return childrenHtml;
  }
}

function nodeToRtf(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return escapeRtfText(node.textContent || '');
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const inner = Array.from(el.childNodes).map(nodeToRtf).join('');

  switch (tag) {
    case 'p':
    case 'div':
      return inner.trim() ? `\\pard\\sa160\\sl276\\slmult1 ${inner}\\par\n` : '';
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
      return inner.trim() ? `\\pard\\sa200\\b\\fs28 ${inner}\\b0\\fs24\\par\n` : '';
    case 'strong':
    case 'b':
      return `{\\b ${inner}}`;
    case 'em':
    case 'i':
      return `{\\i ${inner}}`;
    case 'u':
      return `{\\ul ${inner}}`;
    case 'br':
      return '\\line ';
    default:
      return inner;
  }
}

function parseBodyElement(html: string): HTMLElement {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html || '', 'text/html');
  return doc.body;
}

export function htmlToCleanRichHtml(title: string, html: string): string {
  const body = parseBodyElement(html);
  const bodyHtml = Array.from(body.childNodes).map(nodeToCleanHtml).join('');
  const heading = title ? `<h1>${escapeHtml(title)}</h1>` : '';
  return `${heading}${bodyHtml}`;
}

export function htmlToRtf(title: string, html: string): string {
  const body = parseBodyElement(html);
  const bodyRtf = Array.from(body.childNodes).map(nodeToRtf).join('');
  const headingRtf = title
    ? `\\pard\\sa240\\b\\fs32 ${escapeRtfText(title)}\\b0\\fs24\\par\n`
    : '';
  return `{\\rtf1\\ansi\\deff0{\\fonttbl{\\f0 Georgia;}}\\fs24\n${headingRtf}${bodyRtf}}`;
}

export function htmlToPlainText(title: string, html: string): string {
  const body = parseBodyElement(html);
  const blocks = body.querySelectorAll('p, h1, h2, h3, h4, div');
  const paragraphs: string[] = [];
  if (title) {
    paragraphs.push(title);
  }
  if (blocks.length > 0) {
    blocks.forEach((el) => {
      const text = (el.textContent || '').trim();
      if (text) paragraphs.push(text);
    });
  } else {
    const text = (body.textContent || '').trim();
    if (text) paragraphs.push(text);
  }
  return paragraphs.join('\n\n');
}

function copyViaExecCommand(
  richHtml: string,
  rtf: string,
  plainText: string,
): boolean {
  let handled = false;
  const onCopy = (e: ClipboardEvent) => {
    if (!e.clipboardData) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', plainText);
    e.clipboardData.setData('text/html', richHtml);
    e.clipboardData.setData('text/rtf', rtf);
    handled = true;
  };

  document.addEventListener('copy', onCopy);
  try {
    document.execCommand('copy');
  } finally {
    document.removeEventListener('copy', onCopy);
  }
  return handled;
}

export async function copyChapterAsRichText(
  title: string,
  html: string,
): Promise<void> {
  const richHtml = htmlToCleanRichHtml(title, html);
  const rtf = htmlToRtf(title, html);
  const plainText = htmlToPlainText(title, html);

  // Prefer the copy event path when available because it allows setting text/rtf
  // directly alongside text/html and text/plain in all major browsers.
  if (copyViaExecCommand(richHtml, rtf, plainText)) {
    return;
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/rtf': new Blob([rtf], { type: 'text/rtf' }),
            'text/html': new Blob([richHtml], { type: 'text/html' }),
            'text/plain': new Blob([plainText], { type: 'text/plain' }),
          }),
        ]);
        return;
      } catch {
        // Some browsers disallow text/rtf in ClipboardItem; retry with HTML + plain text
        try {
          await navigator.clipboard.write([
            new ClipboardItem({
              'text/html': new Blob([richHtml], { type: 'text/html' }),
              'text/plain': new Blob([plainText], { type: 'text/plain' }),
            }),
          ]);
          return;
        } catch {
          // Fall through to plain text clipboard
        }
      }
    }
    if (navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(plainText);
      return;
    }
  }

  throw new Error('Clipboard access is unavailable in this browser context');
}

const SKIP_TAGS = new Set(['CODE', 'PRE', 'SCRIPT', 'STYLE', 'TEXTAREA']);
const LEAF_BLOCK_SELECTOR =
  'p, div, blockquote, li, h1, h2, h3, h4, h5, h6, dt, dd, figcaption';
const PANEL_ELIGIBLE_TAGS = new Set(['P', 'DIV', 'BLOCKQUOTE']);
const VOID_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

// Private-use Unicode delimiters to temporarily mask HTML tags while scanning text
const TOKEN_START = '\uE000';
const TOKEN_END = '\uE001';
const TOKEN_RE = /\uE000(\d+)\uE001/g;

const OPEN_TO_CLOSE: Record<string, string> = {
  '[': ']',
  '【': '】',
  '［': '］',
};

const CLOSE_TO_OPEN: Record<string, string> = {
  ']': '[',
  '】': '【',
  '］': '［',
};

const OPEN_BRACKETS = new Set(Object.keys(OPEN_TO_CLOSE));
const CLOSE_BRACKETS = new Set(Object.keys(CLOSE_TO_OPEN));
const ANY_BRACKET_RE = /[\[\]【】［］]/;
const NUMERIC_FOOTNOTE_RE = /^\s*\d+\s*$/;
const LEADING_OPEN_QUOTE_RE = /^["“‘'「『]/;
const TRAILING_CLOSE_QUOTE_RE = /["”’'」』]$/;
const MAX_MULTI_BLOCK_LOOKAHEAD = 25;

interface TagToken {
  raw: string;
  tagName: string;
  kind: 'open' | 'close' | 'void' | 'opaque';
}

export interface FormatBracketsOptions {
  fixMissingBrackets: boolean;
  formatSystemPanels: boolean;
}

function makeToken(index: number): string {
  return `${TOKEN_START}${index}${TOKEN_END}`;
}

function maskHtml(html: string): { masked: string; tokens: TagToken[] } {
  const tokens: TagToken[] = [];
  let result = '';
  let i = 0;

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      result += html.slice(i);
      break;
    }

    if (lt > i) {
      result += html.slice(i, lt);
    }

    const gt = html.indexOf('>', lt);
    if (gt === -1) {
      result += html.slice(lt);
      break;
    }

    const rawTag = html.slice(lt, gt + 1);
    const match = /^<\s*(\/)?\s*([a-zA-Z0-9-]+)/.exec(rawTag);

    if (!match) {
      const idx = tokens.length;
      tokens.push({ raw: rawTag, tagName: '', kind: 'opaque' });
      result += makeToken(idx);
      i = gt + 1;
      continue;
    }

    const isClose = Boolean(match[1]);
    const tagName = match[2].toLowerCase();
    const isSelfClosing = rawTag.endsWith('/>') || VOID_TAGS.has(tagName);

    if (!isClose && !isSelfClosing && SKIP_TAGS.has(tagName.toUpperCase())) {
      const closeRe = new RegExp(`<\\/\\s*${tagName}\\s*>`, 'i');
      const rest = html.slice(gt + 1);
      const closeMatch = closeRe.exec(rest);
      if (closeMatch) {
        const endPos = gt + 1 + closeMatch.index + closeMatch[0].length;
        const idx = tokens.length;
        tokens.push({ raw: html.slice(lt, endPos), tagName, kind: 'opaque' });
        result += makeToken(idx);
        i = endPos;
        continue;
      }
    }

    const idx = tokens.length;
    tokens.push({
      raw: rawTag,
      tagName,
      kind: isClose ? 'close' : isSelfClosing ? 'void' : 'open',
    });
    result += makeToken(idx);
    i = gt + 1;
  }

  return { masked: result, tokens };
}

function unmaskHtml(masked: string, tokens: TagToken[]): string {
  return masked.replace(TOKEN_RE, (_, idStr: string) => {
    const token = tokens[Number(idStr)];
    return token ? token.raw : '';
  });
}

function stripTokens(masked: string): string {
  return masked.replace(TOKEN_RE, '');
}

function hasBalancedInlineTokens(segment: string, tokens: TagToken[]): boolean {
  const stack: string[] = [];
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;

  while ((m = TOKEN_RE.exec(segment)) !== null) {
    const token = tokens[Number(m[1])];
    if (!token) continue;
    if (token.tagName === 'br' || token.tagName === 'hr') {
      return false;
    }
    if (token.kind === 'open') {
      stack.push(token.tagName);
    } else if (token.kind === 'close') {
      if (stack.length === 0 || stack[stack.length - 1] !== token.tagName) {
        return false;
      }
      stack.pop();
    }
  }

  return stack.length === 0;
}

function isInsideSkippedElement(el: Element): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    cur = cur.parentElement;
  }
  return false;
}

function isLeafProseBlock(el: Element): boolean {
  if (!PANEL_ELIGIBLE_TAGS.has(el.tagName)) return false;
  if (isInsideSkippedElement(el)) return false;
  if (el.querySelector(LEAF_BLOCK_SELECTOR)) return false;
  return true;
}

/**
 * Iterates visible (non-token) characters in a masked HTML string.
 */
interface VisibleChar {
  index: number;
  char: string;
}

function getVisibleChars(masked: string): VisibleChar[] {
  const chars: VisibleChar[] = [];
  let i = 0;
  while (i < masked.length) {
    if (masked[i] === TOKEN_START) {
      const end = masked.indexOf(TOKEN_END, i + 1);
      if (end !== -1) {
        i = end + 1;
        continue;
      }
    }
    chars.push({ index: i, char: masked[i] });
    i += 1;
  }
  return chars;
}

function firstNonWhitespaceVisible(
  chars: VisibleChar[],
): VisibleChar | undefined {
  for (const c of chars) {
    if (!/\s/.test(c.char)) return c;
  }
  return undefined;
}

function lastNonWhitespaceVisible(
  chars: VisibleChar[],
): VisibleChar | undefined {
  for (let i = chars.length - 1; i >= 0; i -= 1) {
    if (!/\s/.test(chars[i].char)) return chars[i];
  }
  return undefined;
}

interface MultiBlockSpan {
  startIdx: number;
  endIdx: number;
  openChar: string;
  closeChar: string;
  needsCloserFix: boolean;
}

/**
 * Pass 1: Detect multi-paragraph bracketed spans (e.g. a status window starting
 * with '[' on one <p> and closing with ']' several <p> elements later).
 */
function findMultiBlockSpans(
  children: Element[],
  fixMissingBrackets: boolean,
): MultiBlockSpan[] {
  const spans: MultiBlockSpan[] = [];
  let i = 0;

  while (i < children.length) {
    const startEl = children[i];
    if (!isLeafProseBlock(startEl)) {
      i += 1;
      continue;
    }

    const startText = (startEl.textContent ?? '').trim();
    if (!startText || !OPEN_BRACKETS.has(startText[0])) {
      i += 1;
      continue;
    }

    // Trace bracket stack across startEl
    const stack: string[] = [];
    for (const ch of startText) {
      if (OPEN_BRACKETS.has(ch)) {
        stack.push(ch);
      } else if (CLOSE_BRACKETS.has(ch) && stack.length > 0) {
        const top = stack[stack.length - 1];
        if (OPEN_TO_CLOSE[top] === ch || fixMissingBrackets) {
          stack.pop();
        }
      }
    }

    // Only consider multi-block if startEl leaves the initial bracket open
    if (stack.length === 0) {
      i += 1;
      continue;
    }

    const rootOpen = startText[0];
    const expectedRootClose = OPEN_TO_CLOSE[rootOpen];
    let matchedEnd = -1;
    let needsCloserFix = false;

    const limit = Math.min(children.length - 1, i + MAX_MULTI_BLOCK_LOOKAHEAD);
    for (let j = i + 1; j <= limit; j += 1) {
      const el = children[j];
      if (!isLeafProseBlock(el)) break;

      const text = (el.textContent ?? '').trim();
      if (!text) continue;

      let closedAtEnd = false;
      let lastCloserChar = '';

      for (let k = 0; k < text.length; k += 1) {
        const ch = text[k];
        if (OPEN_BRACKETS.has(ch)) {
          stack.push(ch);
        } else if (CLOSE_BRACKETS.has(ch) && stack.length > 0) {
          const top = stack[stack.length - 1];
          const exactMatch = OPEN_TO_CLOSE[top] === ch;
          if (exactMatch || fixMissingBrackets) {
            stack.pop();
            if (stack.length === 0) {
              lastCloserChar = ch;
              closedAtEnd = k === text.length - 1;
            }
          }
        }
      }

      if (stack.length === 0) {
        if (closedAtEnd) {
          matchedEnd = j;
          needsCloserFix = lastCloserChar !== expectedRootClose;
        }
        break;
      }
    }

    if (matchedEnd !== -1) {
      spans.push({
        startIdx: i,
        endIdx: matchedEnd,
        openChar: rootOpen,
        closeChar: expectedRootClose,
        needsCloserFix,
      });
      i = matchedEnd + 1;
    } else {
      i += 1;
    }
  }

  return spans;
}

/**
 * Pass 2: Repair mismatched, unclosed, or unopened brackets in a single block's innerHTML.
 */
function repairBlockBrackets(innerHtml: string): string {
  if (!ANY_BRACKET_RE.test(innerHtml)) return innerHtml;

  const { masked, tokens } = maskHtml(innerHtml);
  const chars = getVisibleChars(masked);
  if (chars.length === 0) return innerHtml;

  const replacements = new Map<number, string>();
  const stack: { openChar: string; expectedClose: string; pos: number }[] = [];
  const unmatchedClosers: { char: string; pos: number; visibleIdx: number }[] =
    [];

  for (let vi = 0; vi < chars.length; vi += 1) {
    const { index, char } = chars[vi];
    if (OPEN_BRACKETS.has(char)) {
      stack.push({
        openChar: char,
        expectedClose: OPEN_TO_CLOSE[char],
        pos: index,
      });
    } else if (CLOSE_BRACKETS.has(char)) {
      if (stack.length > 0) {
        const top = stack.pop()!;
        if (char !== top.expectedClose) {
          replacements.set(index, top.expectedClose);
        }
      } else {
        unmatchedClosers.push({ char, pos: index, visibleIdx: vi });
      }
    }
  }

  let insertPrefixPos: number | null = null;
  let insertPrefixText = '';
  let insertSuffixPos: number | null = null;
  let insertSuffixText = '';

  // Case A: Unclosed opening bracket(s) remaining at end of block
  if (stack.length > 0) {
    const lastOpener = stack[stack.length - 1];
    const lastVisible = lastNonWhitespaceVisible(chars);

    // Only auto-close if there is actual content after the opener
    if (lastVisible && lastVisible.index > lastOpener.pos) {
      const closers = [...stack]
        .reverse()
        .map((s) => s.expectedClose)
        .join('');

      // If the block starts with a quote and ends with a closing quote, insert before the closing quote
      const firstVisible = firstNonWhitespaceVisible(chars);
      const hasLeadingQuote =
        firstVisible && LEADING_OPEN_QUOTE_RE.test(firstVisible.char);
      const hasTrailingQuote = TRAILING_CLOSE_QUOTE_RE.test(lastVisible.char);

      if (hasLeadingQuote && hasTrailingQuote && lastVisible.index > lastOpener.pos) {
        insertSuffixPos = lastVisible.index;
      } else {
        insertSuffixPos = lastVisible.index + 1;
      }
      insertSuffixText = closers;
    }
  }

  // Case B: Unopened closing bracket at end of block
  if (stack.length === 0 && unmatchedClosers.length === 1) {
    const closer = unmatchedClosers[0];
    const firstVisible = firstNonWhitespaceVisible(chars);
    const lastVisible = lastNonWhitespaceVisible(chars);

    // Check if the closer is the last visible char, or immediately before a trailing closing quote
    let closerIsAtEnd = false;
    if (lastVisible) {
      if (closer.pos === lastVisible.index) {
        closerIsAtEnd = true;
      } else if (TRAILING_CLOSE_QUOTE_RE.test(lastVisible.char)) {
        // Find visible char right before lastVisible (ignoring whitespace)
        for (let k = chars.length - 1; k >= 0; k -= 1) {
          if (chars[k].index < lastVisible.index && !/\s/.test(chars[k].char)) {
            if (chars[k].index === closer.pos) {
              closerIsAtEnd = true;
            }
            break;
          }
        }
      }
    }

    if (closerIsAtEnd && firstVisible && firstVisible.index < closer.pos) {
      const openChar = CLOSE_TO_OPEN[closer.char];
      if (LEADING_OPEN_QUOTE_RE.test(firstVisible.char)) {
        insertPrefixPos = firstVisible.index + 1;
      } else {
        insertPrefixPos = firstVisible.index;
      }
      insertPrefixText = openChar;
    }
  }

  if (
    replacements.size === 0 &&
    insertPrefixPos === null &&
    insertSuffixPos === null
  ) {
    return innerHtml;
  }

  let rebuilt = '';
  for (let i = 0; i < masked.length; i += 1) {
    if (insertPrefixPos === i) {
      rebuilt += insertPrefixText;
    }
    if (insertSuffixPos === i) {
      rebuilt += insertSuffixText;
    }
    rebuilt += replacements.get(i) ?? masked[i];
  }
  if (insertSuffixPos === masked.length) {
    rebuilt += insertSuffixText;
  }

  return unmaskHtml(rebuilt, tokens);
}

/**
 * Strips the first visible opening bracket and/or last visible closing bracket
 * from an HTML fragment while preserving surrounding HTML tags.
 */
function stripOuterBracketFromHtml(
  html: string,
  stripStart: boolean,
  stripEnd: boolean,
): string {
  const { masked, tokens } = maskHtml(html);
  const chars = getVisibleChars(masked);
  const removeIndices = new Set<number>();

  if (stripStart) {
    const first = firstNonWhitespaceVisible(chars);
    if (first && OPEN_BRACKETS.has(first.char)) {
      removeIndices.add(first.index);
    }
  }

  if (stripEnd) {
    const last = lastNonWhitespaceVisible(chars);
    if (last && CLOSE_BRACKETS.has(last.char)) {
      removeIndices.add(last.index);
    }
  }

  if (removeIndices.size === 0) return html;

  let rebuilt = '';
  for (let i = 0; i < masked.length; i += 1) {
    if (!removeIndices.has(i)) {
      rebuilt += masked[i];
    }
  }

  return unmaskHtml(rebuilt, tokens).trim();
}

/**
 * Checks whether a single block's entire visible content is wrapped in a single
 * outermost bracket pair (e.g. `[Ding! Level Up!]`), excluding numeric footnotes.
 */
function isStandaloneBracketBlock(el: Element): boolean {
  if (!isLeafProseBlock(el)) return false;

  const text = (el.textContent ?? '').trim();
  if (text.length < 3) return false;

  const firstChar = text[0];
  if (!OPEN_BRACKETS.has(firstChar)) return false;

  const expectedClose = OPEN_TO_CLOSE[firstChar];
  if (text[text.length - 1] !== expectedClose) return false;

  const innerText = text.slice(1, -1).trim();
  if (!innerText || NUMERIC_FOOTNOTE_RE.test(innerText)) return false;

  // Ensure the outermost bracket does not close before the final character
  const stack: string[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (OPEN_BRACKETS.has(ch)) {
      stack.push(ch);
    } else if (CLOSE_BRACKETS.has(ch) && stack.length > 0) {
      const top = stack[stack.length - 1];
      if (OPEN_TO_CLOSE[top] === ch) {
        stack.pop();
        if (stack.length === 0 && i < text.length - 1) {
          return false;
        }
      }
    }
  }

  return stack.length === 0;
}

/**
 * Splits a block's innerHTML on `<br>` tags into individual line HTML strings.
 */
function splitHtmlOnBr(html: string): string[] {
  return html
    .split(/<br\s*\/?>/i)
    .map((part) => part.trim())
    .filter((part) => {
      const visible = stripTokens(maskHtml(part).masked).trim();
      return visible.length > 0;
    });
}

/**
 * Safely splits a line's HTML at the first `:` or `：` if it forms a clean
 * `Key: Value` pair (key length 1..28, no sentence punctuation, balanced inline tags).
 */
function splitKeyValueLine(
  lineHtml: string,
): { keyHtml: string; valHtml: string } | null {
  const { masked, tokens } = maskHtml(lineHtml);
  const chars = getVisibleChars(masked);

  let colonChar: VisibleChar | null = null;
  let visibleBeforeColon = '';

  for (const c of chars) {
    if (c.char === ':' || c.char === '：') {
      colonChar = c;
      break;
    }
    visibleBeforeColon += c.char;
  }

  if (!colonChar) return null;

  const trimmedKey = visibleBeforeColon.trim();
  if (
    trimmedKey.length < 1 ||
    trimmedKey.length > 28 ||
    /[.!?。！？]/.test(trimmedKey)
  ) {
    return null;
  }

  const keyMasked = masked.slice(0, colonChar.index).trim();
  const valMasked = masked.slice(colonChar.index + 1).trim();

  if (!stripTokens(valMasked).trim()) return null;
  if (
    !hasBalancedInlineTokens(keyMasked, tokens) ||
    !hasBalancedInlineTokens(valMasked, tokens)
  ) {
    return null;
  }

  return {
    keyHtml: unmaskHtml(keyMasked, tokens),
    valHtml: unmaskHtml(valMasked, tokens),
  };
}

function looksLikePanelHeader(lineHtml: string): boolean {
  const { masked } = maskHtml(lineHtml);
  const visible = stripTokens(masked).trim();
  if (!visible || visible.length > 64) return false;

  // If it's a Key: Value stat row, it belongs in the body rather than the header
  if (splitKeyValueLine(lineHtml)) return false;

  // Avoid treating a long multi-sentence paragraph as a header
  if (/[.!?。！？]\s+\S/.test(visible)) return false;

  return true;
}

/**
 * Pass 3 helper: Builds a styled `.reader-system-panel` DOM element from inner lines.
 */
function buildSystemPanelElement(
  doc: Document,
  lines: string[],
): HTMLDivElement | null {
  if (lines.length === 0) return null;

  const panel = doc.createElement('div');
  panel.className =
    lines.length === 1
      ? 'reader-system-panel reader-system-panel--compact'
      : 'reader-system-panel';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'System panel');

  if (lines.length === 1) {
    const body = doc.createElement('div');
    body.className = 'reader-system-panel-body';

    const kv = splitKeyValueLine(lines[0]);
    const lineEl = doc.createElement('div');
    lineEl.className = 'reader-system-line';

    if (kv) {
      const label = doc.createElement('span');
      label.className = 'reader-system-label';
      label.innerHTML = kv.keyHtml;

      const text = doc.createElement('span');
      text.className = 'reader-system-line-text';
      text.innerHTML = kv.valHtml;

      lineEl.appendChild(label);
      lineEl.appendChild(text);
    } else {
      lineEl.innerHTML = lines[0];
    }

    body.appendChild(lineEl);
    panel.appendChild(body);
    return panel;
  }

  let bodyLines = lines;
  if (looksLikePanelHeader(lines[0])) {
    const header = doc.createElement('div');
    header.className = 'reader-system-panel-header';
    header.innerHTML = lines[0];
    panel.appendChild(header);
    bodyLines = lines.slice(1);
  }

  const body = doc.createElement('div');
  body.className = 'reader-system-panel-body';

  for (const lineHtml of bodyLines) {
    const kv = splitKeyValueLine(lineHtml);
    if (kv) {
      const row = doc.createElement('div');
      row.className = 'reader-system-kv';

      const keyEl = doc.createElement('span');
      keyEl.className = 'reader-system-key';
      keyEl.innerHTML = kv.keyHtml;

      const valEl = doc.createElement('span');
      valEl.className = 'reader-system-val';
      valEl.innerHTML = kv.valHtml;

      row.appendChild(keyEl);
      row.appendChild(valEl);
      body.appendChild(row);
    } else {
      const lineEl = doc.createElement('div');
      lineEl.className = 'reader-system-line';
      lineEl.innerHTML = lineHtml;
      body.appendChild(lineEl);
    }
  }

  panel.appendChild(body);
  return panel;
}

/**
 * Pass 4: Wraps inline mid-sentence brackets (`[...]`, `【...】`, `［...］`)
 * with subtle system-tag spans while preserving HTML and skipping footnotes.
 */
function wrapInlineBracketsInHtml(innerHtml: string): string {
  if (!ANY_BRACKET_RE.test(innerHtml)) return innerHtml;

  const { masked, tokens } = maskHtml(innerHtml);
  const chars = getVisibleChars(masked);
  if (chars.length === 0) return innerHtml;

  interface InlineMatch {
    start: number;
    end: number;
    openChar: string;
    closeChar: string;
  }

  const matches: InlineMatch[] = [];
  const stack: { openChar: string; pos: number }[] = [];

  for (const { index, char } of chars) {
    if (OPEN_BRACKETS.has(char)) {
      stack.push({ openChar: char, pos: index });
    } else if (CLOSE_BRACKETS.has(char) && stack.length > 0) {
      const top = stack[stack.length - 1];
      if (OPEN_TO_CLOSE[top.openChar] === char) {
        stack.pop();
        if (stack.length === 0) {
          matches.push({
            start: top.pos,
            end: index,
            openChar: top.openChar,
            closeChar: char,
          });
        }
      }
    }
  }

  if (matches.length === 0) return innerHtml;

  let result = '';
  let cursor = 0;
  let changed = false;

  for (const m of matches) {
    const innerMasked = masked.slice(m.start + 1, m.end);
    const innerVisible = stripTokens(innerMasked).trim();

    if (
      !innerVisible ||
      NUMERIC_FOOTNOTE_RE.test(innerVisible) ||
      !hasBalancedInlineTokens(innerMasked, tokens)
    ) {
      continue;
    }

    result += masked.slice(cursor, m.start);
    result +=
      `<span class="reader-system-inline">` +
      `<span class="reader-system-bracket" aria-hidden="true">${m.openChar}</span>` +
      innerMasked +
      `<span class="reader-system-bracket" aria-hidden="true">${m.closeChar}</span>` +
      `</span>`;
    cursor = m.end + 1;
    changed = true;
  }

  if (!changed) return innerHtml;

  result += masked.slice(cursor);
  return unmaskHtml(result, tokens);
}

/**
 * Enhances bracketed system text in chapter HTML:
 * - Repairs missing or mismatched brackets (`[...]`, `【...】`, `［...］`)
 * - Formats standalone & multi-paragraph bracket blocks as styled System Panels
 * - Wraps mid-sentence brackets as subtle inline system tags
 *
 * Preserves existing inline DOM markup such as glossary term spans.
 */
export function formatBrackets(
  html: string,
  options: FormatBracketsOptions,
): string {
  const { fixMissingBrackets, formatSystemPanels } = options;
  if (
    !html ||
    (!fixMissingBrackets && !formatSystemPanels) ||
    !ANY_BRACKET_RE.test(html) ||
    typeof DOMParser === 'undefined'
  ) {
    return html;
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  let changed = false;

  // Pass 1: Detect multi-paragraph bracketed spans among top-level body children
  const topChildren = Array.from(doc.body.children);
  const multiSpans = findMultiBlockSpans(topChildren, fixMissingBrackets);
  const multiSpanElements = new Set<Element>();

  for (const span of multiSpans) {
    for (let idx = span.startIdx; idx <= span.endIdx; idx += 1) {
      multiSpanElements.add(topChildren[idx]);
    }
  }

  // Handle multi-paragraph spans
  for (const span of multiSpans) {
    if (formatSystemPanels) {
      const lines: string[] = [];
      for (let idx = span.startIdx; idx <= span.endIdx; idx += 1) {
        let blockHtml = topChildren[idx].innerHTML;
        if (idx === span.startIdx) {
          blockHtml = stripOuterBracketFromHtml(blockHtml, true, false);
        }
        if (idx === span.endIdx) {
          blockHtml = stripOuterBracketFromHtml(blockHtml, false, true);
        }
        lines.push(...splitHtmlOnBr(blockHtml));
      }

      const panel = buildSystemPanelElement(doc, lines);
      if (panel) {
        topChildren[span.startIdx].replaceWith(panel);
        for (let idx = span.startIdx + 1; idx <= span.endIdx; idx += 1) {
          topChildren[idx].remove();
        }
        changed = true;
      }
    } else if (fixMissingBrackets && span.needsCloserFix) {
      // Normalize mismatched closing bracket on the last block of the span
      const endEl = topChildren[span.endIdx];
      const { masked, tokens } = maskHtml(endEl.innerHTML);
      const chars = getVisibleChars(masked);
      const last = lastNonWhitespaceVisible(chars);
      if (last && CLOSE_BRACKETS.has(last.char) && last.char !== span.closeChar) {
        const updated =
          masked.slice(0, last.index) +
          span.closeChar +
          masked.slice(last.index + 1);
        endEl.innerHTML = unmaskHtml(updated, tokens);
        changed = true;
      }
    }
  }

  // Collect remaining leaf blocks (excluding already-created system panels)
  const allBlocks = Array.from(doc.body.querySelectorAll(LEAF_BLOCK_SELECTOR));
  const leafBlocks = allBlocks.filter(
    (el) =>
      !el.classList.contains('reader-system-panel') &&
      !el.closest('.reader-system-panel') &&
      !multiSpanElements.has(el) &&
      !el.querySelector(LEAF_BLOCK_SELECTOR),
  );

  // Pass 2: Repair single-block missing/mismatched brackets
  if (fixMissingBrackets) {
    for (const block of leafBlocks) {
      if (isInsideSkippedElement(block)) continue;
      const original = block.innerHTML;
      const repaired = repairBlockBrackets(original);
      if (repaired !== original) {
        block.innerHTML = repaired;
        changed = true;
      }
    }
  }

  // Pass 3 & 4: Format standalone system panels & inline system tags
  if (formatSystemPanels) {
    for (const block of leafBlocks) {
      if (isInsideSkippedElement(block)) continue;
      if (!block.isConnected) continue;

      if (isStandaloneBracketBlock(block)) {
        const stripped = stripOuterBracketFromHtml(block.innerHTML, true, true);
        const lines = splitHtmlOnBr(stripped);
        const panel = buildSystemPanelElement(doc, lines);
        if (panel) {
          block.replaceWith(panel);
          changed = true;
          continue;
        }
      }

      const original = block.innerHTML;
      const wrapped = wrapInlineBracketsInHtml(original);
      if (wrapped !== original) {
        block.innerHTML = wrapped;
        changed = true;
      }
    }
  }

  return changed ? doc.body.innerHTML : html;
}

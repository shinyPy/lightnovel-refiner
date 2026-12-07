const SKIP_TAGS = new Set(['CODE', 'PRE', 'SCRIPT', 'STYLE', 'TEXTAREA']);
const BLOCK_SELECTOR = 'p, div, blockquote, li, h1, h2, h3, h4, h5, h6, dt, dd, figcaption';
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

interface TagToken {
  raw: string;
  tagName: string;
  kind: 'open' | 'close' | 'void' | 'opaque';
}

const SCENE_BREAK_RE = /^(?:\*\s*){2,}$/;

// Longest delimiter first so *** and ** are never split by single *
const BOLD_ITALIC_RE =
  /(?<![\p{L}\p{N}*])\*\*\*(?![\s*])((?:(?!\*\*\*)[^\n])+?)(?<![\s*])\*\*\*(?![\p{L}\p{N}*])/gu;
const BOLD_RE =
  /(?<![\p{L}\p{N}*])\*\*(?![\s*])((?:(?!\*\*)[^\n])+?)(?<![\s*])\*\*(?![\p{L}\p{N}*])/gu;
const ITALIC_RE =
  /(?<![\p{L}\p{N}*])\*(?![\s*])([^*\n]+?)(?<![\s*])\*(?![\p{L}\p{N}*])/gu;

function makeToken(index: number): string {
  return `${TOKEN_START}${index}${TOKEN_END}`;
}

/**
 * Masks HTML tags inside a block's innerHTML so regex matching cannot corrupt
 * tag attributes or split across unbalanced elements (e.g. glossary <span>s).
 * Entire <code>, <pre>, <script>, <style>, <textarea> subtrees are masked as opaque tokens.
 */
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

    // Mask skipped subtrees (e.g. <code>...</code>) as a single opaque token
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

/**
 * Ensures any HTML tags captured inside a Markdown match are balanced and do not
 * cross a line break (<br>). This prevents broken nesting around glossary spans.
 */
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

function wrapWithTags(
  inner: string,
  tagNames: string[],
  tokens: TagToken[],
): string {
  let prefix = '';
  let suffix = '';

  for (const tag of tagNames) {
    const openIdx = tokens.length;
    tokens.push({ raw: `<${tag}>`, tagName: tag, kind: 'open' });
    prefix += makeToken(openIdx);
  }

  for (let i = tagNames.length - 1; i >= 0; i--) {
    const tag = tagNames[i];
    const closeIdx = tokens.length;
    tokens.push({ raw: `</${tag}>`, tagName: tag, kind: 'close' });
    suffix += makeToken(closeIdx);
  }

  return `${prefix}${inner}${suffix}`;
}

function replaceMarkdownInBlockHtml(innerHtml: string): string {
  const { masked, tokens } = maskHtml(innerHtml);

  const applyPattern = (
    input: string,
    regex: RegExp,
    tags: string[],
  ): string =>
    input.replace(regex, (fullMatch, inner: string) => {
      if (!inner || !hasBalancedInlineTokens(inner, tokens)) {
        return fullMatch;
      }
      return wrapWithTags(inner, tags, tokens);
    });

  let updated = applyPattern(masked, BOLD_ITALIC_RE, ['strong', 'em']);
  updated = applyPattern(updated, BOLD_RE, ['strong']);
  updated = applyPattern(updated, ITALIC_RE, ['em']);

  if (updated === masked) {
    return innerHtml;
  }

  return unmaskHtml(updated, tokens);
}

function isInsideSkippedElement(el: Element): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true;
    cur = cur.parentElement;
  }
  return false;
}

/**
 * Converts stray Markdown emphasis traces (e.g. *italic*, **bold**, ***bold italic***)
 * left in AI-paraphrased chapter HTML into semantic HTML tags while preserving
 * existing DOM markup such as glossary term spans.
 */
export function formatMarkdownTraces(html: string): string {
  if (!html || !html.includes('*') || typeof DOMParser === 'undefined') {
    return html;
  }

  const doc = new DOMParser().parseFromString(html, 'text/html');
  const allBlocks = Array.from(doc.body.querySelectorAll(BLOCK_SELECTOR));

  // Only process leaf block elements so parent wrappers aren't double-processed
  const leafBlocks = allBlocks.filter(
    (el) => !el.querySelector(BLOCK_SELECTOR),
  );

  const targets: Element[] = leafBlocks.length > 0 ? leafBlocks : [doc.body];
  let changed = false;

  for (const block of targets) {
    if (isInsideSkippedElement(block)) continue;

    const text = block.textContent ?? '';
    if (!text.includes('*')) continue;
    if (SCENE_BREAK_RE.test(text.trim())) continue;

    const original = block.innerHTML;
    const formatted = replaceMarkdownInBlockHtml(original);
    if (formatted !== original) {
      block.innerHTML = formatted;
      changed = true;
    }
  }

  return changed ? doc.body.innerHTML : html;
}

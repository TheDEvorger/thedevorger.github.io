import {OWNER, safeRepo} from './model.mjs';

const MAX_BYTES = 512 * 1024;
const MAX_LINES = 4000;
const MAX_NODES = 10000;

function checkSource(source) {
  if (typeof source !== 'string' || source.length > MAX_BYTES || new TextEncoder().encode(source).length > MAX_BYTES) throw Error('README exceeds display byte limit');
}

function reserveNodes(budget, count = 1) {
  budget.nodes += count;
  if (budget.nodes > MAX_NODES) throw Error('README exceeds display node limit');
}

// A deliberately small Markdown dialect. Raw HTML is always text, never parsed.
export function trustedReadmeUrl(value, {name, defaultBranch, path} = {}) {
  if (!safeRepo({name}) || typeof value !== 'string' || !value || /[\s\\\u0000-\u001f\u007f]/u.test(value) || value.startsWith('//')) return null;
  try {
    const decoded = decodeURIComponent(value);
    if (/[\\\u0000-\u001f\u007f]/u.test(decoded) || decoded.startsWith('//') || /%[0-9a-f]{2}/iu.test(decoded)) return null;
    const branch = encodeURIComponent(defaultBranch || 'HEAD');
    const file = (path || 'README.md').split('/').map(encodeURIComponent).join('/');
    const base = `https://github.com/${OWNER}/${encodeURIComponent(name)}/blob/${branch}/${file}`;
    const url = new URL(value, base);
    if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port || url.username || url.password) return null;
    // An explicit GitHub URL can refer to another public project. A relative
    // target must stay in this repository, including after encoded traversal.
    if (!/^[a-z][a-z0-9+.-]*:/iu.test(value)) {
      const resolved = new URL(decodeURIComponent(url.pathname), url.origin);
      const prefix = `/${OWNER}/${name}`.toLowerCase();
      const pathname = resolved.pathname.toLowerCase();
      if (resolved.origin !== url.origin || !(pathname === prefix || pathname.startsWith(prefix + '/'))) return null;
    }
    return url.href;
  } catch { return null; }
}

export function inlineMarkdown(text, context) {
  checkSource(text);
  return parseInline(text, context, {nodes:0});
}

function parseInline(text, context, budget) {
  const result = [];
  const append = token => { reserveNodes(budget, token.type === 'text' ? 1 : 2); result.push(token); };
  // Bounded matches avoid pathological backtracking on hostile Markdown.
  const tokens = /(!?)\[([^\]\n]{0,1000})\]\(([^)\n]{1,2048})\)|`([^`\n]{1,4096})`|\*\*([^*\n]{1,4096})\*\*|\*([^*\n]{1,4096})\*/g;
  let cursor = 0;
  for (const match of text.matchAll(tokens)) {
    if (match.index > cursor) append({type:'text', text:text.slice(cursor, match.index)});
    if (match[2] !== undefined) {
      const label = match[2] || match[3];
      const href = trustedReadmeUrl(match[3], context);
      append(href ? {type:'a', text:label, href} : {type:'text', text:label});
    } else append({type:match[4] !== undefined ? 'code' : match[5] !== undefined ? 'strong' : 'em', text:match[4] ?? match[5] ?? match[6]});
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) append({type:'text', text:text.slice(cursor)});
  return result;
}

export function parseMarkdown(source, context) {
  checkSource(source);
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  if (lines.length > MAX_LINES) throw Error('README exceeds display line limit');
  const budget = {nodes:0};
  const inline = text => parseInline(text, context, budget);
  const blocks = [];
  const append = block => { reserveNodes(budget, block.type === 'pre' ? 3 : 1); blocks.push(block); };
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = /^\s{0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      const body = [];
      const closing = new RegExp(`^\\s{0,3}${fence[1][0]}{${fence[1].length},}\\s*$`);
      i++;
      while (i < lines.length && !closing.test(lines[i])) body.push(lines[i++]);
      if (i < lines.length) i++;
      append({type:'pre', text:body.join('\n')});
      continue;
    }
    const heading = /^\s{0,3}(#{1,6})\s+(.+)$/.exec(line);
    if (heading) { append({type:`h${Math.min(heading[1].length + 2, 6)}`, children:inline(heading[2])}); i++; continue; }
    const item = /^\s{0,3}([-+*]|\d+[.)])\s+(.+)$/.exec(line);
    if (item) {
      const ordered = /^\d/.test(item[1]);
      const items = [];
      while (i < lines.length) {
        const next = /^\s{0,3}([-+*]|\d+[.)])\s+(.+)$/.exec(lines[i]);
        if (!next || /^\d/.test(next[1]) !== ordered) break;
        reserveNodes(budget); // Each list item adds its own element.
        items.push(inline(next[2])); i++;
      }
      append({type:ordered ? 'ol' : 'ul', items}); continue;
    }
    const quote = /^\s{0,3}>\s?(.*)$/.exec(line);
    if (quote) { append({type:'blockquote', children:inline(quote[1])}); i++; continue; }
    // Preserve line breaks; unsupported syntax stays legible as ordinary text.
    const paragraph = [line]; i++;
    while (i < lines.length && lines[i].trim() && !/^\s{0,3}(?:#{1,6}\s|`{3,}|~{3,}|>|[-+*]\s|\d+[.)]\s)/.test(lines[i])) paragraph.push(lines[i++]);
    append({type:'p', children:inline(paragraph.join('\n'))});
  }
  return blocks;
}

export function renderMarkdown(container, source, context) {
  const doc = container.ownerDocument;
  const inline = (node, children) => {
    for (const token of children) {
      if (token.type === 'text') node.append(doc.createTextNode(token.text));
      else {
        const child = doc.createElement(token.type);
        child.textContent = token.text;
        if (token.type === 'a') { child.href = token.href; child.target = '_blank'; child.rel = 'noopener noreferrer'; }
        node.append(child);
      }
    }
  };
  const nodes = parseMarkdown(source, context).map(block => {
    const node = doc.createElement(block.type);
    if (block.type === 'pre') { node.tabIndex = 0; const code = doc.createElement('code'); code.textContent = block.text; node.append(code); }
    else if (block.items) for (const item of block.items) { const li = doc.createElement('li'); inline(li, item); node.append(li); }
    else inline(node, block.children);
    return node;
  });
  container.replaceChildren(...nodes);
}

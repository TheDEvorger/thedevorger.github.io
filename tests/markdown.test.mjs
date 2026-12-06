import test from 'node:test';
import assert from 'node:assert/strict';
import {inlineMarkdown, parseMarkdown, renderMarkdown, trustedReadmeUrl} from '../site/src/markdown.mjs';

const context = {name:'Example', defaultBranch:'main', path:'docs/README.md'};
test('README links resolve on GitHub; hostile URLs are rejected', () => {
  assert.equal(trustedReadmeUrl('../guide.md', context), 'https://github.com/TheDEvorger/Example/blob/main/guide.md');
  assert.equal(trustedReadmeUrl('https://github.com/nodejs/node', context), 'https://github.com/nodejs/node');
  for (const value of ['javascript:alert(1)', 'data:text/html,x', '//evil.test/x', 'https://github.com.evil.test', 'https://user@github.com/a', '\\evil.test', '%5c%5cevil.test', 'https://evil.test/x', 'java\nscript:x']) assert.equal(trustedReadmeUrl(value, context), null, value);
});
test('relative README links cannot escape the verified repository', () => {
  for (const value of [
    '../../../../../../login', '/login', '/TheDEvorger/Example-other/issues',
    '/another-owner/Example', '%2e%2e/%2e%2e/%2e%2e/%2e%2e/login',
    '/TheDEvorger/Example/..%2f..%2flogin',
    '/TheDEvorger/Example/%252e%252e/%252e%252e/login',
    '%2f%2fevil.test/a', 'bad%encoding', 'bad%00name.md', 'bad%5cname.md'
  ]) assert.equal(trustedReadmeUrl(value, context), null, value);
  assert.equal(trustedReadmeUrl('/TheDEvorger/Example/issues', context), 'https://github.com/TheDEvorger/Example/issues');
  assert.equal(trustedReadmeUrl('file%20name.md', context), 'https://github.com/TheDEvorger/Example/blob/main/docs/file%20name.md');
  assert.equal(trustedReadmeUrl('../%E2%9C%93.md', context), 'https://github.com/TheDEvorger/Example/blob/main/%E2%9C%93.md');
});
test('hostile HTML stays text and images become labels or trusted links', () => {
  const source = '<script>globalThis.pwned=true</script>\n<img src=x onerror=alert(1)>\n\n![tracker](https://evil.test/a.svg) [bad](javascript:alert) ![source](image.svg)';
  const blocks = parseMarkdown(source, context);
  assert.match(blocks[0].children[0].text, /<script>/);
  assert.equal(blocks[1].children.some(t => t.type === 'img'), false);
  assert.deepEqual(blocks[1].children.filter(t => t.href).map(t => t.href), ['https://github.com/TheDEvorger/Example/blob/main/docs/image.svg']);
});
test('limited Markdown handles headings, lists, quote, code, emphasis and Unicode', () => {
  const blocks = parseMarkdown('# Başlık\n\n- one\n- two\n\n1. first\n\n> quote\n\n```html\n<script>x</script>\n```', context);
  assert.deepEqual(blocks.map(b => b.type), ['h3', 'ul', 'ol', 'blockquote', 'pre']);
  assert.equal(blocks[0].children[0].text, 'Başlık');
  assert.equal(blocks[4].text, '<script>x</script>');
  assert.deepEqual(inlineMarkdown('**strong** *em* `code`', context).filter(t => t.type !== 'text').map(t => t.type), ['strong', 'em', 'code']);
  assert.throws(() => parseMarkdown('x'.repeat(512 * 1024 + 1), context), /limit/);
});
test('README byte, line and DOM-node budgets bound small but fragmented inputs', () => {
  assert.throws(() => parseMarkdown('ş'.repeat(256 * 1024 + 1), context), /byte limit/);
  assert.doesNotThrow(() => parseMarkdown('\n'.repeat(3999), context));
  assert.throws(() => parseMarkdown('\n'.repeat(4000), context), /line limit/);
  // Each emphasis uses an element plus text; each space and paragraph also
  // consumes a node. This accepted paragraph uses exactly 10,000 DOM nodes.
  assert.doesNotThrow(() => parseMarkdown('*x* '.repeat(3333), context));
  assert.throws(() => parseMarkdown('*x* '.repeat(3334), context), /node limit/);
  assert.throws(() => inlineMarkdown('*x* '.repeat(3334), context), /node limit/);
  assert.throws(() => parseMarkdown('- *x* *y*\n'.repeat(1700), context), /node limit/);
});
test('over-limit README fails before DOM creation or replacement', () => {
  const container = {
    ownerDocument:{createElement() { assert.fail('DOM must not be created'); }},
    replaceChildren() { assert.fail('Existing contents must not be replaced'); }
  };
  assert.throws(() => renderMarkdown(container, '\n'.repeat(4000), context), /line limit/);
});

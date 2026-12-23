import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const script = ts.transpileModule(
  readFileSync(new URL('../src/scripts/checklist-form.ts', import.meta.url), 'utf8'),
  { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } },
).outputText;

function setup(fetch, storage = []) {
  let listener;
  const button = { disabled: false, setAttribute() {}, removeAttribute() {} };
  const status = {};
  const redirects = [];
  const form = {
    action: '/resources/ai-visibility-checklist/download/',
    reportValidity: () => true,
    querySelector: selector => selector.startsWith('button') ? button : status,
    addEventListener: (_, handler) => { listener = handler; },
  };
  vm.runInNewContext(script, {
    document: { querySelector: () => form }, fetch, URLSearchParams, AbortSignal,
    FormData: class extends URLSearchParams { constructor() { super({ email: 'qa@example.test' }); } },
    sessionStorage: { setItem: (...args) => storage.push(args) },
    window: { location: { assign: url => redirects.push(url) } },
  });
  return { submit: () => listener({ preventDefault() {} }), button, status, storage, redirects };
}

test('an unconfirmed checklist signup leaves the form ready to retry without counting it', async () => {
  for (const first of [
    new Response('<html>Fallback</html>', { headers: { 'Content-Type': 'text/html' } }),
    Response.json({ ok: false }), Response.json({ ok: true, ignored: true }),
    new Response('invalid', { headers: { 'Content-Type': 'application/json' } }),
    new Response(null, { status: 502 }), new DOMException('timeout', 'TimeoutError'),
  ]) {
    let calls = 0;
    const h = setup(async (_, options) => {
      calls++;
      if (calls === 1) {
        if (first instanceof Error) throw first;
        return first;
      }
      assert.ok(options.signal instanceof AbortSignal);
      assert.equal(options.body.get('email'), 'qa@example.test');
      return Response.json({ ok: true });
    });
    await h.submit();
    assert.equal(h.button.disabled, false);
    assert.match(h.status.textContent, /try again/i);
    assert.deepEqual(h.storage, []);
    assert.deepEqual(h.redirects, []);
    await h.submit();
    assert.deepEqual(h.storage, [['ai_checklist_submission_pending', '1']]);
    assert.deepEqual(h.redirects, ['/resources/ai-visibility-checklist/download/']);
  }
});

test('double clicks and unavailable storage allow exactly one accepted checklist request', async () => {
  let calls = 0;
  const h = setup(async () => { calls++; return Response.json({ ok: true }); }, {
    push() { throw new Error('storage blocked'); },
  });
  await Promise.all([h.submit(), h.submit()]);
  assert.equal(calls, 1);
  assert.equal(h.redirects.length, 1);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = readFileSync(new URL("../src/scripts/lead-phone-loader.ts", import.meta.url), "utf8")
  .replace('import("./lead-phone-form")', "loadPhoneModule()");
const script = ts.transpileModule(source, {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None },
}).outputText;

function createPage({ receipt = false, observer = true } = {}) {
  const chat = new EventTarget();
  const status = { textContent: "" };
  const replays = [];
  const imports = [];
  const makeForm = panel => Object.assign(new EventTarget(), {
    isConnected: true, contains: () => false, closest: () => panel,
    hasAttribute: key => key === "data-request-receipt" && receipt && !panel,
    querySelector: key => key === "[data-form-status]" ? status : null,
    requestSubmit: submitter => replays.push(submitter),
  });
  const inline = makeForm(null);
  const widget = makeForm(chat);
  const watched = new Set();
  let intersect;
  class IntersectionObserver {
    constructor(callback) { intersect = callback; }
    observe(form) { watched.add(form); }
    disconnect() { watched.clear(); }
  }
  const loadPhoneModule = () => new Promise((resolve, reject) => imports.push({ resolve, reject }));
  vm.runInNewContext(script, {
    document: { activeElement: null, querySelectorAll: () => [widget, inline] },
    window: observer ? { IntersectionObserver } : {},
    IntersectionObserver, loadPhoneModule, AbortController,
  });
  return {
    chat, inline, widget, imports, watched, replays, status,
    approach: isIntersecting => intersect([{ isIntersecting }]),
    submit(form, submitter) {
      const event = Object.assign(new Event("submit", { cancelable: true }), { submitter });
      form.dispatchEvent(event);
      return event;
    },
  };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test("closed chat and offscreen forms download no phone metadata until needed", async () => {
  const p = createPage();
  assert.deepEqual([...p.watched], [p.inline]);
  p.approach(false);
  assert.equal(p.imports.length, 0);
  p.approach(true);
  p.inline.dispatchEvent(new Event("focusin"));
  p.widget.dispatchEvent(new Event("input"));
  assert.equal(p.imports.length, 1);
  p.imports[0].resolve();
  await settle();
  assert.equal(p.watched.size, 0);
  assert.equal(p.submit(p.inline, null).defaultPrevented, false);
});

test("chat, keyboard, pointer, autofill, paid forms and legacy browsers all activate validation", () => {
  for (const event of ["focusin", "pointerdown", "input"]) {
    const p = createPage();
    p.inline.dispatchEvent(new Event(event));
    assert.equal(p.imports.length, 1, event);
  }
  const p = createPage();
  p.chat.open = true;
  p.chat.dispatchEvent(new Event("toggle"));
  assert.equal(p.imports.length, 1);
  assert.equal(createPage({ receipt: true }).imports.length, 1);
  assert.equal(createPage({ observer: false }).imports.length, 1);
});

test("a slow validation import blocks native posts and replays one submit through the loaded form", async () => {
  const p = createPage({ receipt: true });
  const submitter = {};
  assert(p.submit(p.inline, submitter).defaultPrevented);
  assert(p.submit(p.inline, submitter).defaultPrevented);
  assert.equal(p.imports.length, 1);
  assert.deepEqual(p.replays, []);
  p.imports[0].resolve();
  await settle();
  assert.deepEqual(p.replays, [submitter]);
});

test("failed imports and removed forms do not send a request", async () => {
  const p = createPage();
  assert(p.submit(p.widget, null).defaultPrevented);
  p.imports[0].reject(new Error("offline"));
  await settle();
  assert.match(p.status.textContent, /hasn’t been sent/);
  assert(p.submit(p.widget, null).defaultPrevented);
  p.widget.isConnected = false;
  p.imports[1].resolve();
  await settle();
  assert.deepEqual(p.replays, []);
});

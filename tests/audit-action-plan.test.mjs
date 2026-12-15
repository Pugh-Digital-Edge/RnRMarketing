import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { compileFunction } from "node:vm";
import { buildSync } from "esbuild";
import { PDFDocument, PDFName } from "pdf-lib";
import { analyzeHomepage, inspectHtml } from "../netlify/functions/lib/audit/analyze.mjs";
import { sampleAuditReport } from "../src/data/audit-example.mjs";

// Exercise the same TypeScript entry and its static brand imports as Astro.
const module = { exports: {} };
const entry = fileURLToPath(new URL("../src/libs/audit-action-plan.ts", import.meta.url));
const compiled = buildSync({
  entryPoints: [entry], bundle: true, platform: "node", packages: "external", format: "cjs", write: false,
});
compileFunction(compiled.outputFiles[0].text, ["module", "require"])(module, createRequire(import.meta.url));
const { createActionPlan } = module.exports;
const logo = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
const generated = "2026-12-15T12:00:00Z";
const reportFor = (html, url = "https://restorer.example/") =>
  analyzeHomepage({ status: "checked", url, facts: inspectHtml(html) }, generated);

test("the free action plan is branded, fillable offline, and links only to R&R", async () => {
  const { filename, bytes } = await createActionPlan(sampleAuditReport, true, logo);
  assert.equal(filename, "RR-homepage-plan-sample.pdf");
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getAuthor(), "Remediation & Restoration Marketing");
  assert.match(pdf.getTitle(), /Sample.*example\.test/);
  assert.equal(pdf.getPageCount(), 3);
  const links = [];
  for (const page of pdf.getPages()) {
    for (const ref of page.node.Annots().asArray()) {
      const annotation = pdf.context.lookup(ref);
      const action = annotation.lookup(PDFName.of("A"));
      if (!action) continue;
      assert.equal(action.lookup(PDFName.of("S")).toString(), "/URI");
      links.push(action.lookup(PDFName.of("URI")).decodeText());
    }
  }
  const review = "https://remediationrestorationmarketing.com/website-audit/#personal-review";
  assert.ok(links.filter(url => url === review).length >= 2);
  assert.deepEqual(new Set(links), new Set([review, "https://remediationrestorationmarketing.com/", "tel:+1-717-420-1766"]));

  const form = pdf.getForm();
  assert.equal(form.getFields().length, 9);
  for (const n of [1, 2, 3]) {
    assert.equal(form.getCheckBox("Step " + n + " Done").isChecked(), false);
    for (const label of ["Assigned to", "Due date"]) assert.ok(!form.getTextField("Step " + n + " " + label).getText());
  }
  form.getTextField("Step 1 Assigned to").setText("Dispatch");
  form.getTextField("Step 1 Due date").setText("Friday");
  form.getCheckBox("Step 1 Done").check();
  const saved = (await PDFDocument.load(await pdf.save())).getForm();
  assert.equal(saved.getTextField("Step 1 Assigned to").getText(), "Dispatch");
  assert.equal(saved.getTextField("Step 1 Due date").getText(), "Friday");
  assert.equal(saved.getCheckBox("Step 1 Done").isChecked(), true);
  assert.equal(saved.getCheckBox("Step 2 Done").isChecked(), false);
});

test("online edits populate the nine interactive fields without changing the scan or the next export", async () => {
  const assignments = [
    { owner: "Avery Rivera", due: "2031-05-12", done: true },
    { owner: "Élodie García", due: "2031-05-13", done: false },
    { owner: "W".repeat(30), due: "", done: true },
  ];
  const original = JSON.stringify(sampleAuditReport);
  const { bytes, filename } = await createActionPlan(sampleAuditReport, true, logo, assignments);
  const pdf = await PDFDocument.load(bytes);
  assert.equal(filename, "RR-homepage-plan-sample.pdf");
  const form = pdf.getForm();
  assert.equal(form.getFields().length, 9);
  for (const [i, { owner, due, done }] of assignments.entries()) {
    const prefix = "Step " + (i + 1) + " ";
    assert.equal(form.getTextField(prefix + "Assigned to").getText(), owner);
    assert.equal(form.getTextField(prefix + "Due date").getText() ?? "", due);
    assert.equal(form.getCheckBox(prefix + "Done").isChecked(), done);
  }
  form.getTextField("Step 1 Assigned to").setText("Dispatch");
  form.getCheckBox("Step 1 Done").uncheck();
  const reopened = (await PDFDocument.load(await pdf.save())).getForm();
  assert.equal(reopened.getTextField("Step 1 Assigned to").getText(), "Dispatch");
  assert.equal(reopened.getCheckBox("Step 1 Done").isChecked(), false);
  assert.equal(JSON.stringify(sampleAuditReport), original);
  const blank = await createActionPlan(sampleAuditReport, true, logo);
  const fresh = (await PDFDocument.load(blank.bytes)).getForm();
  assert.ok(!fresh.getTextField("Step 1 Assigned to").getText());
  assert.equal(fresh.getCheckBox("Step 1 Done").isChecked(), false);
});

test("every homepage finding gives the owner a plain-language action and a way to check it in the plan", async () => {
  const head = {
    "page-title": "<title>River Cleanup</title>",
    "meta-description": '<meta name="description" content="Call River Cleanup for help after a flood.">',
    viewport: '<meta name="viewport" content="width=device-width, initial-scale=1">',
  };
  const body = {
    "primary-heading": "<h1>Local cleanup</h1>",
    "service-clarity": "<p>Water damage restoration</p>",
    "area-clarity": "<p>We serve Baltimore, MD.</p>",
    "tap-to-call": '<a href="tel:+14105550120">Call us</a>',
    "contact-route": '<a href="/contact/">Contact</a>',
    "company-information": '<a href="/about/">Meet us</a>',
    "trust-cues": "<p>IICRC certified</p>",
  };
  const features = { ...head, ...body };
  const html = `<head>${Object.values(head).join("")}</head><body>${Object.values(body).join("")}</body>`;
  const full = reportFor(html);
  assert.equal(full.score, 100);
  assert.equal(full.checks.length, 12);
  for (const id of [null, ...full.checks.map(check => check.id)]) {
    const report = !id ? full : id === "https" ? reportFor(html, "http://restorer.example/") :
      id === "indexing-directive" ? reportFor(html.replace("<head>", '<head><meta name="robots" content="noindex">')) :
        reportFor(html.replace(features[id], ""));
    const failures = report.checks.filter(check => check.status !== "pass");
    assert.deepEqual(failures.map(check => check.id), id ? [id] : []);
    if (id) {
      assert.deepEqual(report.fixes[0].evidence, failures[0].evidence);
      assert.equal(report.fixes[0].action, failures[0].recommendation);
    }
    assert.equal(new Set(report.fixes.map(step => step.title)).size, 3);
    assert.ok(report.fixes.every(step => step.why && step.action && step.doneWhen));
    const copy = [
      ...report.checks.flatMap(check => [check.label, check.recommendation, ...check.evidence.map(item => item.text)]),
      ...report.fixes.flatMap(step => [step.title, step.why, step.action, step.doneWhen]),
    ];
    assert.doesNotMatch(copy.join(" "), /\b(?:HTML|viewport|noindex|H1|metadata|meta description|indexing directive|tap targets?|canonical|JavaScript)\b/i);
    const { bytes } = await createActionPlan(report, false, logo);
    assert.equal((await PDFDocument.load(bytes)).getPageCount(), 3);
  }
});

test("both gap-based and all-pass plans fit without carrying private URL data into the file", async () => {
  const full = readFileSync(new URL("./fixtures/audit/home.html", import.meta.url), "utf8");
  const host = ["w".repeat(63), "w".repeat(63), "w".repeat(63), "w".repeat(61)].join(".");
  for (const report of [
    reportFor(full),
    reportFor("<h1>Welcome</h1>", "http://" + host + "/"),
    reportFor(full.replace("<head>", '<head><meta name="robots" content="noindex">')),
    reportFor("<p>Water extraction, fire damage, storm repair, sewage cleanup, mold, biohazard, contents restoration.</p>"),
  ]) {
    assert.ok(report.fixes.every(step => step.doneWhen));
    report.url += "?customer=private#contact";
    const { filename, bytes } = await createActionPlan(report, false, logo);
    assert.doesNotMatch(filename, /customer|private|#|\?/);
    assert.ok(filename.length < 130);
    const pdf = await PDFDocument.load(bytes);
    assert.doesNotMatch(pdf.getTitle(), /customer|private|#|\?/);
    assert.equal(pdf.getPageCount(), 3);
  }
  await assert.rejects(createActionPlan({ ...sampleAuditReport, score: null }, false, logo), /print layout/);
});

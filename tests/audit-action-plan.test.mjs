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

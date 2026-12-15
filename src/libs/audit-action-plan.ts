import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFPage } from "pdf-lib";
import { encode } from "uqr";
import client from "../data/client.json";
import { reviewPhone, reviewTel, reviewUrl } from "../data/audit-contact";
import type { AuditReport } from "../scripts/website-audit";
import type { Assignment } from "../scripts/audit-plan";

// A portable, selectable-text handout. Optional edits go only in the local
// form fields. All links are fixed R&R contacts.
const navy = rgb(7/255, 26/255, 66/255);
const blue = rgb(11/255, 74/255, 162/255);
const cyan = rgb(74/255, 218/255, 231/255);
const gold = rgb(239/255, 180/255, 63/255);
const body = rgb(55/255, 74/255, 101/255);
const line = rgb(206/255, 221/255, 235/255);
const paper = rgb(240/255, 245/255, 250/255);
const green = rgb(10/255, 99/255, 78/255);
const white = rgb(1, 1, 1);
const W = 612, H = 792, left = 38, right = W - left, width = right - left;

export async function createActionPlan(report: AuditReport, sample: boolean, artwork: string | ArrayBuffer, edits: readonly Assignment[] = []) {
  const host = sample ? "example.test" : new URL(report.url).hostname;
  const search = report.checks.filter(check => check.category === "search-technical");
  const service = report.checks.filter(check => check.category !== "search-technical");
  if (report.pages.length !== 1 || report.pages[0].status !== "checked" || report.score === null ||
      report.categories.length !== 4 || service.length !== 7 || search.length !== 5 || report.fixes.length !== 3 ||
      report.checks.some(check => check.evidence.length !== 1 || check.status === "unknown")) {
    throw new Error("Use the print layout for this report.");
  }
  const doc = await PDFDocument.create();
  const [regular, bold, logo] = await Promise.all([
    doc.embedFont(StandardFonts.Helvetica), doc.embedFont(StandardFonts.HelveticaBold), doc.embedPng(artwork),
  ]);
  doc.setTitle((sample ? "Sample homepage plan" : "Homepage action plan") + " | " + host);
  doc.setAuthor(client.name);
  doc.setCreator("R&R Marketing");
  doc.setLanguage("en-US");
  const date = sample ? "Fictional example" : new Date(report.generatedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const phone = "Call " + reviewPhone;
  const code = encode(reviewUrl, { ecc: "M", border: 4 }).data;

  function section(number: number) {
    const page = doc.addPage([W, H]);
    const rect = (x: number, top: number, w: number, h: number, color = line) =>
      page.drawRectangle({ x, y: H - top - h, width: w, height: h, color });
    const text = (value: string, x: number, baseline: number, size: number, color = navy, font = regular) =>
      page.drawText(value, { x, y: H - baseline, size, color, font });
    const atRight = (value: string, baseline: number, size: number, color = body, font = regular) =>
      text(value, right - font.widthOfTextAtSize(value, size), baseline, size, color, font);

    // Honor actual font metrics, including the full 253-character domain.
    const lines = (value: string, max: number, size: number, font = regular) => {
      const rows: string[] = [];
      let row = "";
      for (const word of value.trim().split(/\s+/)) {
        const next = row ? row + " " + word : word;
        if (font.widthOfTextAtSize(next, size) <= max) { row = next; continue; }
        if (row) rows.push(row);
        row = "";
        for (const char of word) {
          if (font.widthOfTextAtSize(row + char, size) > max) { rows.push(row); row = ""; }
          row += char;
        }
      }
      if (row) rows.push(row);
      return rows;
    };

    const hosts = lines(host, 350, 11, bold);
    const hostSize = hosts.length > 2 ? 8.5 : 11;
    const hostLines = lines(host, 350, hostSize, bold);
    page.drawImage(logo, { x: left - 4, y: H - 69, width: 158, height: 158 / 3 });
    hostLines.forEach((part, i) => atRight(part, 43 - (hostLines.length - i - 1) * 10, hostSize, navy, bold));
    atRight(date, 58, 9.5, blue, bold);
    rect(left, 75, width, 1.3, blue);

    rect(left, 746, width, .8);
    text("R&R Marketing", left, 765, 9.5, navy, bold);
    text(client.domain, left + 84, 765, 9, blue);
    link(page, left + 82, 752, 174, 20, "https://" + client.domain + "/");
    text(reviewPhone, 359, 765, 9.5, blue, bold);
    link(page, 354, 752, 87, 20, reviewTel);
    atRight("Page " + number + " of 3", 765, 9.5);
    return { page, rect, text, atRight, lines };
  }

  function link(page: PDFPage, x: number, top: number, w: number, h: number, target: string) {
    const action = doc.context.obj({ Type: "Action", S: "URI", URI: PDFString.of(target) });
    const annotation = doc.context.obj({
      Type: "Annot", Subtype: "Link", Rect: [x, H - top - h, x + w, H - top],
      Border: [0, 0, 0], A: action, H: PDFName.of("I"),
    });
    page.node.addAnnot(doc.context.register(annotation));
  }

  // Page one is designed to stand on its own when handed to a contractor.
  const { page, text, rect, lines, atRight } = section(1);
  text(sample ? "Sample homepage action plan" : "Your homepage action plan", left, 112, 26, navy, bold);
  text("Write down who’s handling each step and when it’s due. Check the work before you mark it done.", left, 132, 11.5, body);
  rect(left, 150, 141, 90, navy);
  text("Homepage score", left + 14, 171, 11, cyan, bold);
  const scoreText = String(report.score);
  text(scoreText, left + 13, 220, 41, white, bold);
  text("/ 100", left + 19 + bold.widthOfTextAtSize(scoreText, 41), 219, 13, white);
  rect(left + 141, 150, width - 141, 90, paper);
  report.categories.forEach((category, i) => {
    const x = left + 156 + (i % 2) * 190, top = 171 + Math.floor(i / 2) * 40;
    const score = category.score ?? 0;
    text(category.label, x, top, 10.5, navy, bold);
    text(String(score), x + 164 - bold.widthOfTextAtSize(String(score), 11), top, 11, blue, bold);
    rect(x, top + 8, 164, 3);
    rect(x, top + 8, 164 * score / 100, 3, blue);
  });
  text("Your next three steps", left, 272, 17, navy, bold);
  atRight("See all 12 checks on pages 2 and 3", 271, 9.5);
  const tasks = doc.getForm();
  for (const [i, fix] of report.fixes.entries()) {
    const top = 285 + i * 110;
    const x = left + 47;
    rect(left, top, width, .8);
    text("0" + (i + 1), left, top + 28, 21, blue, bold);
    text(fix.title, x, top + 24, 13.5, navy, bold);
    let y = top + 42;
    const row = (value: string, color: typeof navy, size: number, indent = 0) => {
      for (const part of lines(value, right - x - indent, size)) {
        text(part, x + indent, y, size, color);
        y += size + 3;
      }
    };
    row(fix.action, body, 10.7);
    y += 3;
    text(fix.doneWhen ? "You’re done when" : "Why it matters", x, y, 9.8, green, bold);
    row(fix.doneWhen ? fix.doneWhen.charAt(0).toLowerCase() + fix.doneWhen.slice(1) : fix.why, navy, 10.1, 90);
    if (y > top + 86) throw new Error("Step exceeds the print area");

    // These are ordinary local PDF fields, with no submit button or scripts.
    // The rules also leave space to write by hand on a monochrome printout.
    const key = "Step " + (i + 1) + " ";
    const field = async (name: string, labelX: number, fieldX: number, length: number, max: number, value = "") => {
      const input = tasks.createTextField(key + name);
      input.acroField.dict.set(PDFName.of("TU"), PDFString.of(key + name.toLowerCase()));
      text(name, labelX, top + 97, 9.5, body, bold);
      input.setMaxLength(max);
      input.addToPage(page, { x: fieldX, y: H - top - 100, width: length, height: 16,
        backgroundColor: paper, borderWidth: 0, textColor: navy, font: regular });
      const content = value.trim().slice(0, max);
      let size = 9.5;
      if (content) {
        input.setText(content);
        try {
          size = Math.min(size, (length - 6) / regular.widthOfTextAtSize(content, 1));
        } catch {
          // Helvetica does not cover every name. Keep the actual Unicode
          // value editable, and paint only its appearance with browser fonts.
          const canvas = document.createElement("canvas");
          canvas.width = length * 4;
          canvas.height = 64;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("No text renderer");
          ctx.fillStyle = "#f0f5fa";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.font = "38px sans-serif";
          ctx.fillStyle = "#071a42";
          ctx.fillText(content, 9, 45, canvas.width - 18);
          input.setFontSize(size);
          input.setImage(await doc.embedPng(canvas.toDataURL("image/png")));
          rect(fieldX, top + 100, length, .65, body);
          return;
        }
      }
      input.setFontSize(size);
      rect(fieldX, top + 100, length, .65, body);
    };
    await field("Assigned to", x, x + 61, 175, 30, edits[i]?.owner);
    await field("Due date", x + 254, x + 305, 98, 15, edits[i]?.due);
    const completed = tasks.createCheckBox(key + "Done");
    completed.acroField.dict.set(PDFName.of("TU"), PDFString.of(key + "complete"));
    completed.addToPage(page, { x: right - 52, y: H - top - 99, width: 12, height: 12,
      borderColor: body, borderWidth: .8, backgroundColor: white, textColor: blue });
    if (edits[i]?.done) completed.check();
    text("Done", right - 31, top + 97, 9.5, body, bold);
  }

  rect(left, 621, width, 109, navy);
  text("Want Matt’s take on your website?", left + 17, 648, 17, white, bold);
  text("R&R founder Matt Pugh will email you the first change he’d make.", left + 17, 667, 10.7, white);
  rect(left + 17, 680, 160, 32, gold);
  text("Request a free review", left + 34, 700, 11.5, navy, bold);
  link(page, left + 17, 680, 160, 32, reviewUrl);
  text(phone, left + 197, 700, 11, white, bold);
  link(page, left + 194, 680, 121, 32, reviewTel);
  const qrWidth = 84, qrX = right - qrWidth - 13, qrTop = 633;
  const unit = qrWidth / code.length;
  rect(qrX, qrTop, qrWidth, qrWidth, white);
  code.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      if (!row[x]) { x++; continue; }
      const start = x;
      while (row[x]) x++;
      rect(qrX + start * unit, qrTop + y * unit, (x - start) * unit + .04, unit + .04, navy);
    }
  });
  link(page, qrX, qrTop, qrWidth, qrWidth, reviewUrl);

  function findings(number: number, heading: string, subtitle: string, checks: AuditReport["checks"]) {
    const { page, text, rect, lines, atRight } = section(number);
    text(heading, left, 112, 23, navy, bold);
    text(subtitle, left, 134, 11.5, body);
    let y = 155;
    for (const check of checks) {
      rect(left, y, width, .7);
      y += 19;
      text(check.label, left, y, 12.5, navy, bold);
      const passed = check.status === "pass";
      atRight(passed ? "Passed" : "Check this", y, 10, passed ? green : blue, bold);
      y += 16;
      for (const [key, value] of [["What we saw", check.evidence[0].text], ["Next step", check.recommendation]]) {
        text(key, left, y, 9.7, blue, bold);
        for (const part of lines(value, width - 62, 10.2)) {
          text(part, left + 62, y, 10.2, body);
          y += 12.6;
        }
        y += 2;
      }
      y += 6;
    }
    if (number === 3) {
      y += 8;
      rect(left, y, width, 1.3, blue);
      y += 23;
      text("How we scored this homepage", left, y, 13, navy, bold);
      y += 17;
      for (const limitation of report.limitations) {
        for (const part of lines(limitation, width, 9.6)) {
          text(part, left, y, 9.6, body);
          y += 12;
        }
        y += 3;
      }
    }
    if (number === 3 && y < 691) {
      rect(left, 697, width, 34, paper);
      text("Want help deciding what to change first?", left + 12, 718, 11.5, navy, bold);
      text("Ask Matt for a free review", right - 150, 718, 11, blue, bold);
      link(page, right - 161, 697, 161, 34, reviewUrl);
    }
    if (y > 748) throw new Error("Findings exceed the print area");
  }
  findings(2, "Can a homeowner reach your crew?", "Can they tell what you fix, where you work and who to call?", service);
  findings(3, "What can search engines read?", "Share this page with the person who looks after your website.", search);
  const filename = "RR-homepage-plan-" + (sample ? "sample" : host.replace(/[^a-z0-9.-]/gi, "-").slice(0, 100)) + ".pdf";
  return { filename, bytes: new Uint8Array(await doc.save()) };
}

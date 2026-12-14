import { analyzeHomepage, inspectHtml } from '../../netlify/functions/lib/audit/analyze.mjs';

// Build the example from a fixed fictional homepage using the same checks as
// a URL scan. No submitted site, network request or invented score is involved.
const facts = inspectHtml(`<!doctype html>
<html lang="en"><head>
  <title>Example Restoration | Water damage cleanup</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head><body>
  <h1>Water damage cleanup</h1>
  <p>Our team provides water extraction, structural drying and flood cleanup.</p>
  <p>Call (555) 555-0123 for help 24/7.</p>
  <a href="/contact/">Contact our team</a>
  <a href="/about/">About us</a>
  <p>Our technicians are IICRC certified.</p>
</body></html>`);

export const sampleAuditReport = analyzeHomepage({
  status: 'checked', url: 'https://example.test/', facts,
}, '');

---
title: "How to Choose a Website Builder for a Restoration Company"
description: "Compare restoration website builders with practical checks for domain access, content exports, mobile calls and forms, and URL migration handoffs."
author: Matt Pugh
date: 2026-12-07T19:32:50.417Z
image: src/assets/images/blog/restoration-company-website-builder.png
imageAlt: A wall-mounted monitor and a phone show desktop and mobile layouts of the same website
tags:
  - post
---

A restoration company choosing a website builder should test four things before signing: who controls the domain, what can be exported, whether customers can call and submit a form on a phone, and who will move existing URLs safely. Ask each provider to demonstrate those capabilities on a working site and put the handoff responsibilities in writing.

The checklist below works whether you plan to build the site yourself or hire a contractor. Save the answers alongside the proposal so the person responsible for the next website has a usable record.

## 1. Confirm what your company controls

Ask the provider to list every account needed to operate the website, who owns it, and who can access it. Include the domain registrar, DNS, hosting, website platform, forms and any connected services. Your company should know how to regain access if a contractor leaves.

- **Domain registration:** Identify the registrar, the account holder, renewal contact and payment owner. Have an authorized company representative sign in and confirm the domain is visible in the account.
- **DNS access:** Identify the account where DNS records are managed and the person authorized to make changes. Record the current records before any move, including records used for email.
- **Administrator access:** Confirm that the business has its own administrator account and that recovery details go to someone the business controls.
- **Transfer process:** Ask what happens if you change providers. ICANN explains that [an authorization code is required to transfer a domain between registrars](https://www.icann.org/resources/pages/auth-2013-05-03-en). Ask who can obtain it and whether any transfer restrictions apply to your domain.

**Acceptance test:** A company representative signs in to the registrar and DNS accounts, identifies the domain and confirms recovery access. Record the account owner and handoff contact in a secure company-controlled location.

## 2. Test what you can export

“Your content belongs to you” is a starting point. Ask the provider to show you what you can actually take with you, in what format, and what would need to be rebuilt. Request a sample export before committing.

Use WordPress as an example of why the details matter. Its [content export can move pages, posts and other records](https://wordpress.org/documentation/article/tools-export-screen/), but [the WXR file itself does not contain site configuration or attachment files](https://developer.wordpress.org/cli/commands/export/). Other builders have their own limits, so ask for a demonstration on the proposed platform.

Request a handoff inventory covering:

- Page and post text, titles, URLs and metadata.
- Original images and other media files, with permission to reuse them.
- Form fields, recipient addresses and notification rules.
- Templates, design files, custom code and licenses, with a note on what can be transferred.
- A current backup and written restoration instructions.

**Acceptance test:** Ask an authorized person to export a sample page and its image, then open the files or import them into a suitable test environment. Note anything missing and get an estimate for replacing it before you sign.

## 3. Check the mobile call and contact paths

A restoration customer may be trying to reach your team from a phone. Open a proposed or comparable site on an actual phone and follow the same path a customer would.

Google describes [responsive design as using the same HTML and URL across devices while adapting the display](https://developers.google.com/search/docs/crawling-indexing/mobile/mobile-sites-mobile-first-indexing). That is useful background, but your decision should also depend on what happens when someone tries to contact you.

1. **Place a test call.** Tap the phone number from the home page and a representative service page. Confirm the dialer displays the intended number and, with the receiving team ready, complete a test call. An HTML [`tel:` link can start a call action, but behavior depends on the device and available software](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/a).
2. **Complete a test form.** On a phone, enter a clearly marked test inquiry. Check required fields, error messages and the confirmation message. Ask the intended recipient to confirm that the inquiry arrived with the expected details.
3. **Check the labels.** Each field should have a clear label. For an explicitly associated HTML label, [the label’s `for` value must match the input’s `id`](https://www.w3.org/WAI/tutorials/forms/labels/). Ask the builder how they check this and whether the form can be used with a keyboard and assistive technology.
4. **Check the handoff.** Identify who receives calls and form notices, who covers absences and how a failed delivery gets reported. Keep the test inquiry out of normal customer follow-up.

If measurement is part of the proposal, ask the provider to show what each event means. Google Analytics documents [a form start as the first interaction with a form in a session and a form submit as a submission](https://support.google.com/analytics/answer/9216061?hl=en). A recorded submission still deserves a delivery check with the receiving team. Discuss any changes to measurement separately with whoever owns those settings.

**Acceptance test:** The right phone number opens, a marked form inquiry reaches its intended recipient, and the provider records the date, device and result.

## 4. Compare a working page on a phone

Ask each provider for a real page that uses the proposed platform and has comparable features, such as a contact form, service imagery and a mobile call button. Use the phone yourself. Check whether text is readable, controls respond and the page stays steady as it loads.

For a shared vocabulary, [Core Web Vitals cover loading with LCP, responsiveness with INP and visual stability with CLS](https://web.dev/articles/vitals). Ask the provider to explain the results and any limitations, then show the page in use.

When reviewing PageSpeed Insights, [Lighthouse results are simulated, while Chrome user-experience data covers the previous 28 days and may fall back to origin-level data when a URL lacks enough data](https://developers.google.com/speed/docs/insights/v5/about). Record whether the report describes the exact page or the broader origin. A new or low-traffic page may not have enough page-level field data.

For implementation ideas after you have chosen a platform, see our [guide to high-performance restoration websites](/resources/high-performance-restoration-websites-boost-your-google-page-speed/).

**Acceptance test:** Both parties review the same representative page and document any issues the provider agrees to address before launch.

## 5. Plan the move before replacing the old site

A good-looking replacement can still leave callers and search visitors at dead ends if nobody owns the migration. Before work begins, request a list of existing URLs and a proposed destination for each one. Include service pages, location pages, articles and any other pages your team knows customers use.

For changed URLs, Google recommends [permanent server-side redirects from old URLs to their mapped new destinations where technically possible](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). A service page should generally lead to its relevant replacement, with exceptions reviewed and recorded.

The written handoff should name:

- **The inventory owner:** Who produces and reviews the old URL list.
- **The mapping owner:** Who matches each old URL to its destination and approves exceptions.
- **The implementation owner:** Who adds redirects and who can access the system where they live.
- **The launch checker:** Who tests representative old URLs, confirms the destination and checks the contact paths after launch.
- **The follow-up owner:** Who monitors reported broken links and resolves them after handoff.

Google also advises teams to [check that new canonical tags use the new URLs and update temporary staging `noindex` rules that block intended production pages](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes). Add those checks to the launch handoff and name the person responsible.

**Acceptance test:** Review the URL map before launch. After launch, test the agreed old URLs and record the destination, result, owner and any open fix. Keep the map and redirect access with the company.

## Make the decision with evidence

Put each candidate through the same checklist. A practical comparison can use four columns: capability, demonstration result, responsible owner and unresolved question. Treat a missing demonstration or unnamed handoff owner as an open item to resolve before signing.

If you want help planning the build and handoff, review our [restoration website design services](/services/web-design/). If you also need to understand how inquiries move through your intake process, explore [lead tracking](/services/lead-tracking/).

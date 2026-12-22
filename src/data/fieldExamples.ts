// Original examples for dispatch and marketing reviews. These are illustrations,
// never client results. Keep each pairing specific to both the job and the channel.
interface Example {
  question: string;
  situation: string;
  action: string;
  measure: string;
}

function example(question: string, situation: string, action: string, measure: string): Example {
  return { question, situation, action, measure };
}

export const fieldExamples: Record<string, Record<string, Example>> = {
  "water-damage-restoration": {
    seo: example(
      "Which page should answer a flooded basement search?",
      "A homeowner looking for standing water removal lands on a page about repairing leaky pipes. The plumber may already have stopped the leak. The owner still needs a crew to extract the water.",
      "Check which page Google showed for basement flooding queries. Put extraction, drying, the towns served and the dispatch number together. Link from a local project that shows what the crew actually handled.",
      "Compare calls for extraction with plumbing-only requests from that page. Check the job ZIP code before crediting a new market."
    ),
    ppc: example(
      "Should you block searches that mention a plumber?",
      "Compare “plumber fixed burst pipe, need basement dried” with “plumber to fix a pipe.” The first caller may be ready for a drying crew. The second needs a repair.",
      "Read the full searches in Google Ads. Compare them with dispatch notes before excluding a repair phrase. Send extraction searches to a page with your actual response area and a working phone link.",
      "Review spend, qualified calls and booked drying jobs by town. Keep Local Services Ads charges separate from Search clicks so a credit or repeat call doesn’t distort the comparison."
    ),
    "lead-tracking": example(
      "Did a second phone call bring in another loss?",
      "An owner calls about a supply line break. A plumber calls five minutes later about the same basement. An equipment pickup generates a third call.",
      "Give the loss one reference number. Save the original source, note the plumber’s introduction and attach the pickup as service activity. Record separately authorized reconstruction under a linked job number.",
      "Count one new loss, then total the distinct jobs won from it. Report the plumber’s contribution separately to avoid giving two channels full credit."
    ),
    "web-design": example(
      "Can someone reach dispatch with one hand?",
      "A visitor lands directly on the water removal page from a phone. A large gallery pushes the towns covered and the number to call below the first screen.",
      "Open the page on a cellular connection. Put the service, response hours and a tap-to-call dispatch number above the gallery. Give nonurgent estimate requests a separate path.",
      "Test the number on a phone and trace an agreed test call to its destination. Compare answered extraction calls with phone taps from that page."
    ),
    "reputation-management": example(
      "When should the crew ask about a drying job?",
      "The emergency visit ends on Monday. The equipment leaves on Thursday, and a different contractor handles repairs. A review request on Monday would reach someone still waiting for the next visit.",
      "Choose a consistent closeout point for your part of the work. Ask for honest feedback on communication, access and pickup. Keep the cause of the loss and insurance details out of replies.",
      "Compare completed drying jobs with invitations sent. Read comments about missed arrival windows and assign someone to address repeat concerns."
    ),
    "social-media-marketing": example(
      "What makes an equipment photo useful?",
      "A row of fans gives a property manager little to pass on to a tenant. A caption about the next visit can answer a real scheduling question.",
      "Use an approved, unidentifiable photo. Explain who arranges access for the next check, how the team communicates a change and whom to call about pickup. Avoid predicting a universal drying time.",
      "Tag the link to the water service page. Ask dispatch which management companies shared it or called about a new loss."
    ),
    "social-media-advertising": example(
      "Can a local ad start a property manager conversation?",
      "A building manager wants a contact on file before the next pipe break. An emergency dispatch ad offers little reason to respond today.",
      "Test an invitation to review after-hours water response with the person who manages the building. Give active losses a phone route and vendor inquiries a separate request form.",
      "Count conversations with managers of buildings you can reach. Track new vendor approvals and later dispatches separately from the cost of each form."
    ),
    retargeting: example(
      "Is a return ad useful after a water emergency?",
      "Someone who needed immediate extraction may already have a crew on site by the time an ad appears. A facilities director comparing response agreements has a different timeline.",
      "Keep urgent dispatch traffic out of this test. Where consent and platform rules allow, offer a commercial coverage sheet to people evaluating vendor plans. Exclude existing inquiries.",
      "Compare new vendor conversations against a group that saw no reminder. Keep calls about equipment already on site out of the lead count."
    ),
  },
  "fire-damage-restoration": {
    seo: example(
      "Do board-up and smoke cleanup need different answers?",
      "An owner searching for help securing a damaged storefront needs an immediate contact. A later search about odor may come from a tenant trying to understand the cleanup scope.",
      "Review which queries reach your fire page. Give each service a clear heading, coverage details and a contact path. Show who handles contents and reconstruction if another firm takes over.",
      "Match calls to board-up, smoke, contents or repair work. Look for searches bringing people to a service you don’t offer."
    ),
    ppc: example(
      "Should the same ad run for every stage of a fire loss?",
      "Your crew can take overnight board-up calls, but your estimator schedules smoke and contents visits during business hours. One message about immediate availability sets the wrong expectation.",
      "Group searches by service and match each ad to the hours that team can respond. Send urgent calls to dispatch and estimate requests to a staffed queue.",
      "Compare answered calls and authorizations by shift. Review missed board-up calls before extending the ad schedule."
    ),
    "lead-tracking": example(
      "Who gets credit when a board-up becomes a rebuild?",
      "An after-hours search produces a board-up. The property manager calls back the next week about cleaning and later invites a reconstruction bid.",
      "Keep the original source on the loss record. Create separate entries for each scope, with the date approved, amount and status. A bid stays open until someone authorizes it.",
      "Report the first response separately from later work. Add gross profit only for settled scopes and show which estimates remain open."
    ),
    "web-design": example(
      "Where should the first call go after a fire?",
      "A shop owner needs to secure a broken entrance tonight. Another owner is comparing estimates for smoke cleanup next week. A single form labeled “Start a project” makes both wait.",
      "Put the staffed board-up number and service area first if your crew handles that work. Give smoke and contents inquiries a separate appointment link. Explain who calls back and when.",
      "Test both routes from a phone. Check whether urgent calls reach dispatch and scheduled requests reach the estimator without a transfer."
    ),
    "reputation-management": example(
      "How do you reply to a concern about missing contents?",
      "A reviewer asks what happened to a particular item after a fire. A public answer could reveal where the family lives or what the crew removed.",
      "Acknowledge the concern and give a direct contact for a private inventory review. Have the project lead check the handoff record before responding further.",
      "Track who owns each follow-up and when the customer heard back. Bring repeated questions about item tracking to the contents team."
    ),
    "social-media-marketing": example(
      "What can you show without publishing a family’s loss?",
      "A contents team wants to explain pack-out work. Photos taken inside a home may show family names, valuables or recognizable rooms.",
      "Stage a demonstration with an empty carton and a sample inventory tag at your facility. Show the handoff, explain who answers inventory questions and link to the contents page.",
      "Ask the team which questions the demonstration resolved and record new contents estimates that mention it."
    ),
    "social-media-advertising": example(
      "Which fire services fit a planned campaign?",
      "A local restaurant group is reviewing vendors for smoke and odor work. It can evaluate a contractor before any incident occurs.",
      "Offer managers a walkthrough of your commercial response plan. Describe the work available, use neutral imagery and avoid language that suggests the viewer has suffered a loss.",
      "Separate introductions to decision-makers from general interest. Compare the cost of a completed walkthrough with the proposals that followed."
    ),
    retargeting: example(
      "When should you skip a fire cleanup reminder?",
      "An ad about a recent house fire can feel intrusive on a shared device. A visit to an emergency page gives little reason to assume someone is still choosing a contractor.",
      "Leave incident pages and loss forms out of personalized campaigns. Consider a general vendor comparison for eligible commercial audiences only after checking consent and platform restrictions.",
      "Use a separate business inquiry path. Review vendor requests, opt-outs and complaints before deciding whether the campaign belongs in the budget."
    ),
  },
  "mold-remediation": {
    seo: example(
      "Are people looking for testing or removal?",
      "Searches for a mold inspector bring callers to a remediation contractor. Some have a written scope already. Others want sampling or an assessment the company doesn’t provide.",
      "Explain which work the company performs, which documents it can review and when another professional may be involved. Link a clearly labeled estimate request to the remediation section.",
      "Separate testing-only requests from visits for removal. Check which landing pages brought in estimates your team could actually prepare."
    ),
    ppc: example(
      "Should a mold campaign pay for test kit searches?",
      "A shopper looking for a home test kit and a manager with an existing assessment can both search for mold testing. Only one may be ready to hire a remediation crew.",
      "Look for shopping terms in the search report. Exclude specific product searches after checking outcomes. Keep a path for people with a report who want a removal quote.",
      "Compare spend with attended site visits and accepted remediation scopes. Record referral-only calls separately."
    ),
    "lead-tracking": example(
      "Where do estimates stall after an assessment?",
      "A landlord calls before the assessment is ready. Two weeks later a tenant submits a form about the same unit. Counting each inquiry as a new opportunity hides the delay.",
      "Connect both contacts to the same property issue in the private job system. Mark who can approve the scope, what is outstanding and the agreed follow-up date.",
      "Measure days from first inquiry to estimate and from estimate to authorization. Keep pending reports separate from declined work."
    ),
    "web-design": example(
      "Can a landlord request the right kind of visit?",
      "A page promises help with mold but never says whether the company tests, removes material or handles repairs. The only button says “Book now.”",
      "Show the services available and what a visit covers. Give owners with an existing assessment a direct estimate path. Arrange any document exchange privately after contact.",
      "Try both paths on a phone. Ask the estimator how many inquiries required another call just to identify the service."
    ),
    "reputation-management": example(
      "What belongs in a public reply about a rental unit?",
      "A resident questions a project outcome online. The response could disclose a tenant’s address, health concerns or communications with a landlord.",
      "Give a short acknowledgment and a private contact for the project manager. Ask all eligible customers for feedback using the same process, including those who raised concerns.",
      "Track unresolved questions about scope and handoff. Use repeated themes to improve the closeout notes customers receive."
    ),
    "social-media-marketing": example(
      "What could a landlord learn from a sample scope?",
      "Property managers often need to brief someone else before approving a quote. A photo of a finished wall alone leaves the work behind it unclear.",
      "Build a sample estimate with fictional details. Highlight what the crew proposes, any exclusions and who handles repairs. Link the post to the estimate process.",
      "Ask which managers requested a walkthrough after reading the example. Note any remaining questions about the boundary between removal and repair."
    ),
    "social-media-advertising": example(
      "Which offer attracts a building owner ready to act?",
      "A general awareness ad can draw questions about symptoms or testing. Your crew wants conversations about planned remediation in buildings it serves.",
      "Use a neutral property maintenance example. Offer to review a project scope, state the service area and avoid suggesting the viewer has a medical condition or a mold problem.",
      "Compare scheduled scope reviews with signed projects. Check which ad produced assessment-only requests before increasing spend."
    ),
    retargeting: example(
      "Should a mold inquiry put someone in an ad audience?",
      "A contact form may include personal concerns or information about a tenant. Those details have no place in an advertising audience.",
      "Keep private forms and health-related pages out of targeting. For eligible business visitors comparing vendors, consider a general guide to qualifications and scope review. Use a contextual placement if eligibility is unclear.",
      "Compare new, qualified requests with an unexposed group. Exclude people already in an active estimate conversation."
    ),
  },
  "commercial-restoration": {
    seo: example(
      "Would a facilities director find the right building experience?",
      "A warehouse operator searches for commercial water cleanup and reaches a page full of basement photos. The operator needs to know how a crew will handle access around a working loading dock.",
      "Publish an approved example that explains the building type, operating constraints and handoff to facilities staff. Link it from the commercial service page with the markets you cover.",
      "Review calls by building use and service area. Separate new vendor evaluations from urgent losses when comparing organic results."
    ),
    ppc: example(
      "Should a bid invitation share a budget with emergency calls?",
      "An office manager needs water removed tonight. A portfolio manager wants proposals for next year’s vendor list. Both might search for a commercial restoration company.",
      "Split urgent response terms from planned vendor searches. Route the first to staffed dispatch and the second to someone who can answer procurement questions.",
      "Compare cost per dispatch for immediate work and cost per qualified bid invitation for future work. Give the bids enough time to mature."
    ),
    "lead-tracking": example(
      "How many opportunities came from one property group?",
      "A regional manager signs a vendor agreement. Two buildings then request service in the same month. The original introduction and each work order tell different parts of the story.",
      "Keep one account record with a location and job number for each site. Save the source of the first introduction and the separate trigger for each dispatch.",
      "Report new accounts, activated locations and authorized jobs separately. Count revenue once at the job level and roll it up to the account."
    ),
    "web-design": example(
      "Can procurement evaluate you without calling dispatch?",
      "A purchasing team needs your service radius, relevant building experience and a contact for vendor paperwork. An emergency phone number alone leaves them guessing.",
      "Add a vendor section with a site visit request, an approved project and a named role for documentation. Keep urgent response visible beside it. Exchange sensitive documents privately.",
      "Test both a vendor request and an urgent phone path. Confirm the business development team can identify the building type and follow-up owner."
    ),
    "reputation-management": example(
      "Who can speak for a multi-tenant building?",
      "A tenant, the building engineer and a regional manager saw different parts of the same job. Permission to enter the site does not establish permission to publish its name.",
      "Ask for honest feedback from actual contacts under a consistent policy. Get separate approval before using a building name, company logo or quote in a case study.",
      "Record which project references are cleared for publication, their scope and the contact responsible for future updates."
    ),
    "social-media-marketing": example(
      "What would an engineer forward to a regional manager?",
      "A project finished while part of a facility stayed open. A photo of a truck outside the building says little about how the teams coordinated access.",
      "With permission, share the sequence of shift updates, handoffs and reopening decisions. Leave floor plans, security details and tenant names out. Link to the relevant project.",
      "Track introductions to other sites in the portfolio and invitations to present a response plan. Ask which example led to the conversation."
    ),
    "social-media-advertising": example(
      "Which ad leads to a useful vendor meeting?",
      "A general cleanup promotion draws residential requests. The sales team has capacity for walkthroughs with managers of warehouses inside its response area.",
      "Offer a warehouse response planning meeting. State who should attend, which markets qualify and what the manager will take back to the team.",
      "Compare the cost of attended meetings with the number that progress to a bid list. Keep cancellations and existing customers visible."
    ),
    retargeting: example(
      "Did a reminder create another vendor opportunity?",
      "A facilities director sees an ad after reading a case study. A colleague submits the bid invitation. Crediting the ad for every returning visitor overstates what you know.",
      "Where the audience is eligible and large enough, set aside comparable accounts without reminders. Agree on the test dates and one outcome before launch.",
      "Compare qualified bid invitations per account in both groups. Keep related buildings together and label a result inconclusive when too few accounts respond."
    ),
  },
  "roof-damage-restoration": {
    seo: example(
      "Is the search about a temporary cover or a permanent repair?",
      "A homeowner with an active leak needs a reachable contact. Someone who already has a tarp may want an inspection and written repair options.",
      "Check the landing page for leak, tarp and inspection searches. Name the services your team performs and link to a local job showing what happened between the initial visit and repair.",
      "Compare requests for temporary protection with completed inspections. Check how many repair estimates came from each search entry page."
    ),
    ppc: example(
      "Which searches belong in a roof damage campaign?",
      "A search for roof tarps may come from a shopper buying materials. A search for someone to tarp a leaking roof points to a different job.",
      "Review the terms behind retail inquiries. Exclude confirmed supply-only phrases, keep installation requests eligible and send each town to the team covering it.",
      "Track cost per attended inspection and accepted repair. Check temporary jobs separately before cutting a campaign that also produces later work."
    ),
    "lead-tracking": example(
      "Was the repair a new lead or a follow-up?",
      "One storm call results in a temporary cover. An estimator returns a week later, and the owner approves a repair next month.",
      "Tie both work orders to the original lead. Record the inspection date, proposal date and approval date. Leave the repair value out of sold work while the owner is deciding.",
      "Compare temporary visits that lead to repair estimates with estimates that become signed jobs. Revisit the original storm group once bids close."
    ),
    "web-design": example(
      "Can an owner tell what an inspection includes?",
      "A visitor wants to know whether a roof visit includes a written estimate, a temporary cover or both. An unlabeled photo gallery doesn’t settle the question.",
      "Show a sample inspection handoff with identifying information removed. Explain what the crew documents, what costs extra if applicable and how to request urgent help.",
      "Check the form on a phone. Compare scheduled visits with completed inspections and record cancellations caused by a misunderstanding about scope."
    ),
    "reputation-management": example(
      "What happens when weather moves a repair date?",
      "A client reviews a roof crew after a delay. The work order shows a rescheduled visit, but the owner says no one called.",
      "Verify the contact history privately. Acknowledge the communication concern in public and give the customer one person to reach. Keep the review request independent of the resolution.",
      "Compare scheduling complaints with confirmed notifications. Give the office a list of jobs that still need a revised arrival window."
    ),
    "social-media-marketing": example(
      "What should a before-and-after roof post explain?",
      "Two similar photos can represent a temporary patch or a completed repair. Someone comparing contractors needs to know which work the crew performed.",
      "Label each stage in an approved sequence. Describe the original request, what the estimate covered and what changed on the return visit. Crop out addresses and neighboring property details.",
      "Ask which posts led to inspection requests. Separate questions about materials from requests for your crew to do the work."
    ),
    "social-media-advertising": example(
      "Can your calendar support another inspection offer?",
      "A crew has openings on one side of town. A broad ad brings requests across the county and leaves the estimator driving between distant appointments.",
      "Match the offer to available routes. Name the coverage area, explain how appointments are confirmed and change the promotion as slots fill.",
      "Review cost per completed visit by route alongside travel time and signed repairs. Check missed appointments before expanding the area."
    ),
    retargeting: example(
      "What helps an owner compare two roof estimates?",
      "A visitor has seen your inspection page and is deciding which questions to ask. Repeating the same urgent call message gives them little new information.",
      "For eligible visitors, offer a sample scope with separate lines for temporary work, permanent repair and exclusions. Stop the reminder once a visit is scheduled.",
      "Compare inspection requests from the reminder test with a group left out. Remove existing jobs and requests to check appointment times."
    ),
  },
  "storm-damage-cleanup": {
    seo: example(
      "Which town information needs an update during a surge?",
      "A storm affects three towns. Your site still describes normal coverage while the nearest crew is booked and a neighboring route has openings.",
      "Keep the permanent service page accurate. Add a dated availability note only when dispatch can maintain it. Link to the right contact for each staffed route and remove expired updates.",
      "Compare search visits by town with calls declined for distance or capacity. Record the storm dates before comparing with a quieter month."
    ),
    ppc: example(
      "When should storm ads slow down?",
      "Calls are coming in faster than crews can travel. A low cost per call looks encouraging while the dispatcher is turning away work in the hardest-hit town.",
      "Agree on a capacity signal with dispatch. Review locations and hours when that signal changes. Pause a full route and confirm another crew has space before shifting budget.",
      "Compare cost per accepted job with the share of serviceable calls declined because the schedule was full. Save start and stop times for the review."
    ),
    "lead-tracking": example(
      "How do you compare two storm responses fairly?",
      "Several family members report the same damaged property. A second storm arrives before cleanup from the first one is finished.",
      "Use separate event and property references. Check whether a callback concerns existing work or a new loss. Record when crews were available and when the route filled.",
      "Compare unique losses, dispatches and accepted work during similar response windows. Keep duplicate updates and capacity declines visible in separate columns."
    ),
    "web-design": example(
      "Can dispatch change the message when a route fills?",
      "A banner promises immediate help throughout the county. By lunch, one crew is still accepting calls and the rest have a waiting list.",
      "Give the office one place to update the towns served, time of the last check and next available step. Keep the main phone link visible even when a map fails to load.",
      "Ask a dispatcher to change and remove a sample update before storm season. Check the mobile page for stale messages and conflicting phone routes."
    ),
    "reputation-management": example(
      "How do you answer a complaint about a missed arrival?",
      "A surge changed the route twice. A customer who expected a crew in the morning posts that no one arrived.",
      "Acknowledge the missed communication. Move address and schedule details into a private conversation with a named coordinator. Ask the office to verify the next update with the crew.",
      "Review complaints against promised callback times. Look for the point in the shift when customers stopped receiving updates."
    ),
    "social-media-marketing": example(
      "Will a shared storm update still make sense tomorrow?",
      "A screenshot about crews heading to a town can keep circulating after that route closes. Readers may never see the correction below the original post.",
      "Put the date, time and service area in the update itself. Link to one page the office maintains. Assign someone to revise or retire the post when dispatch changes.",
      "Ask callers where they saw the update. Track requests based on expired information and correct the source that keeps sending them."
    ),
    "social-media-advertising": example(
      "Is the advertised service still available in that town?",
      "A campaign offers debris cleanup across a wide area, but one crew can now take only interior water jobs. The original offer keeps generating requests the office must decline.",
      "Split the message by current service and location. Confirm the destination page matches the ad and set an end time for temporary availability claims.",
      "Compare qualified calls with jobs accepted while each ad was active. Review inquiries that arrived after coverage changed."
    ),
    retargeting: example(
      "Should an emergency ad follow someone into the repair phase?",
      "A homeowner who needed debris removal last week may now be comparing repair timelines. A repeating message about immediate cleanup can be confusing long after the storm.",
      "End temporary response campaigns promptly. Where appropriate, offer a general repair estimate guide to eligible comparison shoppers. Leave emergency intake records out of advertising.",
      "Track new repair appointments separately from calls about previous cleanup. Compare with a group that received no reminder over the same dates."
    ),
  },
  "sewage-cleanup": {
    seo: example(
      "Does your page distinguish a blocked drain from a cleanup?",
      "Someone searching for sewer backup help may need a plumber, a cleanup company or both. A page that uses those services interchangeably can send the call to the wrong team.",
      "State which part of the job you handle and how you coordinate with a plumber. Review the queries that land on the page and answer the most common scope question first.",
      "Compare cleanup inquiries with line repair requests. Check whether the change reduces transfers without losing jobs that need both services."
    ),
    ppc: example(
      "Which drain searches should you keep?",
      "A search for drain cleaning prices rarely describes the same need as a search for basement cleanup after a drain overflow. Both can contain the word “drain.”",
      "Compare the full search terms with the caller’s request. Test narrow exclusions for confirmed repair-only searches and keep a record of the decision.",
      "Check paid cleanup dispatches and the cost of calls referred to plumbers. Revisit the exclusions if qualified basement calls also drop."
    ),
    "lead-tracking": example(
      "Did a plumber refer the job or just confirm the address?",
      "A tenant calls first, then the plumber calls with access details. Another day the plumber introduces the crew before the owner has contacted anyone.",
      "Save the first contact and the referring firm in separate fields. Attach follow-up calls to the same loss and identify who can authorize cleanup.",
      "Compare new jobs directly introduced by partners with jobs where a partner assisted. Count each authorization once in the total."
    ),
    "web-design": example(
      "Can a caller find the cleanup number without describing the loss online?",
      "A tenant needs a person to talk to, while a property manager wants to know who coordinates entry and billing. A long required description can delay both.",
      "Lead with a direct phone option, a plain description of what your team handles and the towns served. Let visitors request a private callback without uploading photos.",
      "Test the path from a small screen. Review abandoned forms and calls transferred because the visitor expected drain repair."
    ),
    "reputation-management": example(
      "Can a review request protect a customer’s privacy?",
      "A detailed invitation about a backup may appear on a shared device. The customer may be comfortable discussing the crew without naming the service.",
      "Use a neutral closeout message that invites honest feedback about the visit. Avoid addresses, unit numbers and the reason for the call in public replies.",
      "Review invitation coverage across completed visits and note concerns about communication or discretion. Resolve individual details privately."
    ),
    "social-media-marketing": example(
      "What can a plumbing partner share with a customer?",
      "A plumber has stopped the source of a backup and wants to explain the next handoff. A graphic loss photo adds little to that conversation.",
      "Create a short post showing who schedules cleanup, who confirms access and how to reach the office. Use a crew photo taken at the shop and link to the coverage page.",
      "Ask new callers whether a plumber shared the post. Track those referrals through accepted visits and keep repeat updates on the original job."
    ),
    "social-media-advertising": example(
      "Would a vendor introduction be more useful than a cleanup ad?",
      "A property management firm is updating its list of emergency contacts. It needs to know who answers after hours and where the cleanup crew can go.",
      "Offer a short vendor briefing to local managers. Use general service language and a private contact path. Avoid personal incident details in targeting and creative.",
      "Track completed briefings, additions to vendor lists and the first job from each account over separate time periods."
    ),
    retargeting: example(
      "Which audience should stay out of the campaign?",
      "An emergency form can disclose a private problem at a specific address. A facilities buyer viewing a general vendor page is making a different decision.",
      "Keep loss descriptions, form submissions and emergency traffic outside the audience. For eligible vendor research, test a general coverage guide after checking consent and policy.",
      "Look for new management contacts and approved vendors. Exclude active loss calls and compare results against a group without reminders."
    ),
  },
  "biohazard-cleanup": {
    seo: example(
      "Can someone confirm coverage without reading graphic details?",
      "A property representative needs a discreet local contact and a clear idea of which requests the company accepts. A sensational headline makes that decision harder.",
      "Use plain service names, accurate response hours and a private phone path. Verify every credential shown and explain which requests need referral before adding a new service term.",
      "Compare local calls your team can take with out-of-scope requests. Use broad categories in reporting and leave incident narratives in the private case file."
    ),
    ppc: example(
      "Which searches come from people ready to hire a cleanup crew?",
      "Paid clicks can come from people shopping for kits, looking for employment or comparing certification classes. None of those requests requires dispatch.",
      "Check the actual queries before excluding hiring, supply and training terms. Match the remaining ads to the specific services and staffed hours the company has confirmed.",
      "Report the cost of a qualified service inquiry and an accepted visit. Keep sensitive descriptions out of campaign names and conversion labels."
    ),
    "lead-tracking": example(
      "What does a marketing report really need to contain?",
      "An intake record may contain names and sensitive circumstances. The person allocating ad spend needs to know whether the call was in scope and whether the crew accepted it.",
      "Use a reference number, source, broad service area and outcome for the marketing review. Keep access instructions, photos and personal details in the restricted operational record.",
      "Count qualified calls and accepted visits by source. Combine very small groups if a report could identify a customer."
    ),
    "web-design": example(
      "How can a visitor request a discreet callback?",
      "A property representative may be on a shared phone. A required incident description or photo upload can stop them from making contact.",
      "Put a direct phone number first. Offer a short callback request with a preferred time and a clear explanation of who will respond. Keep confirmation messages neutral.",
      "Test the callback path with fictional details. Check that confirmation pages, links and analytics labels reveal no information about the incident."
    ),
    "reputation-management": example(
      "Can a reply acknowledge a concern without confirming a visit?",
      "A public review names a property and describes a sensitive event. Repeating the details in a company response could connect someone else to the incident.",
      "Thank the writer for raising the concern and offer a private office contact. Avoid confirming customer status, dates, names or the nature of any work.",
      "Track response time and private follow-up completion. Review sample replies for identifying details before publishing."
    ),
    "social-media-marketing": example(
      "How can a team demonstrate discretion before the call?",
      "Showing a real scene may identify a person even when faces are hidden. A manager evaluating vendors still needs to understand how a sensitive request is handled.",
      "Introduce the intake coordinator in a staged office setting. Explain the callback process using a fictional request. Keep real records, screens and site details out of frame.",
      "Record introductions to facilities teams and questions about the intake process. Never use public comments to collect incident information."
    ),
    "social-media-advertising": example(
      "Can a campaign reach managers without implying a personal event?",
      "A local facility needs a vendor for future calls. A message that assumes the reader has experienced a traumatic incident would be intrusive.",
      "Use neutral, business-focused language about coverage and vendor review. Avoid targeting built from incident records, personal circumstances or sensitive pages. Check platform eligibility before launch.",
      "Compare qualified procurement conversations with the budget spent. Review complaints and pause any message that creates confusion about privacy."
    ),
    retargeting: example(
      "When is it better to skip retargeting altogether?",
      "A person researching a sensitive cleanup may share a device with family or coworkers. An incident-specific reminder could reveal the reason for the visit.",
      "Do not build audiences from sensitive visits or case records. If a separate, eligible vendor audience cannot be established, skip personalized ads. Consider a general placement in a facilities publication.",
      "Compare vendor inquiries from that placement with its cost. Keep individual browsing histories and incident details out of the report."
    ),
  },
};

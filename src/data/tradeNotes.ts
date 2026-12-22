// Sources describe the scope of a problem. They cannot estimate local lead
// volume, the contractor's revenue or a prospect's insurance coverage.
const claims = "https://www.iii.org/fact-statistic/facts-statistics-homeowners-and-renters-insurance";
const limits = "The study covers selected homeowners policies and excludes Alaska, Texas, Puerto Rico, renters and condo owners.";
export interface TradeNote {
  label: string;
  localAds: string;
  fact: string;
  takeaway: string;
  source: string;
  url: string;
  guide: string;
  guideLabel: string;
  routes: [string, string][];
}
export const tradeNotes: Record<string, TradeNote> = {
  "water-damage-restoration": {
    localAds: "Google lists water damage services in the U.S. Check the job types for each branch. If your team dries basements but refers plumbing repairs out, make sure the profile and the person taking calls draw the same line.",
    label: "Water extraction and drying",
    fact: "Water damage and freezing accounted for 1.42 claims per 100 insured home-years in the 2020–2024 ISO data published by Triple-I. " + limits,
    takeaway: "Check the last month of calls. How many needed extraction or drying within reach of an available crew? Separate new losses from equipment checks and callbacks before setting a local budget.",
    source: "Triple-I homeowners claims by cause",
    url: claims,
    guide: "water-damage-restoration-marketing",
    guideLabel: "Plan your water damage marketing",
    routes: [["ppc", "Separate extraction leads from plumbing calls"], ["seo", "Match basement flooding searches to local work"], ["lead-tracking", "Count one loss across several calls"]],
  },
  "fire-damage-restoration": {
    localAds: "A branch approved for water damage still needs to check whether its profile offers the fire work it performs. If you can’t select smoke cleanup or board-up, budget for those searches separately.",
    label: "Board-up, smoke cleanup and rebuilding",
    fact: "NFPA estimates that U.S. fire departments responded to an average of 328,590 home structure fires per year in 2019–2023. Cooking was the leading cause.",
    takeaway: "A kitchen smoke cleanup and a full rebuild can start with the same search. Show the owner which part of the work you handle now, what needs an estimate and who coordinates later repairs.",
    source: "NFPA home structure fire research",
    url: "https://www.nfpa.org/education-and-research/research/nfpa-research/fire-statistical-reports/home-structure-fires",
    guide: "fire-damage-restoration-marketing",
    guideLabel: "Follow the 90-day fire marketing plan",
    routes: [["web-design", "Route urgent board-up calls and smoke estimates"], ["ppc", "Advertise around staffed hours"], ["lead-tracking", "Connect the first call to later work"]],
  },
  "mold-remediation": {
    localAds: "Google mentions mold under water damage services. Check the job types your location can select before budgeting for removal calls. If you only remediate, make that clear to people looking for an assessment.",
    label: "Assessment requests and removal estimates",
    fact: "The EPA says it has set no federal threshold for airborne mold or mold spores. A sampling result cannot show compliance with a federal mold standard.",
    takeaway: "Check the wording on your service page and in ads. Describe who assesses the property, who prepares a scope and which work your crew performs. Avoid promises of federal clearance.",
    source: "EPA guidance on mold testing and sampling",
    url: "https://www.epa.gov/mold/mold-testing-or-sampling",
    guide: "mold-remediation-marketing",
    guideLabel: "Plan a mold remediation campaign",
    routes: [["seo", "Separate testing searches from removal requests"], ["web-design", "Give landlords a clear estimate path"], ["lead-tracking", "Find out why proposals stall"]],
  },
  "commercial-restoration": {
    localAds: "A water damage category tells you the type of loss. It can still bring calls from homeowners. If you serve commercial properties only, check building type on intake before counting a qualified lead.",
    label: "Emergency dispatch and vendor approval",
    fact: "Warehouses and storage, offices and educational buildings accounted for half of U.S. commercial floor space in the Energy Information Administration’s 2018 survey.",
    takeaway: "Pick a building type your team has served. Show how you arranged access, protected operating hours and kept the property manager informed. Give the purchasing team a clear way to request a site visit.",
    source: "EIA survey of commercial building uses",
    url: "https://www.eia.gov/consumption/commercial/pba/overview.php",
    guide: "retargeting-holdout-test-restoration-companies",
    guideLabel: "Test whether reminders bring in new commercial leads",
    routes: [["seo", "Show experience with the right building type"], ["web-design", "Help purchasing teams evaluate your crew"], ["lead-tracking", "Measure work across a property portfolio"]],
  },
  "roof-damage-restoration": {
    localAds: "Google lists roofers in the U.S. Check which jobs the branch can accept. An inspection request, a temporary covering and a full roof replacement each need a different next step on the phone.",
    label: "Temporary protection and roof inspections",
    fact: "Wind and hail together accounted for 2.97 claims per 100 insured home-years in Triple-I’s 2020–2024 ISO data. The category includes damage beyond roofs. " + limits,
    takeaway: "Use inspection records to see which storm calls led to roofing work. Count temporary visits and approved repairs separately before deciding which towns to advertise in.",
    source: "Triple-I homeowners claims by cause",
    url: claims,
    guide: "google-ads-for-restoration-companies",
    guideLabel: "Build a paid search plan",
    routes: [["ppc", "Sort product searches from requests for a crew"], ["web-design", "Explain what a roof inspection covers"], ["lead-tracking", "Link temporary work to a signed repair"]],
  },
  "storm-damage-cleanup": {
    localAds: "A single storm can produce calls for roof work, water extraction and debris removal. Check each available job type against the crew on duty. A roofing listing alone tells you little about cleanup coverage.",
    label: "Crew availability during a storm surge",
    fact: "NOAA groups local events such as hail and thunderstorm winds by county. It uses forecast zones for broader events such as winter weather.",
    takeaway: "Compare historical event dates with the days your phones were busy. Use the actual job locations and available crews to plan coverage. A county report alone cannot tell you which properties needed help.",
    source: "NOAA Storm Events Database search",
    url: "https://www.ncei.noaa.gov/access/storm-events-database/search",
    guide: "local-services-ads-call-reconciliation-restoration-companies",
    guideLabel: "Reconcile ad calls with dispatch records",
    routes: [["ppc", "Adjust ads when a route fills"], ["social-media-marketing", "Keep service updates current"], ["lead-tracking", "Compare calls across two storms"]],
  },
  "sewage-cleanup": {
    localAds: "Google describes sewer system maintenance separately from water damage cleanup. If you clean a basement after a backup, verify the cleanup job type before paying for calls about a blocked line.",
    label: "Sewer backups and cleanup referrals",
    fact: "The EPA lists blockages, line breaks and power failures among the causes of sanitary sewer overflows. Its national overflow estimate excludes backups into buildings.",
    takeaway: "Use your own records for indoor cleanup demand. Identify which requests needed line repair, which needed cleanup and which required a handoff between trades.",
    source: "EPA overview of sanitary sewer overflows",
    url: "https://www.epa.gov/npdes/sanitary-sewer-overflows-ssos",
    guide: "crm-for-restoration-companies",
    guideLabel: "Choose a system to track referrals",
    routes: [["seo", "Explain where a plumber’s job ends"], ["ppc", "Review paid drain searches"], ["lead-tracking", "Give referral partners accurate credit"]],
  },
  "biohazard-cleanup": {
    localAds: "Check whether the specific cleanup service appears for your location. If there is no matching job type, plan a separate Search campaign with a discreet call option. Avoid selecting an unrelated cleaning service.",
    label: "Private inquiries and vendor selection",
    fact: "A standard Google Analytics page tag collects the page address and title. Both can accidentally expose identifying information if a form inserts customer details.",
    takeaway: "Test a callback request with fictional details. Keep personal information out of confirmation links, reporting labels and campaign names. Give people a way to reach a person without describing a loss online.",
    source: "Google Analytics privacy guidance",
    url: "https://support.google.com/analytics/answer/6366371?hl=en",
    guide: "reputation-management-for-restoration-companies",
    guideLabel: "Respond to feedback without sharing private details",
    routes: [["web-design", "Offer a discreet callback"], ["reputation-management", "Reply without confirming a visit"], ["retargeting", "Decide when to skip reminder ads"]],
  },
};

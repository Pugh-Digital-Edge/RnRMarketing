// The same service can solve a different problem in each restoration specialty.
// Use the page introduction for the search preview and Service description too.
interface Specialty {
  summary: string;
  question: string;
  intakeQuestion: string;
  imageAlt: string;
  focus: string[];
  descriptions: Record<string, string>;
}

// Google lists water damage services and roofers as U.S. categories. Specific
// job types still need to be confirmed on each branch's profile.
export function ppcServiceName(industry: string) {
  return ['water-damage-restoration', 'roof-damage-restoration'].includes(industry)
    ? 'PPC & Local Services Ads'
    : 'PPC Management';
}

export const specialties: Record<string, Specialty> = {
  "water-damage-restoration": {
    summary: "Get more calls for water extraction and structural drying. R&R manages local search, Google Ads, and lead tracking for water damage restoration crews.",
    question: "Which water damage calls can your team take today?",
    intakeQuestion: "What town is the property in, and do you need water removal, a plumbing repair or both?",
    imageAlt: "Standing water across a kitchen and dining room floor",
    focus: [
      "Service areas your trucks can reach",
      "Water extraction, drying, and cleanup jobs you handle",
      "The hours your dispatcher can answer and send a crew"
    ],
    descriptions: {
      seo: "Help people searching for water removal find your crew on Google and Maps. Connect local water damage searches to calls for extraction and drying.",
      ppc: "Plan water damage PPC around your dispatch area. Calculate cost per booked job, set a lead budget and check which Google Ads searches to exclude.",
      "lead-tracking": "Connect water damage calls to search, ads, and local listings. See which inquiries led to dispatch, water extraction, and paid drying work.",
      "web-design": "Give owners with a flooded property a clear way to call. We design mobile water damage pages with local coverage, crew details, and tap-to-call access.",
      "reputation-management": "Turn feedback after water extraction and drying into local reviews. Show how your restoration crew communicated and cared for the property.",
      "social-media-marketing": "Show customers what happens after a water loss. Turn approved extraction photos, equipment setups, and drying milestones into useful local posts.",
      "social-media-advertising": "Reach local property owners on Facebook and Instagram with water damage project examples. Track the calls that lead to cleanup estimates.",
      retargeting: "Decide whether water damage retargeting fits a commercial response plan. Leave emergency traffic out and measure new vendor conversations."
    }
  },
  "fire-damage-restoration": {
    summary: "Reach customers looking for board-up, smoke cleanup, and fire restoration. R&R connects local searches and ads to calls your crew can take.",
    question: "Is the caller looking for a board-up or a rebuild?",
    intakeQuestion: "Do you need someone to secure the property now, or are you arranging an estimate for cleanup or repairs?",
    imageAlt: "A firefighter on a ladder beside a burning apartment building",
    focus: [
      "Emergency work your crew can respond to",
      "Smoke, soot, and contents services you provide",
      "A clear route to an estimate for larger repairs"
    ],
    descriptions: {
      seo: "Help local customers find your fire restoration company for board-up, soot removal, and smoke cleanup. Make each service easy to find in search.",
      ppc: "Plan fire damage restoration PPC around staffed hours. Separate urgent board-up calls from smoke cleanup and rebuild estimates in Google Ads.",
      "lead-tracking": "Track fire damage inquiries from the first board-up request through smoke cleanup and reconstruction. See which campaigns bring in booked work.",
      "web-design": "Build a fire restoration website that guides owners from an urgent board-up call to smoke cleanup, contents questions, and repair estimates.",
      "reputation-management": "Ask for feedback after fire restoration work, respond with care, and show future clients how your team supports owners during a difficult recovery.",
      "social-media-marketing": "Explain fire restoration with approved project photos and crew insights. Show the steps from board-up and smoke cleanup to finished repairs.",
      "social-media-advertising": "Reach local audiences on Facebook and Instagram with fire restoration projects and practical answers. Track interest in smoke cleanup and repair work.",
      retargeting: "Decide when to skip fire restoration retargeting. Keep emergency visits private and measure inquiries from eligible commercial buyers."
    }
  },
  "mold-remediation": {
    summary: "Attract mold remediation inquiries with local SEO, paid search, and service pages that explain your process, qualifications, and estimate options.",
    question: "Does the customer need testing or remediation?",
    intakeQuestion: "Are you looking for an assessment, or do you already have a report and need a removal estimate?",
    imageAlt: "A technician pointing to dark patches in the corner of a room",
    focus: [
      "The inspection or remediation work you offer",
      "How customers can share an existing report",
      "The next step for a site visit or estimate"
    ],
    descriptions: {
      seo: "Reach homeowners searching Google for a local mold remediation contractor. Explain your process, service area, and the next step for an estimate.",
      ppc: "Plan Google Ads for the mold remediation work you offer. Separate testing requests from cleanup leads and compare what each booked job costs.",
      "lead-tracking": "Track mold remediation calls and form inquiries through estimates and signed work. Find the marketing sources that bring in the right projects.",
      "web-design": "Help owners understand your mold remediation process and request a visit. Show your qualifications, coverage, and project examples on mobile.",
      "reputation-management": "Build trust in your mold remediation company with timely review requests and careful responses that respect customers’ privacy.",
      "social-media-marketing": "Use approved mold remediation projects to answer common questions. Show how your crew plans the work and keeps property owners informed.",
      "social-media-advertising": "Promote your mold remediation services on Facebook and Instagram. Match the ad to an estimate page and track inquiries in your service area.",
      retargeting: "Check whether reminder ads fit a commercial mold remediation campaign. Protect private inquiries and measure new requests."
    }
  },
  "commercial-restoration": {
    summary: "Reach facility managers and property owners seeking a commercial restoration partner. Show relevant projects and turn local searches into site visits.",
    question: "Can you support a building like theirs?",
    intakeQuestion: "Which location needs service, and who can approve a visit to that building?",
    imageAlt: "A glass walkway connecting two commercial buildings",
    focus: [
      "Property types and project sizes you handle",
      "Locations covered by your commercial team",
      "The right contact for a bid or vendor review"
    ],
    descriptions: {
      seo: "Get found by property managers searching for commercial restoration contractors. Connect building types and service areas to relevant project examples.",
      ppc: "Use Google Ads to reach facilities teams looking for commercial cleanup. Focus spend on the building types, locations, and losses your crews handle.",
      "lead-tracking": "Follow commercial restoration leads from a facility manager’s first call through a walkthrough, bid, and signed project. Compare results by source.",
      "web-design": "Show property managers the scale and location of your commercial restoration work. Give them a simple way to request a site visit or proposal.",
      "reputation-management": "Build credibility with property managers through commercial restoration references, accurate profiles, and thoughtful replies to client reviews.",
      "social-media-marketing": "Show commercial restoration projects to facility teams and referral partners. Turn approved site photos and team updates into useful business posts.",
      "social-media-advertising": "Reach local commercial property audiences with focused social ads. Use relevant restoration projects to start conversations about site visits.",
      retargeting: "Stay visible while facility managers compare restoration bids. Bring visitors back to commercial project examples and track requests for a site visit."
    }
  },
  "biohazard-cleanup": {
    summary: "Help families and property managers find a discreet biohazard cleanup team. Build trust with clear service pages, local search, and direct contact options.",
    question: "How can a customer ask for help privately?",
    intakeQuestion: "Is this a good time to talk privately, or would you prefer a callback?",
    imageAlt: "Two workers in protective coveralls marking off an indoor work area",
    focus: [
      "Cleanup services your team is qualified to provide",
      "A direct contact for sensitive questions",
      "Service areas and hours for urgent requests"
    ],
    descriptions: {
      seo: "Help families and property managers find a local biohazard cleanup team. Make service coverage, credentials, and discreet contact options clear in search.",
      ppc: "Reach people looking for professional biohazard cleanup with focused Google Ads. Match searches to your service area and offer a direct way to call.",
      "lead-tracking": "See which biohazard cleanup campaigns lead to booked jobs. Track the source, service area, and outcome while keeping sensitive details out of reports.",
      "web-design": "Build a discreet biohazard cleanup website. Explain your qualifications and service area, then give families a direct way to speak with your team.",
      "reputation-management": "Manage biohazard cleanup reviews with discretion. Acknowledge feedback, protect client privacy, and keep public business details accurate.",
      "social-media-marketing": "Explain the people, training, and process behind your biohazard cleanup work. Share practical updates that protect the privacy of each client.",
      "social-media-advertising": "Introduce your biohazard cleanup team to local property managers through professional social ads focused on capabilities, coverage, and contact details.",
      retargeting: "Decide when to skip biohazard retargeting. Keep sensitive visits private and compare other ways to reach commercial buyers."
    }
  },
  "roof-damage-restoration": {
    summary: "Bring in roof leak, wind damage, and inspection requests from the areas your crews cover. Connect local search, ads, and follow-up to booked roof work.",
    question: "Is the priority a leak call or an inspection?",
    intakeQuestion: "Are you calling about a leak right now, a roof inspection or an estimate for repairs?",
    imageAlt: "A roofer working on a metal roof seam",
    focus: [
      "Towns your crews can cover after a storm",
      "Tarping, inspection, and repair work you provide",
      "A way to request a visit or call about an active leak"
    ],
    descriptions: {
      seo: "Get found for roof leaks, wind damage, and storm inspections in the towns your crew serves. Connect local searches to calls and estimate requests.",
      ppc: "Use Google Ads to reach owners searching for roof damage repairs. Focus spending on the right towns and track which calls lead to inspections.",
      "lead-tracking": "Trace roof damage calls from a search or ad through inspection, estimate, and signed repair. Compare what each source costs per booked job.",
      "web-design": "Help homeowners with a roof leak find your number and request an inspection. Show local coverage, repair options, and completed roof projects.",
      "reputation-management": "Collect feedback after roof inspections and repairs. Show how your team communicates, follows up, and handles roof damage in your service area.",
      "social-media-marketing": "Turn approved roof damage projects into clear, local social posts. Show homeowners how your team handles inspections, repairs, and follow-up.",
      "social-media-advertising": "Promote roof inspection requests with local Facebook and Instagram ads. Match towns to crew capacity and follow inquiries through to repair jobs.",
      retargeting: "Reconnect with owners comparing roof repair estimates. Show similar storm damage projects and give visitors an easy way to request an inspection."
    }
  },
  "sewage-cleanup": {
    summary: "Reach homeowners and managers looking for sewage cleanup after a backup. Focus local search and Google Ads on the cleanup work your crew handles.",
    question: "Does the caller need cleanup or a plumber?",
    intakeQuestion: "Do you need a line cleared, help cleaning up after a backup or both services?",
    imageAlt: "",
    focus: [
      "The cleanup work you provide after a backup",
      "How customers can reach dispatch",
      "Towns and building types your crews cover"
    ],
    descriptions: {
      seo: "Help local customers find sewage cleanup after a backup. Explain the work your team handles and make it easy to call from Google Search or Maps.",
      ppc: "Target Google Ads to sewage cleanup calls in your service area. Reduce plumbing-only inquiries and track the cost of jobs your team can take.",
      "lead-tracking": "Separate sewage cleanup opportunities from drain and plumbing calls. Trace local ads, search inquiries, and referrals through to booked work.",
      "web-design": "Build a mobile sewage cleanup website for owners facing a backup. Show what your crew handles, the towns you cover, and how to call dispatch.",
      "reputation-management": "Invite feedback after sewage cleanup and respond discreetly. Show property owners how your crew communicates and follows through on the job.",
      "social-media-marketing": "Explain what a sewage cleanup visit involves with respectful social posts. Highlight crew preparation, communication, and approved project details.",
      "social-media-advertising": "Introduce your sewage cleanup services to local property managers. Use focused social ads to connect building owners with your response team.",
      retargeting: "Reach property managers planning for sewage cleanup needs. Focus follow-up ads on vendor selection and track calls from returning visitors."
    }
  },
  "storm-damage-cleanup": {
    summary: "Plan local SEO and Google Ads for storm cleanup around your crew capacity. Reach customers in the towns you serve and track calls through to dispatch.",
    question: "Where can you still send a crew?",
    intakeQuestion: "Which town is the property in, and what work do you need a crew for first?",
    imageAlt: "Lightning over a house beneath dark storm clouds",
    focus: [
      "ZIP codes with room on the schedule",
      "Storm cleanup and temporary repairs you handle",
      "Who updates coverage as crews become available"
    ],
    descriptions: {
      seo: "Make storm cleanup services easy to find in the towns you cover. Match local searches for storm damage help to your service pages and dispatch number.",
      ppc: "Plan storm cleanup ads by ZIP code, service, and crew availability. Adjust Google Ads as call volume rises and track cost per booked cleanup.",
      "lead-tracking": "Track storm cleanup calls by town and marketing source. See which leads reached a crew, which went unanswered, and how many became jobs.",
      "web-design": "Give storm damage customers a fast mobile website with current service areas, cleanup options, and a direct link to your dispatch team.",
      "reputation-management": "Follow up with owners after storm cleanup. Request reviews, respond to service questions, and keep local business information accurate during busy weeks.",
      "social-media-marketing": "Share timely storm cleanup updates, service areas, and approved crew photos. Make it easy for neighbors to find the right contact after a storm.",
      "social-media-advertising": "Use local social ads to share storm cleanup availability where crews can respond. Connect each campaign to calls and estimates by service area.",
      retargeting: "Plan follow-up ads for eligible buyers comparing storm repairs. Separate new estimate requests from calls about existing cleanup work."
    }
  }
};

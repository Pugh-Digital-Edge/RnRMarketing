import questions from './faqData.json';
import { offer } from './offer.js';

// Rendered FAQs and JSON-LD use the same current offer terms.
const answers = {
  'How much does restoration marketing cost?': offer.investment,
  'Do you require long-term contracts?': offer.commitment,
  'How quickly can I expect to see results?': offer.timing,
  'Who owns the website?': offer.ownership,
  'Can we keep our website if we leave?': offer.ownership,
  'Will you work with another restoration company in my area?': offer.territory,
  "What's included in your marketing services?": `With the ${offer.name}, we manage your website, local search, ads, and lead tracking. Your proposal spells out the services, budget, and launch order you approve.`,
};
export default questions.map(faq => ({ ...faq, answer: answers[faq.question] || faq.answer }));

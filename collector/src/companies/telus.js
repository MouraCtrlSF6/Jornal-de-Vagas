import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://jobs.telusdigital.com/search/jobs",
    "links": "a[href^=\"/jobs/\"]",
    "next": "a[rel=\"next\"], a.next",
    "empty": "No jobs found|0 results",
    "cookies": [
      "Okay, Got it"
    ],
    "description": [
      "[itemprop=\"description\"]"
    ]
  },
  {
    "url": "https://jobs.ashbyhq.com/telus-digital",
    "links": "a[href^=\"/telus-digital/\"]",
    "empty": "No open positions|No jobs",
    "description": [
      ".ashby-job-posting-description"
    ]
  }
];

export class Telus extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

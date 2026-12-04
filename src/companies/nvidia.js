import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://jobs.nvidia.com/careers",
    "links": "a[href*=\"/careers/job/\"]",
    "title": "[class*=\"title-\"]",
    "next": "button[aria-label=\"Next jobs\"], button[aria-label=\"Próximas vagas\"]",
    "empty": "No jobs found|0 jobs|0 empregos",
    "description": [],
    "prepare": "eightfold"
  }
];

export class Nvidia extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

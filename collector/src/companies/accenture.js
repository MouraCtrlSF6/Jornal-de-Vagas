import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.accenture.com/br-pt/careers/jobsearch",
    "links": "a[href*=\"/careers/jobdetails?\"]",
    "row": "[class*=\"job-card\"]",
    "next": "button.rad-pagination__next",
    "empty": "Nenhuma vaga|Nenhum resultado|0 Resultados",
    "country": "Brazil",
    "description": []
  }
];

export class Accenture extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

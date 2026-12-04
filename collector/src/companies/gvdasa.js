import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://app.jobfy.pro/gvdasa",
    "links": "a[href*=\"/vaga/\"], a[href*=\"/vagas/\"]",
    "empty": "Localizamos 0 vaga",
    "country": "Brazil",
    "cookies": [
      "Rejeitar não essenciais"
    ],
    "description": []
  }
];

export class GVdasa extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

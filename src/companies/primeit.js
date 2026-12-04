import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.primeit.pt/pt/carreiras",
    "links": "a[href*=\"/oportunidades/\"], a[href*=\"/careers/\"]",
    "empty": "Nenhum resultado encontrado",
    "description": []
  }
];

export class PrimeIT extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

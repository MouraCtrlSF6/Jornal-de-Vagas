import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://v4company.inhire.app/matriz/vagas",
    "links": "a[href*=\"/matriz/vagas/\"]",
    "empty": "Nenhuma vaga|Nenhum resultado",
    "next": "button[aria-label=\"Próxima página\"]",
    "country": "Brazil",
    "description": []
  },
  {
    "url": "https://v4company.inhire.app/vagas",
    "links": "a[href^=\"/vagas/\"]",
    "empty": "Nenhuma vaga|Nenhum resultado",
    "next": "button[aria-label=\"Próxima página\"]",
    "country": "Brazil",
    "description": []
  }
];

export class V4 extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

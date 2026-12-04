import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://carreiras.ifood.com.br/jobs/",
    "links": "a[href*=\"/job/\"]",
    "next": "button[aria-label=\"Próxima página\"], a[rel=\"next\"]",
    "country": "Brazil",
    "empty": "Nenhuma vaga|Nenhum resultado|0 vagas",
    "description": []
  }
];

export class IFood extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

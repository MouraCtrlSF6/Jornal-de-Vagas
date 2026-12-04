import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://selecao.altus.com.br/",
    "links": "a[href*=\"/vaga/\"], a[href*=\"/vagas/\"]",
    "country": "Brazil",
    "empty": "Nenhuma vaga encontrada",
    "description": []
  }
];

export class Altus extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

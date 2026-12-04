import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://sicredi.gupy.io/",
    "links": "a[href*=\"/jobs/\"]",
    "title": "div > div:first-child",
    "next": "button[aria-label=\"Vá para próxima página\"]",
    "country": "Brazil",
    "cookies": ["Rejeitar Todos"],
    "empty": "Nenhuma vaga encontrada|0 vagas encontradas",
    "description": []
  }
];

export class Sicredi extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

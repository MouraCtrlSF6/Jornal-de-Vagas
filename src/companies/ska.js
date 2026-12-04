import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://ska.vagas.solides.com.br/",
    "links": "h2 a[href*=\"/vaga/\"]",
    "row": "div:has(> h2)",
    "next": "button[aria-label=\"next page\"]",
    "country": "Brazil",
    "empty": "Nenhuma vaga encontrada|0 vagas encontradas",
    "description": [
      "[itemprop=\"description\"]"
    ]
  }
];

export class SKA extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

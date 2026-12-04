import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://cwi.com.br/talentos/oportunidades/",
    "links": "ul.opportunities-tabs__list li.opportunity-card a",
    "row": "li.opportunity-card",
    "next": "button.opportunities-tabs__load-more",
    "cookies": [
      "Continuar e fechar"
    ],
    "description": [
      ".opportunity-description__content"
    ]
  }
];

export class CWI extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

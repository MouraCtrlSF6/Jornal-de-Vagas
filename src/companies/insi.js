import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://insi.jobs.recrut.ai/vagas",
    "links": ".masonry-container a[href*=\"/vagas/job/\"]",
    "row": "tr",
    "locationAncestor": ".masonry-item",
    "location": "h4",
    "title": "a",
    "country": "Brazil",
    "empty": "Nossas vagas \\(0\\)|Nenhuma vaga encontrada",
    "cookies": [
      "dismiss cookie message"
    ],
    "description": [
      ".card-body:has(h3 b)"
    ]
  }
];

export class Insi extends CompanyPortal {
  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

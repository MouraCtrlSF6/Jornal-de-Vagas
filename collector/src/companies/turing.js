import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://work.turing.com/jobs",
    "links": "article[data-job-card-id]",
    "next": "button:text-is(\"Load more roles\")",
    "cookies": ["Opt out"],
    "description": [],
    "descriptionHeading": "Job Description",
    "printRoot": ".space-y-5"
  }
];

export class Turing extends CompanyPortal {
  async readRows(page) {
    return page.locator('article[data-job-card-id]').evaluateAll(cards => cards.map(card => ({
      id: card.dataset.jobCardId, title: card.querySelector('h3')?.textContent?.trim(),
      url: new URL(`/jobs?jobId=${card.dataset.jobCardId}`, location.origin).href,
      listingText: card.innerText,
    })));
  }

  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

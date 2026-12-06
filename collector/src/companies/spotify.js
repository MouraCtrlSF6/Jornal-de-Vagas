import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://www.lifeatspotify.com/jobs",
    "links": "div[role=\"link\"][data-info]",
    "next": "button[aria-label=\"Load more jobs\"][class*=\"buttons_outlined\"]",
    "endCount": "Showing (\\d+) of out (\\d+)",
    "empty": "0 jobs in",
    "description": ["[class*=\"singlejob_descriptionText__\"]"]
  }
];

export class Spotify extends CompanyPortal {
  async readRows(page) {
    return page.locator('div[role="link"][data-info]').evaluateAll(cards => cards.map(card => ({
      title: card.querySelector('h2')?.textContent?.trim(),
      url: new URL(`/jobs/${card.dataset.info}`, location.origin).href,
      listingText: card.innerText,
      location: card.querySelector('p span')?.textContent || null,
    })));
  }

  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

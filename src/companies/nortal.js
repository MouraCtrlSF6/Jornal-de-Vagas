import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://careers.nortal.com/open-positions/",
    "links": "button.open-positions__list__item",
    "next": "button.careers__wrapper--main--btn",
    "cookies": ["Only essential cookies"],
    "printRoot": "dialog.open-positions__modal",
    "empty": "No open positions|No jobs found",
    "description": [".open-positions__modal__job-description"]
  }
];

export class Nortal extends CompanyPortal {
  async readRows(page) {
    return page.locator('button.open-positions__list__item').evaluateAll(cards => cards.map(card => ({
      id: card.id, title: card.querySelector('h3')?.textContent?.trim(),
      url: new URL(`?openJob=${card.id}`, location.href).href,
      location: card.querySelector('.open-positions__list__item__localization')?.textContent,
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

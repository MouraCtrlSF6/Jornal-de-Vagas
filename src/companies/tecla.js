import { CompanyPortal } from '../portal.js';
import { preparePortal } from '../portal-filters.js';

// Portal-specific selectors supplied in the user's SDK collector.
export const profiles = [
  {
    "url": "https://app.tecla.io/jobs",
    "links": "article.t2-jobCard",
    "next": "button:text-is(\"Next\")",
    "empty": "No jobs found",
    "descriptionHeading": "About the role",
    "description": []
  }
];

export class Tecla extends CompanyPortal {
  async readRows(page) {
    const rows = [];
    const cards = page.locator('article.t2-jobCard');
    const count = await cards.count();
    for (let index = 0; index < count; index++) {
      const card = cards.nth(index);
      const title = await card.locator('h2').innerText();
      await card.click();
      await page.waitForFunction(title => [...document.querySelectorAll('article.t2-jobCard.is-selected')]
        .some(card => card.querySelector('h2')?.innerText === title), title);
      const href = await page.locator('a[href^="/job?id="]').getAttribute('href');
      rows.push({ title, url: new URL(href, page.url()).href, workplace: 'remote', listingText: await card.innerText() });
    }
    return rows;
  }

  async search(searchTerms) {
    for (const profile of profiles) {
      await this.collect({ ...profile, prepare: profile.prepare ? (page) => preparePortal(profile.prepare, page, this.timeout) : undefined }, searchTerms);
    }
    return this.result;
  }
}

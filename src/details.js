import { assertAccessible } from './browser-utils.js';

// Supports individual JobPosting objects, arrays and @graph containers.
export async function waitForDescription(page, selectors = [], timeout = 15000, heading = null) {
  await assertAccessible(page);
  const handle = await page.waitForFunction(({ selectors, heading }) => {
    const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
    const visible = element => Boolean(element && element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
    const flatten = value => Array.isArray(value) ? value.flatMap(flatten) :
      value && typeof value === 'object' ? [value, ...flatten(value['@graph'] || [])] : [];
    const postings = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(script => {
      try { return flatten(JSON.parse(script.textContent)); } catch { return []; }
    }).filter(item => [].concat(item['@type']).includes('JobPosting'));
    const body = clean(document.body.innerText);
    for (const posting of postings) {
      const div = document.createElement('div');
      div.innerHTML = String(posting.description || '').replace(/<\/(p|div|li|h[1-6]|ul|ol)>/gi, '</$1> ');
      const text = clean(div.textContent);
      if (text.length >= 120 && body.replace(/\s/g, '').toLowerCase().includes(text.replace(/\s/g, '').toLowerCase().slice(0, 160))) {
        return { description: text, title: posting.title, id: posting.identifier?.value || null,
          datePosted: posting.datePosted || null, workplace: posting.jobLocationType || null,
          jobLocation: posting.jobLocation || null, applicantLocationRequirements: posting.applicantLocationRequirements || null };
      }
    }
    for (const selector of selectors) {
      const elements = [...document.querySelectorAll(selector)].filter(visible);
      const text = elements.map(element => clean(element.innerText)).filter(Boolean).join('\n\n');
      if (text.length >= 120) return { description: text };
    }
    if (heading) {
      const element = [...document.querySelectorAll('h1,h2,h3,h4')].find(element => clean(element.textContent) === heading);
      const text = clean(element?.parentElement?.innerText);
      if (visible(element) && text.length >= 120) return { description: text };
    }
    return false;
  }, { selectors, heading }, { timeout });
  const details = await handle.jsonValue();
  await handle.dispose();
  await assertAccessible(page);
  if (/^(page not found|access denied|404|this job is no longer available)/i.test(details.description)) {
    throw new Error('invalid_description: descrição indisponível');
  }
  return details;
}

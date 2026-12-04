import { navigate } from './browser-utils.js';

// Only enter the catalogue. Geographic and eligibility filters belong to PDF analysis.
export async function preparePortal(kind, page) {
  if (kind === 'amazon') {
    const input = page.locator('input[name="base_query"]').filter({ visible: true }).first();
    await input.fill('');
    await input.press('Enter');
    await page.waitForURL(url => url.pathname.includes('/search'));
  }
  if (kind === 'coforge') {
    const link = page.locator('a').filter({ hasText: /^Explore IT openings$/i }).first();
    await navigate(page, new URL(await link.getAttribute('href'), page.url()).href);
  }
}

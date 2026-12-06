import { setTimeout as delay } from "node:timers/promises";
export async function dismissCookies(page, names = []) {
  for (const name of names) {
    const button = page.getByRole("button", { name, exact: true }).first();

    if (!(await button.isVisible())) {
      continue;
    }

    const box = await button.boundingBox();

    const viewport = page.viewportSize();

    if (
      box &&
      viewport &&
      (box.y + box.height <= 0 || box.y >= viewport.height)
    ) {
      continue;
    }

    await button.dispatchEvent("click");
  }
}

export async function navigate(page, url, { wait = delay } = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await page.goto(url, { waitUntil: "domcontentloaded" });

    const status = response?.status() ?? null;

    if (status === 503 && attempt < 3) {
      await wait(15000);
      continue;
    }

    if (status >= 400) {
      throw new Error(`HTTP ${status}: ${url} (${attempt} tentativa(s))`);
    }

    return {
      status,
      attempts: attempt
    };
  }
}

export async function assertAccessible(page) {
  const title = await page.title();

  const body = (await page.locator("body").innerText()).trim();

  const passwordField = await page.locator('input[type="password"]').first();

  const isPasswordFieldVisible = await passwordField.isVisible();

  if (isPasswordFieldVisible || /\/auth\/realms\//.test(page.url())) {
    throw new Error("login_required: portal exige autenticação");
  }

  if (
    /just a moment|access denied|attention required|forbidden|robot check/i.test(
      title
    ) ||
    /verify you are human|verifique que voce|unusual traffic|access to this page has been denied/i.test(
      body
    ) ||
    (await page
      .locator('iframe[title*="challenge" i], iframe[src*="hcaptcha"]')
      .first()
      .isVisible())
  ) {
    throw new Error("blocked: CAPTCHA ou bloqueio de acesso");
  }
  if (
    /^(404|not found|page not found|pagina nao encontrada|an error occurred)/i.test(
      body
    )
  ) {
    throw new Error("invalid_page: página de erro");
  }
}

// Waits for content, not elapsed time or global network silence.
export async function waitForListing(page, profile, timeout) {
  await page.waitForFunction(
    ({ selector, empty, ready }) => {
      if (!document.body) {
        return false;
      }

      const text = document.body.innerText;

      if (
        document.querySelector('input[type="password"]') ||
        /\/auth\/realms\//.test(location.href)
      ) {
        return true;
      }

      if (document.querySelector(selector)) {
        return true;
      }

      if (
        empty &&
        new RegExp(empty, "i").test(text) &&
        !/loading|carregando|hang on/i.test(text)
      ) {
        return true;
      }

      return Boolean(
        ready &&
        document.querySelector(ready) &&
        !/loading|carregando/i.test(text)
      );
    },
    {
      selector: profile.links,
      empty: profile.empty?.replace(/(^|\|)0 /g, "$1\\b0 "),
      ready: profile.ready
    },
    { timeout }
  );
  await assertAccessible(page);
}

export async function listingFingerprint(page, selector) {
  return page.locator(selector).evaluateAll((elements) =>
    JSON.stringify({
      keys: elements.map(
        (e) =>
          e.getAttribute("href") ||
          e.id ||
          e.dataset.info ||
          e.dataset.jobCardId ||
          e.textContent
      ),
      visible: elements.filter((e) => e.getClientRects().length > 0).length
    })
  );
}

export async function advance(page, selector, links, previous, timeout) {
  const button = page.locator(selector).filter({ visible: true }).last();

  if (
    !(await button.isVisible()) ||
    !(await button.isEnabled()) ||
    (await button.getAttribute("aria-disabled")) === "true"
  ) {
    return false;
  }

  await button.click();

  await page.waitForFunction(
    ({ selector, previous }) => {
      const before = JSON.parse(previous);
      const elements = [...document.querySelectorAll(selector)];
      const keys = elements.map(
        (e) =>
          e.getAttribute("href") ||
          e.id ||
          e.dataset.info ||
          e.dataset.jobCardId ||
          e.textContent
      );
      return (
        elements.length > 0 &&
        (JSON.stringify(keys) !== JSON.stringify(before.keys) ||
          elements.filter((e) => e.getClientRects().length > 0).length >
            before.visible)
      );
    },
    { selector: links, previous },
    { timeout }
  );
  return true;
}

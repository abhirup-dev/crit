import { test, expect } from '@playwright/test';
import { clearAllLivePins, openPinComposer } from './livemode-helpers';

test.beforeEach(async ({ request }) => {
  await clearAllLivePins(request);
});

test('pin metadata and actions fit when the comments panel shrinks', async ({ page }) => {
  await openPinComposer(page);
  await page.locator('.crit-live-composer-body').fill('Check this component');
  await page.locator('.crit-live-composer-save').click();
  const header = page.locator('#commentsPanelBody .crit-live-comment-row .comment-header').first();
  await header.locator('.resolve-btn').click();
  await expect(header.locator('.resolve-btn')).toHaveText('Unresolve');
  await expect(header).toBeVisible();
  // Use a stable name regardless of the fixture's git identity.
  await header.locator('.comment-header-left').evaluate(left => {
    const badge = left.querySelector('.comment-author-badge') || left.appendChild(document.createElement('span'));
    badge.classList.add('comment-author-badge');
    badge.textContent = '@dev-abhirup-sc';
  });
  for (const width of [280, 200, 480]) {
    await page.locator('#commentsPanel').evaluate((panel, w) => { panel.style.width = w + 'px'; }, width);
    await expect(page.locator('#commentsPanel')).toHaveCSS('width', width + 'px');
    await expect.poll(() => header.evaluate(el => {
      const author = el.querySelector('.comment-author-badge')!.getBoundingClientRect();
      const actions = el.querySelector('.comment-actions')!.getBoundingClientRect();
      return el.scrollWidth <= el.clientWidth && (author.right <= actions.left || author.bottom <= actions.top);
    }), { timeout: 1500 }).toBe(true);
  }
});

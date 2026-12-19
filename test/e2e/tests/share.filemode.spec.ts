import { test, expect } from '@playwright/test';
import { clearAllComments, loadPage } from './helpers';

test.beforeEach(async ({ request }) => {
  await clearAllComments(request);
});

test('reviews stay local with default configuration', async ({ page, request }) => {
  await loadPage(page);
  await expect(page.locator('#shareBtn')).toBeHidden();
  const config = await (await request.get('/api/config')).json();
  for (const key of ['share_url', 'share_targets', 'hosted_url', 'hosted_token', 'delete_token']) {
    expect(config).not.toHaveProperty(key);
  }
});

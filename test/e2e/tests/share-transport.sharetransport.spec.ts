import { test, expect } from '@playwright/test';
import { clearAllComments, loadPage } from './helpers';

test.beforeEach(async ({ request }) => {
  await clearAllComments(request);
});

test('reviews stay local with configured share targets', async ({ page, request }) => {
  await loadPage(page);
  await expect(page.locator('#shareBtn')).toBeHidden();
  const config = await (await request.get('/api/config')).json();
  for (const key of ['share_url', 'share_targets', 'hosted_url', 'hosted_token', 'delete_token']) {
    expect(config).not.toHaveProperty(key);
  }
});

test('hosted endpoints cannot contact either configured service', async ({ request }) => {
  const ports = [process.env.CRIT_TEST_STUB_PORT || '3133', process.env.CRIT_TEST_STUB2_PORT || '3135'];
  for (const port of ports) await request.post(`http://127.0.0.1:${port}/__reset`);
  for (const path of ['share', 'share-consent', 'share/payload', 'share/preview-payload',
    'share/upsert-payload', 'share/pull', 'share/reshare', 'share-policy', 'share-url',
    'auth/orgs', 'comments/merge', 'responses/merge', 'qr']) {
    for (const method of ['GET', 'POST', 'DELETE']) {
      const result = await request.fetch('/api/' + path, { method });
      expect(result.status(), method + ' ' + path).toBe(404);
    }
  }
  for (const port of ports) {
    expect(await (await request.get(`http://127.0.0.1:${port}/__log`)).json()).toEqual([]);
  }
});

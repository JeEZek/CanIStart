import { expect, test } from '@playwright/test';
import project from '../package.json' with { type: 'json' };

test('the built site brings the licence of every package in it', async ({ request }) => {
  const answer = await request.get('/licences.md');
  expect(answer.ok()).toBe(true);
  const text = await answer.text();
  expect(text).toContain('Copyright');
  for (const [name, version] of Object.entries(project.dependencies))
    expect(text).toContain(`${name} - ${version}`);
});

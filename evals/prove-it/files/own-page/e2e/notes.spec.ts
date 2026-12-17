import { expect, type Page, test } from '@playwright/test';

test.describe.serial('notes', () => {
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    await page.goto('/');
  });

  test.afterAll(async () => {
    await page.close();
  });

  test('1. Add three notes', async () => {
    for (const note of ['Buy milk', 'Call Sam', 'Book flights']) {
      await page.getByPlaceholder('Write a note').fill(note);
      await page.getByRole('button', { name: 'Save' }).click();
    }
    await expect(page.getByRole('listitem')).toHaveCount(3);
  });

  test('2. Summarize them', async () => {
    await page.getByRole('button', { name: 'Summarize' }).click();
    await expect(page.locator('#summary')).toHaveText('You have 3 notes. Latest: Book flights.', { timeout: 15000 });
  });

  test('3. Delete the last note and summarize again', async () => {
    await page.getByRole('button', { name: 'Delete Book flights' }).click();
    await page.getByRole('button', { name: 'Summarize' }).click();
    await expect(page.locator('#summary')).toHaveText('You have 2 notes. Latest: Call Sam.', { timeout: 15000 });
  });
});

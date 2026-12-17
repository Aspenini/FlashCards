import { readdirSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';

const bundledCount = readdirSync('bundled').filter((name) => name.endsWith('.json') && name !== 'index.json').length;
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const deck = {
  id: 'sample', name: 'Practice',
  cards: Array.from({ length: 4 }, (_, i) => ({
    questions: ['Prompt ' + i, 'Clue ' + i], answer: 'Private answer ' + i,
    roundId: i < 2 ? 'a' : 'b',
  })),
  rounds: [{ id: 'a', number: 1 }, { id: 'b', number: 2 }],
};

async function importDeck(page: Page, set = deck) {
  await page.goto('/');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(bundledCount);
  await page.locator('#importFileInput').setInputFiles({
    name: 'practice.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(set)),
  });
  await expect(page.locator('#setsList')).toContainText(set.name);
}

test.beforeEach(async ({ context }) => {
  await context.route('https://fonts.**', (route) => route.abort());
});

test('home opens the personal library without a storage warning', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'warning' || msg.type() === 'error') warnings.push(msg.text());
  });
  await page.goto('/');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(bundledCount);
  await expect(page.getByRole('alert'), warnings.join('\n')).toHaveCount(0);
  await page.locator('.bundled-set').filter({ hasText: 'Elementary Practice Set' }).getByText('Copy').click();
  await expect(page.locator('#setsList')).toContainText('Elementary Practice Set (1)');
  await page.reload();
  await expect(page.locator('#setsList')).toContainText('Elementary Practice Set (1)');
});

test('incomplete cards stay editable and survive reload, then save and study', async ({ page }) => {
  await page.goto('/create/');
  await page.locator('#setName').fill('Arithmetic');
  await button(page, '+ Add Card').click();
  await page.getByLabel('Question 1').fill('Two plus two?');
  await page.getByLabel('Answer', { exact: true }).fill('Four');
  await button(page, '+ Add Card').click();
  await page.getByLabel('Question 1').last().fill('Two plus three?');
  await button(page, 'Save Set').click();
  await expect(page.getByRole('alert')).toContainText('Card 2 needs an answer');
  await expect(page.getByText('Draft saved')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Question 1').last()).toHaveValue('Two plus three?');
  await page.getByLabel('Answer', { exact: true }).last().fill('Five');
  await button(page, 'Save Set').click();
  await expect(page.locator('#setsList')).toContainText('2 cards');
  await page.reload();
  await expect(page.locator('#setsList')).toContainText('Arithmetic');
  await page.locator('#studyBtn').click();
  await page.locator('#selectedSet').selectOption({ label: 'Arithmetic (2 cards)' });
  await button(page, 'Start Studying').click();
  await button(page, 'Flip Card').click();
  await button(page, '✓ Right').click();
  await expect(page.locator('#progressText')).toHaveText('Card 2 of 2');
  await button(page, 'Flip Card').click();
  await expect(page.locator('.card-stage')).not.toHaveClass(/slide-in/);
  await button(page, '✗ Wrong').click();
  await expect(page.locator('#accuracyPercent')).toHaveText('50%');
});

test('imported sets retain the previous version after editing', async ({ page }) => {
  await importDeck(page);
  await button(page, 'Edit').click();
  await page.locator('#setName').fill('Edited');
  await button(page, 'Save Set').click();
  await expect(page.locator('#setsList')).toContainText('Edited');
  await page.reload();
  await page.locator('summary').click();
  await button(page, 'Restore copy').click();
  await expect(page.locator('#setsList')).toContainText('Practice (restored)');
});

test('competition clock, audience, penalties, correction, bonus, resume and round outcomes', async ({ page, context }) => {
  test.setTimeout(60000);
  await importDeck(page);
  await page.goto('/study/');
  await page.locator('#selectedSet').selectOption({ label: 'Practice (4 cards)' });
  await page.locator('#moderatorMode').check();
  await page.locator('#progressiveMode').check();
  await page.getByLabel(/Score teams/).check();
  await page.getByLabel('Timer in seconds').fill('2');
  await page.getByLabel('Toss-up points').fill('10');
  await page.getByLabel('Bonus points').fill('5');
  await button(page, 'Start competition').click();
  for (const name of ['Red', 'Blue']) {
    await page.getByLabel('Team name').fill(name);
    await button(page, 'Add').click();
  }
  const popup = context.waitForEvent('page');
  await page.getByText(/Audience display/).click();
  const audience = await popup;
  await expect(audience.locator('main')).toContainText('Prompt');
  await expect(audience.locator('body')).not.toContainText('Private answer');
  await button(page, 'Add Next Question').click();
  await expect(audience.locator('main')).toContainText('Clue');
  await button(page, 'Start timer').click();
  await expect(audience.getByRole('timer')).toHaveText('Time’s up');
  await audience.close();
  await page.bringToFront();
  await button(page, 'Reset').click();
  await button(page, 'Penalize Blue').click();
  await expect(page.locator('.mod-player-score-badge').last()).toHaveText('-1');
  await button(page, 'Undo').click();
  await button(page, 'Adjust Blue').click();
  await page.getByLabel(/Score adjustment/).fill('-3');
  await button(page, 'Apply').click();
  await button(page, 'Award Red').click();
  await expect(button(page, 'Award Blue')).toBeDisabled();
  await button(page, 'Next as bonus').click();
  await expect(page.locator('.toolbar')).toContainText('Bonus for Red');
  await expect(button(page, 'Award Blue')).toBeDisabled();
  await button(page, 'Save & exit').click();
  await expect(button(page, 'Resume competition')).toBeVisible();
  await page.reload();
  await button(page, 'Resume competition').click();
  await expect(page.locator('.toolbar')).toContainText('Bonus for Red');
  await button(page, 'Award Red').click();
  await button(page, 'Next →').click();
  await button(page, 'Unanswered →').click();
  await button(page, 'Skip').click();
  await expect(page.locator('.mod-final-score')).toHaveText(['15', '-3']);
  await expect(page.locator('article')).toHaveCount(2);
  await expect(page.locator('article').last()).toContainText('1 unanswered · 1 skipped');
  await expect(page.locator('.stat-value')).toHaveText(['4', '2', '1', '1']);
  await expect(page.getByText('Accuracy')).toHaveCount(0);
  await page.locator('#studyAgainBtn').click();
  await expect(page.locator('#startStudyBtn')).toBeEnabled();
  await expect(button(page, 'Resume competition')).toHaveCount(0);
});

async function expectPrintedCards(page: Page, count: number) {
  // Chromium's headless shell opens a blank tab for PDFs. Inspect the actual
  // document passed to window.open while still exercising the real popup.
  const opened = await page.evaluateHandle(() => {
    const request = { url: '' };
    const open = window.open;
    window.open = (...args) => {
      window.open = open;
      request.url = String(args[0]);
      return open.apply(window, args);
    };
    return request;
  });
  await Promise.all([
    page.waitForEvent('popup'),
    button(page, 'Generate PDF').click(),
  ]);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const { url } = await opened.jsonValue();
  await opened.dispose();
  expect(url).toMatch(/^blob:/);
  const pdf = await page.evaluate(async (url) => {
    const blob = await (await fetch(url)).blob();
    const content = await blob.text();
    return {
      type: blob.type,
      header: content.slice(0, 5),
      complete: content.trimEnd().endsWith('%%EOF'),
      labels: content.match(/Card \d+ of \d+/g),
    };
  }, url);
  expect(pdf.type).toBe('application/pdf');
  expect(pdf.header).toBe('%PDF-');
  expect(pdf.complete).toBe(true);
  expect(pdf.labels).toEqual(Array.from({ length: count }, (_, i) => `Card ${i + 1} of ${count}`));
}

test('changing the selected set clears a hidden print round and generates the PDF', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(bundledCount);
  await button(page, 'Print').click();
  await page.locator('#printSetSelect').selectOption({label:'Quick Recall Practice Set Middle Grades (92 cards)'});
  await page.locator('#printRoundSelect').selectOption({label:'Round 9'});
  await page.locator('#printSetSelect').selectOption({label:'Jane Eyre (54 cards)'});
  await expectPrintedCards(page, 54);
});

test('a first visit caches all bundled sets and unvisited pages for offline study', async ({ page, context }) => {
  test.skip(!!process.env.TEST_DEV, 'The service worker is only included in production');
  await importDeck(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, undefined, { timeout: 8000 });
  await context.setOffline(true);
  await page.goto('/study/');
  await expect(page.locator('#selectedSet option')).toHaveCount(bundledCount + 2);
  const id = await page.locator('#selectedSet option').filter({ hasText: 'Practice (4 cards)' }).getAttribute('value');
  await button(page, 'Start Studying').click();
  await button(page, 'Flip Card').click();
  await expect(button(page, '✓ Right')).toBeVisible();
  await page.goto('/create/');
  await expect(button(page, '+ Add Card')).toBeVisible();
  await page.goto(`/edit/${id}/`);
  await expect(page.locator('#setName')).toHaveValue('Practice');
});

test('Social Studies keeps the final exam available for printing and study after reload', async ({ page }) => {
  const label = 'Social Studies Final Exam (55 cards)';
  await page.goto('/');
  await page.locator('#categorySelectMain').selectOption({ label: 'Social Studies' });
  const exam = page.locator('.bundled-set').filter({ hasText: 'Social Studies Final Exam' });
  await expect(exam.locator('.set-meta')).toHaveText(/55 cards.*Social Studies.*9th Grade/);
  await page.reload();
  await expect(page.locator('#categorySelectMain')).toHaveValue('social studies');
  await button(page, 'Print').click();
  await expect(page.locator('#printCategorySelect')).toHaveValue('social studies');
  await page.locator('#printSetSelect').selectOption({ label });
  await expectPrintedCards(page, 55);
  await page.locator('#studyBtn').click();
  await expect(page.locator('#categorySelectSetup')).toHaveValue('social studies');
  await page.locator('#selectedSet').selectOption({ label });
  await button(page, 'Start Studying').click();
  await expect(page.locator('#progressText')).toHaveText('Card 1 of 55');
  await button(page, 'Flip Card').click();
  await expect(page.locator('#answerText')).not.toBeEmpty();
});

test('Biology offers standalone ninth-grade sets, searchable by slideshow title', async ({ page }) => {
  await page.goto('/');
  await page.locator('#categorySelectMain').selectOption({ label: 'Biology' });
  const sets = page.locator('#bundledSetsList .set-item');
  const titles = [
    'Nature of Science', 'Chemistry of Life', 'Macromolecules',
    'Cell Theory and Organelles', 'Cell Transport', 'Cell Cycle and Cancer',
    'Enzymes and Biochemical Reactions',
  ];
  await expect(sets.locator('.set-name')).toHaveText(titles);
  await expect(sets.locator('.set-meta')).toHaveText(titles.map(() => /Biology.*9th Grade/));
  await page.getByLabel('Search sets').fill('enzymes');
  await expect(sets).toHaveCount(1);
  await expect(sets).toContainText('Enzymes and Biochemical Reactions');
  await page.reload();
  await expect(page.locator('#categorySelectMain')).toHaveValue('biology');
  await page.locator('#studyBtn').click();
  await expect(page.locator('#selectedSet option')).toHaveCount(titles.length + 1);
  await page.locator('#selectedSet').selectOption({ label: 'Enzymes and Biochemical Reactions (60 cards)' });
  await expect(page.locator('#selectedRound')).toHaveCount(0);
  await button(page, 'Start Studying').click();
  await expect(page.locator('#progressText')).toHaveText('Card 1 of 60');
  await button(page, 'Flip Card').click();
  await expect(page.locator('#answerText')).not.toBeEmpty();
});

test('Biology copies retain grade and print as individual sets', async ({ page }) => {
  await page.goto('/');
  await page.locator('#categorySelectMain').selectOption('biology');
  await page.locator('#bundledSetsList .set-item').filter({ hasText: 'Macromolecules' }).getByText('Copy').click();
  await button(page, 'Edit').click();
  await expect(page.locator('#setGrade')).toHaveValue('9th');
  await expect(page.locator('#roundsEnabled')).not.toBeChecked();
  await button(page, 'Save Set').click();
  await expect(page.locator('#setsList')).toContainText('9th Grade');
  await page.reload();
  await expect(page.locator('#setsList')).toContainText('9th Grade');
  await button(page, 'Print').click();
  await page.locator('#printSetSelect').selectOption({ label: 'Macromolecules (1) (69 cards)' });
  await expect(page.locator('#printRoundSelect')).toHaveCount(0);
  await expectPrintedCards(page, 69);
});

test('theme and category preferences persist in IndexedDB across reloads and direct visits', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(bundledCount);
  await page.locator('#themeSelectMain').selectOption('ocean');
  await page.locator('#categorySelectMain').selectOption('literature');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('#themeSelectMain')).toHaveValue('ocean');
  await expect(page.locator('#categorySelectMain')).toHaveValue('literature');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(1);
  await page.goto('/create/');
  await expect(page.locator('#setCategory')).toHaveValue('literature');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'ocean');
});

test('a storage failure preserves edits and never reports success', async ({ page }) => {
  await page.addInitScript(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === 'sets') throw new DOMException('Quota exceeded', 'QuotaExceededError');
      return put.apply(this, args);
    };
  });
  await page.goto('/create/');
  await page.locator('#setName').fill('Draft');
  await button(page, '+ Add Card').click();
  await page.getByLabel('Question 1').fill('Still here?');
  await page.getByLabel('Answer', { exact: true }).fill('Yes');
  await button(page, 'Save Set').click();
  await expect(page.getByText(/Could not save changes/)).toBeVisible();
  await expect(page.getByLabel('Question 1')).toHaveValue('Still here?');
  await page.reload();
  await expect(page.getByLabel('Question 1')).toHaveValue('Still here?');
});

test('individual competition autosaves an unawarded card without reporting perfect accuracy', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await importDeck(page, {
    ...deck, cards: deck.cards.slice(0, 1),
  });
  await page.goto('/study/');
  await page.locator('#selectedSet').selectOption({ label: 'Practice (1 card)' });
  await page.locator('#moderatorMode').check();
  await button(page, 'Start competition').click();
  await page.getByLabel('Player name').fill('Alex');
  await button(page, 'Add').click();
  await expect(page.getByText('Saved on this device')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.reload();
  await button(page, 'Resume competition').click();
  await expect(button(page, 'Award Alex')).toBeVisible();
  await button(page, 'Unanswered →').click();
  await expect(page.locator('.stat-value')).toHaveText(['1', '0', '1', '0']);
  await expect(page.getByText('100%')).toHaveCount(0);
});

test('edited rounds, extra questions and hints survive a save, deletion and restore', async ({ page }) => {
  await page.goto('/create/');
  await page.locator('#setName').fill('Geography');
  await page.locator('#roundsEnabled').check();
  page.once('dialog', (dialog) => dialog.accept('4'));
  await button(page, '+ Add Round').click();
  await button(page, '+ Add Card').click();
  await page.locator('.card-round-select').selectOption({ label: 'Round 4' });
  await page.getByLabel('Question 1').fill('Name the capital of France.');
  await button(page, '+ Add Question').click();
  await page.getByLabel('Question 2').fill('Which city is on the Seine?');
  await page.getByLabel('Answer', { exact: true }).fill('Paris');
  await page.locator('.card-hint').fill('Five letters');
  await button(page, 'Save Set').click();
  await page.locator('#setsList').getByText('Geography').waitFor();
  await button(page, 'Delete').click();
  await button(page, 'Confirm').click();
  await expect(page.getByText('Set deleted')).toBeVisible();
  await page.reload();
  await page.locator('summary').click();
  await button(page, 'Restore copy').click();
  await page.locator('#setsList').getByText('Geography (restored)').click();
  await expect(page.locator('.card-round-select option:checked')).toHaveText('Round 4');
  await expect(page.getByLabel('Question 2')).toHaveValue('Which city is on the Seine?');
  await expect(page.locator('.card-hint')).toHaveValue('Five letters');
});

test('a different database on localhost does not prevent opening FlashCards', async ({ page }) => {
  await page.goto('/img/logo.png');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const req = indexedDB.open('flashcards', 3);
    req.onupgradeneeded = () => req.result.createObjectStore('unrelated').put('untouched', 1);
    req.onsuccess = () => { req.result.close(); resolve(); };
    req.onerror = () => reject(req.error);
  }));
  await page.goto('/');
  await expect(page.locator('#bundledSetsList .set-item')).toHaveCount(bundledCount);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.locator('.bundled-set').filter({ hasText: 'Elementary Practice Set' }).getByText('Copy').click();
  await expect(page.locator('#setsList')).toContainText('Elementary Practice Set (1)');
  await page.reload();
  await expect(page.locator('#setsList')).toContainText('Elementary Practice Set (1)');
  expect(await page.evaluate(() => new Promise((resolve) => {
    const req = indexedDB.open('flashcards');
    req.onsuccess = () => {
      const value = req.result.transaction('unrelated').objectStore('unrelated').get(1);
      value.onsuccess = () => resolve(value.result);
    };
  }))).toBe('untouched');
});

test('retry after an IndexedDB outage reopens the saved library', async ({ page }) => {
  await importDeck(page);
  await page.addInitScript(() => {
    if (location.search === '?blocked') {
      IDBFactory.prototype.open = () => { throw new DOMException('Blocked', 'SecurityError'); };
    }
  });
  await page.goto('/?blocked');
  await expect(page.getByRole('alert')).toContainText('SecurityError');
  await page.evaluate(() => history.replaceState(history.state, '', '/'));
  await button(page, 'Retry storage').click();
  await expect(page.locator('#setsList')).toContainText('Practice');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('a temporary IndexedDB failure retries without showing a false empty library', async ({ page }) => {
  await importDeck(page);
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function () {
      IDBFactory.prototype.open = open;
      throw new DOMException('Temporary failure', 'UnknownError');
    };
  });
  await page.reload();
  await expect(page.locator('#setsList')).toContainText('Practice');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('when IndexedDB is blocked, bundled sets work and unsaved changes are reported', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'indexedDB', { get() { throw new DOMException('Blocked', 'SecurityError'); } });
  });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Saving sets is unavailable');
  await expect(page.getByText(/No sets yet/)).toHaveCount(0);
  await page.locator('.bundled-set').filter({ hasText: 'Elementary Practice Set' }).getByText('Copy').click();
  await expect(page.getByText(/Changes were not saved/)).toBeVisible();
  await page.locator('#studyBtn').click();
  await button(page, 'Start Studying').click();
  await expect(button(page, 'Flip Card')).toBeVisible();
});

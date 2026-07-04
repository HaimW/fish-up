// @ts-check
const { test, expect } = require('@playwright/test');
const path = require('path');

const INDEX_URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

// 1x1 transparent PNG — a loadable image with no network dependency.
const PIX =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const PORTRAIT = { width: 390, height: 844 };
const LANDSCAPE = { width: 844, height: 390 };

/** Stub the Tailwind CDN so tests never depend on external network. */
async function stubTailwind(page) {
  await page.route('https://cdn.tailwindcss.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
  );
  await page.route('https://cdn.tailwindcss.com/', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
  );
}

/**
 * Stub the MediaWiki pageimages API.
 * mode 'photos' -> every requested title gets a loadable data-URI photo
 * mode 'empty'  -> no page has a thumbnail (forces emoji fallback)
 * mode 'broken' -> thumbnails point at an aborted host (forces onerror fallback)
 */
async function stubWiki(page, mode) {
  if (mode === 'broken') {
    await page.route('https://broken.invalid/**', (route) => route.abort());
  }
  await page.route(/w\/api\.php/, (route) => {
    const url = new URL(route.request().url());
    const titles = (url.searchParams.get('titles') || '').split('|').filter(Boolean);
    const pages = titles.map((t) => {
      if (mode === 'empty') return { title: t };
      const source = mode === 'broken' ? 'https://broken.invalid/x.png' : PIX;
      return { title: t, thumbnail: { source } };
    });
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify({ query: { pages } }),
    });
  });
}

/** Collect uncaught JS exceptions; fail loudly if any occur. */
function trackPageErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

test.beforeEach(async ({ page }) => {
  await stubTailwind(page);
});

test('menu loads with no uncaught JS errors', async ({ page }) => {
  const errors = trackPageErrors(page);
  await stubWiki(page, 'empty');
  await page.goto(INDEX_URL);
  await expect(page.locator('#menu-screen')).toBeVisible();
  await expect(page.getByText('Sea of Fun')).toBeVisible();
  // all four game buttons present (match the button, not stray label text elsewhere)
  for (const label of ['Heads Up · Pros', 'Heads Up · Kids', 'Heads Up · Free Dive', 'Marine Trivia']) {
    await expect(page.getByRole('button', { name: new RegExp(label) })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('time selector updates the round duration', async ({ page }) => {
  await stubWiki(page, 'empty');
  await page.goto(INDEX_URL);
  await page.click('button[data-time="120"]');
  expect(await page.evaluate(() => state.duration)).toBe(120);
  await page.click('button[data-time="60"]');
  expect(await page.evaluate(() => state.duration)).toBe(60);
});

test('decks have the expected shape and metadata', async ({ page }) => {
  await stubWiki(page, 'empty');
  await page.goto(INDEX_URL);
  const info = await page.evaluate(() => {
    const all = [...DECK_ADULTS, ...DECK_KIDS, ...DECK_FREEDIVE];
    return {
      total: all.length,
      adults: DECK_ADULTS.length,
      kids: DECK_KIDS.length,
      freedive: DECK_FREEDIVE.length,
      allHaveWiki: all.every((e) => typeof e.wiki === 'string' && e.wiki.length > 0),
      allHaveCore: all.every((e) => e.name && e.emoji && e.color),
      freediveUniqueNames: new Set(DECK_FREEDIVE.map((e) => e.name)).size,
      freediveOverlap: DECK_FREEDIVE.filter((e) =>
        new Set([...DECK_ADULTS, ...DECK_KIDS].map((x) => x.name)).has(e.name)
      ).length,
      trivia: TRIVIA.length,
      triviaValid: TRIVIA.every(
        (q) => q.answers.length === 4 && q.correct >= 0 && q.correct < 4
      ),
    };
  });
  expect(info.total).toBe(58);
  expect(info.adults).toBe(10);
  expect(info.kids).toBe(8);
  expect(info.freedive).toBe(40);
  expect(info.allHaveWiki).toBe(true);
  expect(info.allHaveCore).toBe(true);
  expect(info.freediveUniqueNames).toBe(40);
  expect(info.freediveOverlap).toBe(0);
  expect(info.trivia).toBe(5);
  expect(info.triviaValid).toBe(true);
});

test('heads up: countdown, split-tap scoring, and results', async ({ page }) => {
  const errors = trackPageErrors(page);
  await stubWiki(page, 'empty'); // emoji cards keep this test photo-independent
  await page.setViewportSize(LANDSCAPE);
  await page.goto(INDEX_URL);

  await page.getByRole('button', { name: /Heads Up · Pros/ }).click();
  await expect(page.locator('#ready-screen')).toBeVisible();
  await page.getByRole('button', { name: /Start/ }).click();

  // countdown (3-2-1) then the game screen becomes active
  await page.waitForFunction(
    () => document.getElementById('headsup-screen').classList.contains('active'),
    null,
    { timeout: 8000 }
  );

  // right half = correct, left half = pass
  await page.click('#zone-correct', { force: true });
  await expect(page.locator('#hu-correct')).toHaveText('1');
  await page.waitForTimeout(400);
  await page.click('#zone-pass', { force: true });
  await expect(page.locator('#hu-passed')).toHaveText('1');

  // force the timer to expire -> results screen
  await page.evaluate(() => (state.timeLeft = 1));
  await expect(page.locator('#results-screen')).toBeVisible({ timeout: 3000 });
  await expect(page.locator('#res-correct')).toHaveText('1');
  await expect(page.locator('#res-passed')).toHaveText('1');
  await expect(page.locator('#results-mode-label')).toHaveText('Heads Up · Pros');

  expect(errors).toEqual([]);
});

test('rotate overlay appears in portrait and hides in landscape', async ({ page }) => {
  await stubWiki(page, 'empty');
  await page.setViewportSize(PORTRAIT);
  await page.goto(INDEX_URL);
  // jump straight into a round to check overlay behavior
  await page.evaluate(() => {
    state.mode = 'kids';
    launchHeadsUpRound();
    stopTimer();
  });
  await expect(page.locator('#rotate-overlay')).toBeVisible();
  await page.setViewportSize(LANDSCAPE);
  await expect(page.locator('#rotate-overlay')).toBeHidden();
});

test('trivia: correct scores, wrong reveals answer, auto-advance, results', async ({ page }) => {
  const errors = trackPageErrors(page);
  await stubWiki(page, 'empty');
  await page.setViewportSize(PORTRAIT);
  await page.goto(INDEX_URL);

  await page.getByRole('button', { name: /Marine Trivia/ }).click();
  await expect(page.locator('#trivia-screen')).toBeVisible();
  await expect(page.locator('#tr-answers button')).toHaveCount(4);

  const q1 = await page.textContent('#tr-question');

  // click the correct answer
  const correct = await page.evaluate(() => {
    const item = state.triviaQueue[state.triviaIdx % state.triviaQueue.length];
    return item.answers[item.correct];
  });
  await page.locator('#tr-answers button', { hasText: correct }).click();
  await expect(page.locator('#tr-score')).toHaveText('1');

  // it auto-advances to a new question
  await page.waitForFunction(
    (prev) => document.getElementById('tr-question').textContent !== prev,
    q1,
    { timeout: 3000 }
  );

  // click a wrong answer -> the correct one is revealed, score unchanged
  const wrong = await page.evaluate(() => {
    const item = state.triviaQueue[state.triviaIdx % state.triviaQueue.length];
    return item.answers.find((_, i) => i !== item.correct);
  });
  await page.locator('#tr-answers button', { hasText: wrong }).click();
  await expect(page.locator('#tr-score')).toHaveText('1');
  await expect(page.locator('#tr-answers .answer-correct')).toHaveCount(1);

  // expire the timer -> trivia results
  await page.evaluate(() => (state.timeLeft = 1));
  await expect(page.locator('#trivia-results-screen')).toBeVisible({ timeout: 3000 });
  await expect(page.locator('#tr-final-score')).toHaveText('1');
  await expect(page.locator('#tr-final-total')).toHaveText('2');

  expect(errors).toEqual([]);
});

test('heads up cards show real photos when the API returns them', async ({ page }) => {
  await stubWiki(page, 'photos');
  await page.setViewportSize(LANDSCAPE);
  await page.goto(INDEX_URL);
  await page.evaluate(() => photosReady);
  await page.evaluate(() => {
    state.mode = 'adults';
    launchHeadsUpRound();
    stopTimer();
  });
  await expect(page.locator('#hu-icon')).toHaveClass('marine-photo');
  const img = page.locator('#hu-icon img');
  await expect(img).toHaveCount(1);
  // alt text matches the species name on the card
  await expect(img).toHaveAttribute('alt', await page.textContent('#hu-name'));
  // the image actually decoded (data URI -> non-zero natural size)
  expect(await page.evaluate(() => document.querySelector('#hu-icon img').naturalWidth)).toBeGreaterThan(0);
});

test('cards fall back to the emoji icon when no photo exists', async ({ page }) => {
  await stubWiki(page, 'empty');
  await page.setViewportSize(LANDSCAPE);
  await page.goto(INDEX_URL);
  await page.evaluate(() => photosReady);
  await page.evaluate(() => {
    state.mode = 'adults';
    launchHeadsUpRound();
    stopTimer();
  });
  expect(await page.evaluate(() => Object.keys(PHOTOS).length)).toBe(0);
  await expect(page.locator('#hu-icon')).toHaveClass(/marine-icon/);
  await expect(page.locator('#hu-icon .emoji')).toBeVisible();
});

test('a broken photo URL degrades gracefully to the emoji icon', async ({ page }) => {
  await stubWiki(page, 'broken');
  await page.setViewportSize(LANDSCAPE);
  await page.goto(INDEX_URL);
  await page.evaluate(() => photosReady);
  await page.evaluate(() => {
    state.mode = 'adults';
    launchHeadsUpRound();
    stopTimer();
  });
  // onerror swaps the frame back to the emoji icon and drops the dead URL
  await expect(page.locator('#hu-icon')).toHaveClass(/marine-icon/, { timeout: 3000 });
  await expect(page.locator('#hu-icon .emoji')).toBeVisible();
  expect(await page.evaluate(() => PHOTOS[state.deck[0].wiki])).toBeUndefined();
});

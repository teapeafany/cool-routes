/**
 * Capture high-res PNGs of Cool Routes walkthrough screens (402×874 @ 2×).
 * Requires: npm run dev on :5173
 */
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

const OUT = path.resolve('slides-export');
const BASE = 'http://127.0.0.1:5173/';

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`);
  await page.locator('#screen').screenshot({ path: file, type: 'png', animations: 'disabled' });
  console.log('✓', name);
}

async function clickDev(page, label) {
  const btn = page.locator('.devpanel button', { hasText: label });
  await btn.first().click();
  await page.waitForTimeout(450);
}

async function prepareFrame(page) {
  await page.addStyleTag({
    content: `
      .device-scale { transform: none !important; }
      .devpanel, .devpanel__toggle { visibility: hidden !important; pointer-events: none !important; }
      body { background: #111 !important; }
    `,
  });
  await page.waitForTimeout(100);
}

async function showDev(page) {
  await page.addStyleTag({
    content: `
      .devpanel, .devpanel__toggle { visibility: visible !important; pointer-events: auto !important; }
    `,
  });
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 1100 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('#screen');
  await page.waitForTimeout(600);

  // Ensure flows panel is open
  const toggle = page.locator('.devpanel__toggle');
  if (await toggle.count()) {
    await toggle.click();
    await page.waitForTimeout(200);
  }

  // ---- 1 Onboarding ----
  await clickDev(page, 'Splash');
  await prepareFrame(page);
  await shot(page, '01-splash');

  await showDev(page);
  await clickDev(page, 'Let’s get you set up');
  await prepareFrame(page);
  await shot(page, '01-signup');

  await showDev(page);
  await clickDev(page, 'Personalize it');
  await prepareFrame(page);
  await shot(page, '01-personalize');

  await showDev(page);
  await clickDev(page, 'How your route is scored');
  await prepareFrame(page);
  await shot(page, '01-scoring');

  await showDev(page);
  await clickDev(page, 'Tour');
  await prepareFrame(page);
  await shot(page, '01-tour');

  // ---- 2 Map ----
  await showDev(page);
  await clickDev(page, 'Map home');
  await prepareFrame(page);
  await shot(page, '02-map-home');

  await showDev(page);
  await clickDev(page, 'Map filters');
  await prepareFrame(page);
  await shot(page, '02-map-options');

  // ---- 3 Journey ----
  await showDev(page);
  await clickDev(page, 'Start your journey');
  await prepareFrame(page);
  await shot(page, '03-start-journey');

  await showDev(page);
  await clickDev(page, 'Your journey (Publix)');
  await page.waitForTimeout(700);
  await prepareFrame(page);
  await shot(page, '03-your-journey');

  // ---- 4 Navigation ----
  await showDev(page);
  await clickDev(page, 'Navigation');
  await page.waitForTimeout(800);
  await prepareFrame(page);
  await shot(page, '04-navigation');

  // Skip turns until arrival (tap instruction card)
  await showDev(page);
  for (let i = 0; i < 12; i++) {
    const card = page.locator('.nav-card');
    if (!(await card.count())) break;
    const text = await card.innerText().catch(() => '');
    if (/arrived/i.test(text)) break;
    await card.click({ force: true }).catch(() => {});
    await page.waitForTimeout(350);
  }
  await prepareFrame(page);
  await shot(page, '04-arrival');

  // ---- 5 Plan heat ----
  await showDev(page);
  await clickDev(page, 'Plan home');
  await page.waitForTimeout(500);
  await prepareFrame(page);
  await shot(page, '05-plan-home');

  await showDev(page);
  await clickDev(page, 'Plan Ahead');
  await page.waitForTimeout(500);
  await prepareFrame(page);
  await shot(page, '05-plan-ahead');

  // ---- 6 Preview ----
  await showDev(page);
  await clickDev(page, 'Preview (2D / 3D)');
  await page.waitForTimeout(700);
  await prepareFrame(page);
  await shot(page, '06-preview-2d');

  // Toggle 3D
  const dim3 = page.locator('.dim-toggle button', { hasText: '3D' });
  if (await dim3.count()) {
    await dim3.click();
    await page.waitForTimeout(600);
  } else {
    // fallback: any 3D control
    const t = page.locator('button', { hasText: /^3D$/ });
    if (await t.count()) await t.first().click();
    await page.waitForTimeout(600);
  }
  await prepareFrame(page);
  await shot(page, '06-preview-3d');

  // ---- 7 Saved ----
  await showDev(page);
  await clickDev(page, 'Saved routes');
  await page.waitForTimeout(400);
  await prepareFrame(page);
  await shot(page, '07-saved-routes');

  // Open a saved trip preview for Save / Navigate
  await showDev(page);
  const card = page.locator('.saved-card__main, .saved-card').first();
  if (await card.count()) {
    await card.click();
    await page.waitForTimeout(700);
    await prepareFrame(page);
    await shot(page, '07-saved-preview');
  }

  await browser.close();
  console.log(`\nDone → ${OUT}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

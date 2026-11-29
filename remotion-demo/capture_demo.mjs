import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/shots');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Copy real brand images locally into remotion-demo/public/assets/
const BRAND_SRC = path.resolve(process.cwd(), '../public/images');
const BRAND_DST = path.resolve(process.cwd(), 'public/assets/brand');
fs.mkdirSync(BRAND_DST, { recursive: true });
for (const file of fs.readdirSync(BRAND_SRC)) {
  fs.copyFileSync(path.join(BRAND_SRC, file), path.join(BRAND_DST, file));
}

const executablePath = fs.existsSync('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe')
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : fs.existsSync('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe')
  ? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
  : undefined;

const browser = await chromium.launch({
  headless: true,
  ...(executablePath ? { executablePath } : {}),
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2, // 2560x1600 crisp 2x screenshots
  geolocation: { latitude: 28.6139, longitude: 77.209 },
  permissions: ['geolocation'],
});

const page = await context.newPage();

// Helper to suppress scrollbars & cursors for clean video frames
const hideChromeExtras = async () => {
  await page.addStyleTag({
    content: `
      * { cursor: none !important; }
      ::-webkit-scrollbar { display: none !important; }
    `,
  });
};

// 1. Public Landing Page Hero + Full Scroll
await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1600);
await hideChromeExtras();
await page.screenshot({ path: path.join(OUT_DIR, '01-hero.png') });

// Scroll smoothly down the entire landing page so all whileInView animations trigger
const totalHeight = await page.evaluate(() => document.body.scrollHeight);
for (let y = 0; y <= totalHeight; y += 350) {
  await page.evaluate((pos) => window.scrollTo(0, pos), y);
  await page.waitForTimeout(160);
}
await page.waitForTimeout(800);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(OUT_DIR, '02-landing-full.png'), fullPage: true });

// 2. Login Page + Locate Demo Admin button coordinates
await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
await page.waitForTimeout(900);
await hideChromeExtras();
const loginBtnBox = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes('Demo Admin'));
  if (!target) return { x: 760, y: 310 };
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await page.screenshot({ path: path.join(OUT_DIR, '03-login.png') });

// Click "Full Admin" first to tour workspace, then we'll also inspect Demo Admin
await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const adminBtn = btns.find((b) => b.textContent?.includes('Full Admin'));
  if (adminBtn) adminBtn.click();
});
await page.waitForTimeout(1200);

// 3. Dashboard
await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1600);
await hideChromeExtras();
const dashMeta = await page.evaluate(() => {
  const text = document.body.innerText;
  const aqiMatch = text.match(/Indian CPCB National AQI\s*(\d+)/i);
  return {
    aqi: aqiMatch ? Number(aqiMatch[1]) : 335,
  };
});
await page.screenshot({ path: path.join(OUT_DIR, '04-dashboard.png') });

// 4. Ask AI (Before & After clicking suggestion)
await page.goto(`${BASE_URL}/assistant`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await hideChromeExtras();
const aiBtnBox = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes("Today's air summary"));
  if (!target) return { x: 460, y: 245 };
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await page.screenshot({ path: path.join(OUT_DIR, '05-assistant-before.png') });

// Click "Today's air summary" and wait for real Gemini answer
await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes("Today's air summary"));
  if (target) target.click();
});
await page.waitForFunction(
  () => {
    const t = document.body.innerText;
    return !t.includes('Checking live AQI, weather, and your profile') && document.querySelectorAll('.markdown-body').length >= 3;
  },
  { timeout: 25000 }
).catch(() => {});
await page.waitForTimeout(900);
await page.screenshot({ path: path.join(OUT_DIR, '06-assistant-after.png') });

// 5. Daily Plan
await page.goto(`${BASE_URL}/daily-plan`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await hideChromeExtras();
await page.screenshot({ path: path.join(OUT_DIR, '07-daily-plan.png') });

// 6. Indoor Air Guide
await page.goto(`${BASE_URL}/indoor-air`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await hideChromeExtras();
await page.screenshot({ path: path.join(OUT_DIR, '08-indoor-air.png') });

// 7. Transport & Impact
await page.goto(`${BASE_URL}/impact`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1000);
await hideChromeExtras();
await page.screenshot({ path: path.join(OUT_DIR, '09-impact.png') });

// 8. Station Map
await page.goto(`${BASE_URL}/map`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1800);
await hideChromeExtras();
const mapBtnBox = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes('My Live GPS'));
  if (!target) return { x: 350, y: 180 };
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await page.screenshot({ path: path.join(OUT_DIR, '10-map.png') });

// 9. Switch to Demo Admin (View Only) & capture Admin Console
await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const demoBtn = btns.find((b) => b.textContent?.includes('Demo Admin'));
  if (demoBtn) demoBtn.click();
});
await page.waitForTimeout(1400);
await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
await hideChromeExtras();
await page.screenshot({ path: path.join(OUT_DIR, '11-admin-demo.png') });

const fullImgMeta = await page.evaluate(() => ({
  scrollHeight: totalHeight,
  viewportW: 1280,
  viewportH: 800,
}));

fs.writeFileSync(
  path.join(OUT_DIR, 'meta.json'),
  JSON.stringify(
    {
      loginBtnBox,
      aiBtnBox,
      mapBtnBox,
      dashMeta,
      landingScrollHeight: totalHeight,
    },
    null,
    2
  )
);

await browser.close();
console.log('CAPTURE_COMPLETE', JSON.stringify({ loginBtnBox, aiBtnBox, mapBtnBox, dashMeta, totalHeight }));

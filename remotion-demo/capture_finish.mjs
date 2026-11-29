import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = 'http://localhost:3000';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/shots');
fs.mkdirSync(OUT_DIR, { recursive: true });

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
  deviceScaleFactor: 2,
  geolocation: { latitude: 28.6139, longitude: 77.209 },
  permissions: ['geolocation'],
});

const page = await context.newPage();

const hideChromeExtras = async () => {
  await page.addStyleTag({
    content: `
      * { cursor: none !important; }
      ::-webkit-scrollbar { display: none !important; }
    `,
  });
};

// Re-measure coords quickly & capture 10-map + 11-admin-demo
await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);
const loginBtnBox = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes('Demo Admin'));
  if (!target) return { x: 840, y: 310 };
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});

// Log in as Full Admin briefly for map, then Demo Admin for admin
await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const adminBtn = btns.find((b) => b.textContent?.includes('Full Admin'));
  if (adminBtn) adminBtn.click();
});
await page.waitForTimeout(1000);

await page.goto(`${BASE_URL}/dashboard`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2200);
const dashMeta = await page.evaluate(() => {
  const text = document.body.innerText;
  const aqiMatch = text.match(/Indian CPCB National AQI\s*(\d+)/i);
  const pmMatch = text.match(/PM2\.5\s*\(Fine Particulate\)[\s\S]*?(\d+(?:\.\d+)?)\s*µg/i);
  return {
    aqi: aqiMatch ? Number(aqiMatch[1]) : 335,
    pm25: pmMatch ? Number(pmMatch[1]) : 165.3,
  };
});

await page.goto(`${BASE_URL}/assistant`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1400);
const aiBtnBox = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes("Today's air summary"));
  if (!target) return { x: 460, y: 245 };
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});

await page.goto(`${BASE_URL}/map`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(3200);
await hideChromeExtras();
const mapBtnBox = await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const target = btns.find((b) => b.textContent?.includes('My Live GPS'));
  if (!target) return { x: 350, y: 180 };
  const r = target.getBoundingClientRect();
  return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) };
});
await page.screenshot({ path: path.join(OUT_DIR, '10-map.png') });

await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(800);
await page.evaluate(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const demoBtn = btns.find((b) => b.textContent?.includes('Demo Admin'));
  if (demoBtn) demoBtn.click();
});
await page.waitForTimeout(1200);
await page.goto(`${BASE_URL}/admin`, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2200);
await hideChromeExtras();
await page.screenshot({ path: path.join(OUT_DIR, '11-admin-demo.png') });

fs.writeFileSync(
  path.join(OUT_DIR, 'meta.json'),
  JSON.stringify({ loginBtnBox, aiBtnBox, mapBtnBox, dashMeta }, null, 2)
);

await browser.close();
console.log('CAPTURE_FINISH_OK', JSON.stringify({ loginBtnBox, aiBtnBox, mapBtnBox, dashMeta }));

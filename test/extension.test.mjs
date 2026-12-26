import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const extension = fileURLToPath(new URL('../extension', import.meta.url));
const form = readFileSync(new URL('run-form.html', import.meta.url), 'utf8');
let context, page, posted;

before(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
  await context.route('https://github.com/**', (route) => {
    if (route.request().method() === 'POST') {
      posted = new URLSearchParams(route.request().postData());
      return route.fulfill({ body: 'ok' });
    }
    return route.fulfill({ contentType: 'text/html', body: form });
  });
});
after(() => context?.close());

beforeEach(async () => {
  posted = null;
  page = context.pages()[0] ?? (await context.newPage());
  await page.goto('https://github.com/o/r/actions/workflows/deploy.yml');
});

const group = () => page.getByRole('group', { name: 'What to deploy' });
const submit = () => page.getByRole('button', { name: 'Run workflow' }).click();

test('submits the ticked options as one string', async () => {
  assert.equal(await group().getByLabel('website').isChecked(), true);
  await group().getByLabel('server').check();
  await submit();
  assert.equal(posted.get('inputs[services]'), 'website,server');
  assert.deepEqual([...posted.keys()], ['branch', 'inputs[services]', 'inputs[notes]', 'inputs[region]']);
});

test('selects and clears everything', async () => {
  await group().getByRole('button', { name: 'Select all' }).click();
  assert.equal(await page.locator('#a').inputValue(), 'website,app,server');
  await group().getByRole('button', { name: 'Clear all' }).click();
  assert.equal(await page.locator('#a').inputValue(), '');
});

test('does not submit a required input with nothing ticked', async () => {
  await group().getByLabel('website').uncheck();
  await submit();
  await page.waitForTimeout(300);
  assert.equal(posted, null);
});

test('leaves other inputs and unknown defaults alone', async () => {
  assert.equal(await page.locator('#b').isVisible(), true);
  assert.equal(await page.locator('#c').isVisible(), true);
  assert.equal(await page.getByRole('group').count(), 1);
});

test('works when the form opens after the page has loaded', async () => {
  await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"]');
    const html = dialog.outerHTML;
    dialog.remove();
    document.body.innerHTML = html.replace(/<fieldset class="multi-dispatch">.*?<\/fieldset>/s, '').replace(/ data-multi-dispatch[-\w]*="[^"]*"/g, '');
  });
  await group().getByLabel('app').check();
  assert.equal(await page.locator('#a').inputValue(), 'website,app');
});

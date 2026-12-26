// What Folio's runner needs to know about Arcanum (folio/e2e/README.md). From development/:
//   node folio/e2e/run.mjs arcanum [--grep words]
// Every secret here is made up; the server is a local one with the create side open (ARCANUM_OPEN=1).
import assert from 'node:assert/strict';
import http from 'node:http';
import { seal } from '../../src/lib/crypto.ts';

const json = (body) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
const field = (page, label) => page.getByLabel(label, { exact: true }).first();
const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const toPlay = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('arcanum:mine') ?? '[]'));

export default {
  start: { env: ({ data }) => ({ ARCANUM_DATA: data, ARCANUM_OPEN: '1' }) },
  worker: false, // on purpose: nothing of a secret may ever sit in a cache
  splash: false,
  // The server counts each visitor; the runner's visitors aren't all one.
  context: (context) => context.setExtraHTTPHeaders({ 'cf-connecting-ip': `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` }),
  others: [/^http:\/\/localhost:\d+\//], // the stand-in for Cloudflare Access, on this machine
  quiet: [/404.*api\/s\//], // a spent secret answers 404 by design
  async setup({ base }) {
    const make = async (text = 'made-up-secret', pass = null) => {
      const s = await seal(text, pass);
      const made = await (await fetch(`${base}/api/secrets`, json({ blob: s.blob, iv: s.iv, pass: s.pass, span: 'day' }))).json();
      return { ...made, path: `/s/${made.id}`, fragment: `#k=${s.fragment}`, link: `/s/${made.id}#k=${s.fragment}` };
    };
    const state = async (id) => (await (await fetch(`${base}/api/s/${id}`)).json()).state;
    return { make, state, one: await make(), locked: await make('made-up', 'open sesame'), mine: [await make(), await make()] };
  },
  align: ['.bar', '.sheet'],
  pages: [
    { name: 'create', align: ['.bar', '.sheet, .aside'], path: '/', ready: '.main.split h1', offline: false },
    { name: 'your links', path: '/mine', ready: '.sheet h1', offline: false },
    { name: 'how', align: ['.bar', '.doc'], path: '/how', ready: 'main h1', offline: false },
    { name: 'secret', align: 'a small card in the middle; the bar keeps the page\'s width', path: (d) => d.one.link, ready: 'main ewo-button', offline: false },
    { name: 'secret with a passphrase', align: 'a small card in the middle; the bar keeps the page\'s width', path: (d) => d.locked.link, ready: 'main ewo-field', offline: false },
    { name: 'gone', align: 'a small card in the middle; the bar keeps the page\'s width', path: '/s/0123456789abcdef#k=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA', ready: 'main .card.narrow', offline: false },
  ],
  storage: [
    {
      key: 'arcanum:mine',
      value: ({ mine } = {}) => [0, 1].map((n) => ({ id: mine?.[n].id ?? `000000000000000${n}`, owner: mine?.[n].owner ?? 'o', name: `For Alex ${n}`, created: Date.now(), expires: Date.now() + 80_000_000, state: 'sealed' })),
      id: (e) => e?.id,
      page: 'your links',
      precious: true, // the owner token is the only way to take a secret back
      save: async (page, t) => {
        await page.goto(t.base);
        await field(page, 'The secret').fill('made up');
        await button(page, 'Seal it').click();
        await button(page, 'Copy the link').waitFor();
        await page.goto(`${t.base}/mine`);
        await page.locator('.sheet h1').waitFor();
      },
    },
    { key: 'arcanum:theme', value: 'dark' },
  ],

  tests: {
    'sealed here, opened there, gone after that': async (t) => {
      const page = await t.page(t.PHONE);
      await page.goto(t.base);
      await field(page, 'The secret').fill('Tr0ub4dor & <b>line</b>\nsecond line  ');
      await button(page, 'Seal it').click();
      const link = await page.locator('.link').innerText();
      const reader = await t.page(t.PHONE);
      await reader.goto(link);
      await button(reader, 'Break the seal').click();
      assert.equal(await reader.locator('pre').evaluate((e) => e.textContent), 'Tr0ub4dor & <b>line</b>\nsecond line  ');
      const late = await t.page(t.PHONE);
      await late.goto(link);
      await late.getByText('The seal is already broken').waitFor();
      await button(page, 'Links (1)').click();
      await button(page, 'Leave anyway').click(); // taken by hand here, so the page asks
      await page.locator('.state.opened').waitFor();
    },
    'the passphrase switched on and left empty does not seal without one': async (t) => {
      const page = await t.page(t.PHONE);
      await page.goto(t.base);
      await field(page, 'The secret').fill('made up');
      await page.locator('ewo-switch').click();
      await button(page, 'Seal it').click();
      await page.waitForTimeout(1200);
      assert.equal(await page.locator('.link').count(), 0, 'a link came out that opens without a passphrase');
      assert.equal(await field(page, 'The secret').inputValue(), 'made up');
    },
    'a passphrase left empty does not spend the secret': async (t) => {
      const s = await t.data.make('made up', 'sesame');
      const page = await t.page(t.PHONE);
      await page.goto(t.base + s.link);
      await button(page, 'Break the seal').click();
      await page.waitForTimeout(1200);
      assert.equal(await t.data.state(s.id), 'sealed');
      await field(page, 'Passphrase').fill('wrong');
      await button(page, 'Break the seal').click();
      await page.getByText(/does not open it/).waitFor();
      await field(page, 'Passphrase').fill('sesame');
      await button(page, 'Break the seal').click();
      await page.locator('pre').waitFor();
    },
    'a link that lost its end says so before the secret is spent': async (t) => {
      const s = await t.data.make('made up', 'sesame');
      const page = await t.page(t.PHONE);
      await page.goto(t.base + s.path + s.fragment.split('.')[0]);
      await page.getByText(/This link is damaged/).waitFor({ timeout: 4000 });
      assert.equal(await page.getByRole('button', { name: 'Break the seal' }).count(), 0, 'the button would spend a secret this link cannot open');
    },
    'the whole link pasted over a cut one opens': async (t) => {
      const s = await t.data.make();
      const page = await t.page(t.PHONE);
      await page.goto(t.base + s.path);
      await page.getByText(/This link is damaged/).waitFor();
      await page.evaluate((hash) => (location.hash = hash), s.fragment);
      await button(page, 'Break the seal').waitFor({ timeout: 4000 });
    },
    'no connection while the page asks: not called gone, and it goes on by itself': async (t) => {
      t.quiet(/ERR_FAILED|Load failed|access control|Failed to fetch/);
      const s = await t.data.make();
      const page = await t.page(t.PHONE);
      await page.route('**/api/s/*', (route) => route.abort());
      await page.goto(t.base + s.link);
      await page.waitForTimeout(900);
      assert.equal(await page.getByText(/already broken|damaged/).count(), 0);
      assert.ok((await page.locator('main').innerText()).trim().length > 3, 'nothing but dots');
      await page.unroute('**/api/s/*');
      await button(page, 'Break the seal').waitFor({ timeout: 9000 });
    },
    'a server that is busy or restarting is not a broken seal': async (t) => {
      t.quiet(/502|429/);
      const s = await t.data.make();
      const page = await t.page(t.PHONE);
      let down = true;
      await page.route('**/api/s/*', (route) => (down ? route.fulfill({ status: 502, body: 'bad gateway' }) : route.continue()));
      await page.goto(t.base + s.link);
      await page.waitForTimeout(700);
      assert.equal(await page.getByText('The seal is already broken').count(), 0, 'a 502 reads as gone');
      down = false;
      await button(page, 'Break the seal').waitFor({ timeout: 9000 });
      await page.route('**/api/s/*/open', (route) => route.fulfill({ status: 429, contentType: 'application/json', body: '{"error":"slow down"}' }));
      await button(page, 'Break the seal').click();
      await page.waitForTimeout(700);
      assert.equal(await page.getByText(/already broken|damaged/).count(), 0, 'a 429 reads as gone or damaged');
      await page.unroute('**/api/s/*/open');
      await button(page, 'Break the seal').click();
      await page.locator('pre').waitFor();
    },
    'no connection at the press: the link is not called damaged': async (t) => {
      t.quiet(/ERR_FAILED|Load failed|access control|Failed to fetch/);
      const s = await t.data.make();
      const page = await t.page(t.PHONE);
      await page.goto(t.base + s.link);
      await button(page, 'Break the seal').waitFor();
      await page.route('**/open', (route) => route.abort());
      await button(page, 'Break the seal').click();
      await page.waitForTimeout(700);
      assert.equal(await page.getByText(/damaged|already broken/).count(), 0);
      await page.unroute('**/open');
      await button(page, 'Break the seal').click();
      await page.locator('pre').waitFor();
    },
    'the answer to the open gets lost: the same page gets it on the next press, another finds nothing': async (t) => {
      t.quiet(/ERR_FAILED|Load failed|access control|Failed to fetch/);
      const s = await t.data.make('made up');
      const page = await t.page(t.PHONE);
      await page.goto(t.base + s.link);
      await button(page, 'Break the seal').waitFor();
      await page.route('**/open', async (route) => { await route.fetch(); await route.abort(); }, { times: 1 });
      await button(page, 'Break the seal').click();
      await page.getByText(/press again within a minute/).waitFor();
      assert.equal(await t.data.state(s.id), 'gone');
      const got = page.waitForResponse('**/got');
      await button(page, 'Break the seal').click();
      assert.equal(await page.locator('pre').innerText(), 'made up');
      await got;
    },
    'leaving with the link uncopied asks first': async (t) => {
      const page = await t.page(t.PHONE);
      await page.goto(`${t.base}/how`);
      await page.locator('.wordmark').click();
      const make = async () => {
        await field(page, 'The secret').fill('made up');
        await button(page, 'Seal it').click();
        await button(page, 'Copy the link').waitFor();
      };
      const asked = page.getByText(/isn’t copied yet/);
      await make();
      const link = await page.locator('.link').innerText();
      await button(page, 'How').click();
      await asked.waitFor();
      await page.goBack();
      await page.waitForTimeout(400);
      assert.equal(await page.locator('.link').innerText(), link, 'the link is gone without an answer');
      assert.equal(new URL(page.url()).pathname, '/');
      await button(page, 'Leave anyway').click();
      await page.getByText('How Arcanum works').waitFor();
      await page.locator('.wordmark').click();
      await make();
      await button(page, 'Seal another').click();
      await asked.waitFor();
      // By hand is as good as the button: the question goes, and nothing asks again.
      await page.locator('.link').dispatchEvent('copy');
      await asked.waitFor({ state: 'detached' });
      await button(page, 'Seal another').click();
      await field(page, 'The secret').waitFor();
      await make();
      await button(page, 'Seal another').click();
      await asked.waitFor();
      await page.evaluate(() => (navigator.clipboard.writeText = () => Promise.resolve()));
      await button(page, 'Copy the link').click();
      await asked.waitFor({ state: 'detached' });
      await button(page, 'How').click();
      await page.getByText('How Arcanum works').waitFor();
    },
    'taking one back that did not go through keeps it on the list': async (t) => {
      t.quiet(/502/);
      const s = await t.data.make();
      const page = await t.page({ ...t.PHONE, storage: { 'arcanum:mine': JSON.stringify([{ id: s.id, owner: s.owner, name: 'For Alex', created: Date.now(), expires: s.expires, state: 'sealed' }]) } });
      await page.goto(`${t.base}/mine`);
      await page.route('**/api/withdraw', (route) => route.fulfill({ status: 502, body: '' }));
      await button(page, 'Take back').click();
      await page.waitForTimeout(700);
      assert.equal(await t.data.state(s.id), 'sealed');
      assert.equal(await page.getByText('For Alex').count(), 1, 'off the list, while the link still works');
      await page.unroute('**/api/withdraw');
      await button(page, 'Take back').click();
      await t.until(async () => (await t.data.state(s.id)) === 'gone', 'taken back');
    },
    'two tabs: a secret sealed in one stays on the list when the other saves': async (t) => {
      const one = await t.page(t.PHONE);
      await one.goto(t.base);
      const two = await one.context().newPage();
      await two.goto(t.base);
      for (const page of [one, two]) {
        await field(page, 'The secret').fill('made up');
        await button(page, 'Seal it').click();
        await button(page, 'Copy the link').waitFor();
      }
      assert.equal((await toPlay(two)).length, 2);
      await button(one, 'Links (2)').waitFor({ timeout: 4000 });
    },
    'taking back what somebody opened a moment ago says so': async (t) => {
      const s = await t.data.make();
      const page = await t.page({ ...t.PHONE, storage: { 'arcanum:mine': JSON.stringify([{ id: s.id, owner: s.owner, name: 'For Alex', created: Date.now(), expires: s.expires, state: 'sealed' }]) } });
      await page.goto(`${t.base}/mine`);
      await button(page, 'Take back').waitFor();
      await fetch(`${t.base}/api/s/${s.id}/open`, { method: 'POST' });
      await button(page, 'Take back').click();
      await page.locator('.state.opened').waitFor({ timeout: 4000 });
    },
    'opened stays opened after the server has forgotten it': async (t) => {
      const page = await t.page({ ...t.PHONE, storage: { 'arcanum:mine': JSON.stringify([{ id: 'abcdefabcdefabcd', owner: 'x', name: 'For Alex', created: 1, expires: 2, state: 'opened', opened: 2 }]) } });
      await page.goto(`${t.base}/mine`);
      await page.waitForTimeout(700);
      assert.equal(await page.locator('.state.opened').count(), 1);
    },
    'the sign-in ran out: the page says so and keeps the secret': async (t) => {
      // As Cloudflare Access does it: the page is still open, and its requests are sent to a login elsewhere.
      const edge = http.createServer(async (req, res) => {
        if (req.url === '/api/secrets') return void res.writeHead(302, { location: 'http://127.0.0.1:9/login' }).end();
        const from = await fetch(t.base + req.url);
        res.writeHead(from.status, { 'content-type': from.headers.get('content-type') ?? 'text/plain' }).end(Buffer.from(await from.arrayBuffer()));
      });
      await new Promise((done) => edge.listen(0, 'localhost', done));
      const page = await t.page(t.PHONE);
      await page.goto(`http://localhost:${edge.address().port}/`);
      await field(page, 'The secret').fill('made up');
      await button(page, 'Seal it').click();
      await page.getByText(/sign-in ran out/).waitFor({ timeout: 4000 });
      assert.equal(await field(page, 'The secret').inputValue(), 'made up');
      edge.close();
      edge.closeAllConnections();
    },
    'a German device can switch to English': async (t) => {
      const page = await t.page({ ...t.PHONE, lang: null, locale: 'de-DE' });
      await page.goto(t.base);
      await page.evaluate(() => localStorage.removeItem('ewo:lang'));
      await page.reload();
      await page.getByText('Das Geheimnis').first().waitFor();
      await page.getByRole('radio', { name: 'EN' }).click();
      await page.getByText('The secret').first().waitFor({ timeout: 4000 });
    },
    'a copy the browser refuses marks the text instead': async (t) => {
      const s = await t.data.make('made up');
      const page = await t.page(t.PHONE);
      await page.addInitScript(() => (navigator.clipboard.writeText = () => Promise.reject(new Error('no'))));
      await page.goto(t.base + s.link);
      await button(page, 'Break the seal').click();
      await button(page, 'Copy').click();
      await t.until(() => page.evaluate(() => getSelection().toString() === 'made up'), 'the secret marked', 3000);
    },
    'a missing file is a 404, an old one is kept for good': async (t) => {
      assert.equal((await fetch(`${t.base}/assets/index-gone1234.js`)).status, 404);
      assert.equal((await fetch(`${t.base}/nowhere`)).status, 404);
      assert.equal((await fetch(`${t.base}/%`)).status, 404);
      const file = /\/assets\/[^"]+\.js/.exec(await (await fetch(t.base)).text())[0];
      assert.match((await fetch(t.base + file)).headers.get('cache-control'), /immutable/);
    },
  },
};

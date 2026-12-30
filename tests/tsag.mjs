// Цаг сонголт: харагдсан = хуулсан = илгээсэн үг мөн үү, өнгөрсөн цаг үлдэхгүй юу.
// Хэрэглээ: node tests/tsag.mjs   (гаднын бүх хүсэлтийг хаана, цагийг 15:45-аар тогтооно)
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'C:/Users/dulgu/Desktop/Claude/Dokay-AI-Office/node_modules/playwright');
const root = path.resolve(process.argv[2] || path.join(import.meta.dirname, '..'));   // өөр хувилбар шалгах бол замыг нь өгнө
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0]));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404).end(); return; }
  r.setHeader('Content-Type', TYPE[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).pipe(r);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const O = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
let n = 0;
const T = (v, m) => { assert.ok(v, m); n++; };

// Загвар бүрийн товч, мөрийн нэр
const S = {
  index:    { yes: 'yes',    days: 'days', times: 'times', places: 'places', reply: 'whenActions', msg: 'picked', send: 'send', copy: 'copy' },
  envelope: { first: 'seal', yes: 'yes', days: 'days', times: 'times', places: 'places', reply: 'reply', msg: 'msg', send: 'send', copy: 'copy' },
  scratch:  { yes: 'yesBtn', days: 'days', times: 'hours', places: 'places', reply: 'plan',  msg: 'msg', send: 'sendBtn', copy: 'copyBtn', always: true },
  stars:    { yes: 'yes',    days: 'days', times: 'times', places: 'places', reply: 'reply', msg: 'msg', send: 'send', copy: 'copy' },
  ticket:   { first: 'open', yes: 'yes', days: 'cDay', times: 'cTime', places: 'cPlace', reply: 'reply', msg: 'msg', send: 'send', copy: 'copy', tear: true },
};
async function open(name, clock) {
  const c = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await c.addInitScript(iso => {
    const shift = new Date(iso).getTime() - Date.now(), D = Date;
    window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + shift); } static now() { return D.now() + shift; } };
    window.__copied = []; window.__sent = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async t => { if (window.__deny) throw new Error('хориотой'); window.__copied.push(t); } } });
    document.execCommand = () => false;
  }, clock);
  await c.route('**/*', r => r.request().url().startsWith(O) ? r.continue() : r.abort());
  const p = await c.newPage(); p.E = [];
  p.on('pageerror', e => p.E.push(e.message));
  await p.goto(`${O}/${name}.html`); await p.waitForTimeout(350);
  await p.evaluate(() => { const real = InvitationMusic.sendReply; InvitationMusic.sendReply = (t, ph, ms, b) => { window.__sent.push(t); return real(t, '', ms, b); }; });
  const s = S[name];
  p.tap1 = id => p.evaluate(id => document.getElementById(id).click(), id);
  p.pick = (row, text) => p.evaluate(([row, text]) => {
    const b = [...document.getElementById(row).querySelectorAll('button')].find(x => x.textContent.startsWith(text));
    if (!b) throw new Error(`«${text}» алга: ${row}`);
    if (b.disabled) throw new Error(`«${text}» идэвхгүй: ${row}`);
    b.click();
  }, [s[row], text]);
  p.labels = row => p.evaluate(id => [...document.getElementById(id).querySelectorAll('button')].filter(b => !b.disabled).map(b => b.textContent.trim()), s[row]);
  p.shown = () => p.evaluate(id => { const e = document.getElementById(id); return !!e.offsetParent || e.getClientRects().length > 0; }, s.reply);
  p.text = id => p.evaluate(id => document.getElementById(id).textContent.trim(), s[id]);
  if (s.first) { await p.tap1(s.first); await p.waitForTimeout(2600); }
  await p.tap1(s.yes); await p.waitForTimeout(name === 'stars' ? 2900 : 1500);
  return p;
}
const BAD = /null|undefined|NaN|Invalid/;

for (const name of Object.keys(S)) {
  const s = S[name], p = await open(name, '2026-12-30T15:45:00');
  const early = (await p.labels('times'))[0];            // 12:00 эсвэл 13:00
  await p.pick('days', 'Маргааш'); await p.pick('times', early); await p.pick('places', 'Кино');
  if (!s.tear) {
    T(await p.shown(), `${name}: гурвуулаа сонгоход хариу гарна`);
    T((await p.text('msg')).includes(early), `${name}: маргаашийн ${early} бичигдэнэ`);
  }
  // Маргаашийн 12:00-г сонгочихоод өдрөө өнөөдөр болгов: тэр цаг өнгөрчихсөн
  await p.pick('days', 'Өнөөдөр');
  const body = await p.evaluate(() => document.body.innerText);
  T(!BAD.test(body), `${name}: дэлгэцэд null үгүй`);
  T(!(await p.labels('times')).includes(early), `${name}: өнгөрсөн ${early} сонгогдохгүй`);
  if (s.tear) T(await p.evaluate(() => document.getElementById('tear').disabled), `${name}: цаггүй бол урагдахгүй`);
  else if (s.always) T(!(await p.text('msg')).includes(early), `${name}: хуучин цаг үгэнд үлдэхгүй`);
  else T(!await p.shown(), `${name}: цаг хүчингүй болоход хариу нуугдана`);

  await p.pick('times', '19:00');
  if (s.tear) { await p.tap1('tear'); await p.waitForTimeout(2200); }
  T(await p.shown(), `${name}: цагаа дахин сонгоход хариу эргэж гарна`);
  await p.tap1(s.copy); await p.waitForTimeout(80);
  await p.tap1(s.send); await p.waitForTimeout(80);
  const [copied, sent] = await p.evaluate(() => [window.__copied.at(-1), window.__sent.at(-1)]);
  T(copied && copied === sent, `${name}: хуулсан ба илгээсэн үг адил: ${copied} | ${sent}`);
  T(/Өнөөдөр 19:00 цагт/.test(copied) && !BAD.test(copied), `${name}: «${copied}»`);
  if (name !== 'index') T(await p.text('msg') === copied, `${name}: харагдсан үг нь хуулсантай адил`);
  if (!s.tear) {
    T(/✓/.test(await p.text('copy')) && /✓/.test(await p.text('send')), `${name}: хуулагдсаныг хэлнэ`);
    await p.pick('places', (await p.labels('places')).at(-1));   // өөр газар
    T(!/✓/.test(await p.text('copy') + await p.text('send')), `${name}: сонголт өөрчлөгдөхөд «Хуулагдлаа ✓» арилна`);
    await p.evaluate(() => { window.__deny = true; }); await p.tap1(s.copy); await p.waitForTimeout(120);
    T(!/✓/.test(await p.text('copy')) && await p.evaluate(() => /чадсангүй|цагт/.test(document.body.innerText)), `${name}: хуулж чадаагүй бол «✓» гэхгүй`);
    await p.evaluate(() => { window.__deny = false; }); await p.tap1(s.copy); await p.waitForTimeout(80);
    const again = await p.evaluate(() => window.__copied.at(-1));
    T(again !== copied && !BAD.test(again) && /✓/.test(await p.text('copy')), `${name}: шинэ үг хуулагдана: ${again}`);
  }
  T(!p.E.length, `${name}: алдаагүй ${p.E}`);
  await p.context().close();

  // Орой нээвэл өнөөдрийн өнгөрсөн цаг санал болгохгүй
  const q = await open(name, '2026-12-30T21:30:00');
  const days = await q.labels('days');
  if (days.some(d => d.startsWith('Өнөөдөр'))) { await q.pick('days', 'Өнөөдөр'); T(!(await q.labels('times')).some(t => /^\d/.test(t)), `${name}: 21:30-д өнгөрсөн цаг алга`); }
  else T(days[0].startsWith('Маргааш'), `${name}: 21:30-д маргаашаас эхэлнэ`);
  T(!q.E.length, `${name}: орой алдаагүй ${q.E}`);
  await q.context().close();
}
await browser.close(); srv.close();
console.log(`tsag: ${n} шалгалт тэнцэв (${Object.keys(S).join(', ')})`);

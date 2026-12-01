// Ziggurat for Scriptable (iOS). Your money, on your home screen. No server, no account, no network.
//
// What it does
//   Run from a Shortcuts automation with a parameter  -> logs one purchase (Apple Pay tap or bank SMS)
//   As a home-screen widget (small or medium)          -> safe to spend today, this week, no-spend days
//   As a lock-screen widget                            -> one line: today's number and what's left this week
//   Open it in the app (or tap the widget)             -> full screen: Can I buy this?, log cash, week,
//                                                         cycle, last week's review, leaks, undo
//
// Everything is stored in iCloud Drive/Scriptable/ziggurat_log.csv
// (columns: at, amount, currency, merchant, source, note). ziggurat.py reads the same file on your Mac.
//
// Do not edit the CONFIG block by hand: run `python3 ziggurat.py widget` and it is written from your config.

// @@CONFIG_START
const CONFIG = {
  "currency": "USD",
  "locale": "en-US",
  "monthlyCap": 1500,
  "weeklyRelease": 350,
  "holdOver": 250,
  "payDay": 25,
  "staleHours": 36,
  "bigPurchaseKeywords": ["car", "vehicle", "motorbike"],
  "rules": [["^payroll", "Salary"], ["bean|coffee|cafe", "Coffee"]],
  "groups": {"Salary": "income", "Coffee": "want", "Cash": "want", "Other": "want"}
};
// @@CONFIG_END

const FILE = 'ziggurat_log.csv';
const SAME_MIN = 20;              // Apple Pay + SMS for the same amount within 20 minutes = one purchase
const NEEDS_PER_DAY_DEFAULT = 25; // used until the log has two weeks of needs to average

const CUR = CONFIG.currency, CAP = CONFIG.monthlyCap, WEEKLY = CONFIG.weeklyRelease, HOLD = CONFIG.holdOver;
const IOS = typeof FileManager !== 'undefined';
const fm = IOS ? FileManager.iCloud() : null;
const path = IOS ? fm.joinPath(fm.documentsDirectory(), FILE) : FILE;
const HEAD = 'at,amount,currency,merchant,source,note';

// ---------- storage ----------
function q(s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function splitCsv(line) {
  const out = []; let cur = '', inq = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inq) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') inq = false; else cur += c; }
    else if (c === '"') inq = true; else if (c === ',') { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur); return out;
}
async function load() {
  if (!fm.fileExists(path)) return [];
  if (!fm.isFileDownloaded(path)) await fm.downloadFileFromiCloud(path);
  return fm.readString(path).split('\n').slice(1).filter(l => l.trim()).map(l => {
    const f = splitCsv(l);
    return { at: f[0], amount: Number(f[1]) || 0, currency: f[2] || CUR, merchant: f[3] || '', source: f[4] || '', note: f[5] || '' };
  });
}
function save(all) {
  fm.writeString(path, [HEAD].concat(all.map(e => [e.at, e.amount.toFixed(2), e.currency, e.merchant, e.source, e.note].map(q).join(','))).join('\n') + '\n');
}

// ---------- parsing ----------
function pad(n) { return String(n).padStart(2, '0'); }
function stamp(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
function toDate(s) { const m = String(s).match(/(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/); return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) : new Date(0); }
function num(s) {
  s = String(s == null ? '' : s).replace(/[^\d.,]/g, '').replace(/^[.,]+|[.,]+$/g, '');
  if (!s) return NaN;
  if (s.indexOf('.') >= 0) s = s.replace(/,/g, '');
  else if (/,\d{1,2}$/.test(s)) s = s.replace(/,(\d{1,2})$/, '.$1').replace(/,/g, '');
  else s = s.replace(/,/g, '');
  return parseFloat(s);
}
const SYMBOLS = { '$': 'USD', '€': 'EUR', '£': 'GBP', '¥': 'JPY', '₹': 'INR' };
function currencyOf(s) {
  s = String(s || '');
  const m = s.toUpperCase().match(/\b([A-Z]{3})\b/);
  if (m) return m[1];
  for (const k in SYMBOLS) if (s.indexOf(k) >= 0) return SYMBOLS[k];
  return CUR;
}
// Apple Pay (Wallet "Transaction" automation): {"source":"applepay","amount":"$12.50","merchant":"..."}
function fromApplePay(p) {
  const amount = num(p.amount);
  if (!(amount > 0)) return { skip: 'no amount in "' + p.amount + '"' };
  return { amount, currency: currencyOf(p.amount), merchant: String(p.merchant || '').trim(), source: 'applepay' };
}
// Bank SMS (Message automation): {"source":"sms","text":"..."}
function fromSms(text) {
  text = String(text || '');
  if (/\botp\b|one[- ]time|passcode|verification|credited|received|refund|reversal|reversed|declined|failed|unsuccessful|deposit/i.test(text)) return { skip: 'not a purchase' };
  const cur = '(\\b[A-Z]{3}\\b|[$€£¥₹])', amt = '(\\d[\\d,]*(?:\\.\\d{1,2})?)';
  let m = text.match(new RegExp(cur + '\\s?' + amt)), amount, currency;
  if (m) { amount = num(m[2]); currency = currencyOf(m[1]); }
  else { m = text.match(new RegExp(amt + '\\s?' + cur)); if (m) { amount = num(m[1]); currency = currencyOf(m[2]); } }
  if (!(amount > 0)) return { skip: 'no amount found' };
  const mm = text.match(/\b(?:at|to)\s+(.+?)(?=\s+on\s|\s+using\s|\s+with\s|\.\s|\.$|,|\s+-\s|$)/i);
  return { amount, currency, merchant: mm ? mm[1].trim().slice(0, 60) : '', source: 'sms' };
}
function parseParam(p) {
  if (typeof p === 'string') { try { const j = JSON.parse(p); if (j && typeof j === 'object') p = j; } catch (e) {} }
  if (typeof p === 'string') return fromSms(p);
  if (!p || typeof p !== 'object') return { skip: 'nothing to log' };
  const src = String(p.source || '').toLowerCase();
  if (src === 'sms' || (!p.amount && p.text)) return fromSms(p.text);
  if (src === 'cash') { const a = num(p.amount); return a > 0 ? { amount: a, currency: CUR, merchant: String(p.merchant || ''), source: 'cash', note: String(p.note || '') } : { skip: 'no amount' }; }
  return fromApplePay(p);
}
function addEntry(all, e, now) {
  now = now || new Date();
  const dup = all.slice().reverse().find(x => x.source !== e.source && x.source !== 'cash' && e.source !== 'cash' &&
    x.currency === e.currency && Math.abs(x.amount - e.amount) < 0.01 && Math.abs(now - toDate(x.at)) <= SAME_MIN * 60000);
  if (dup) { if (!dup.merchant && e.merchant) dup.merchant = e.merchant; return { added: false, entry: dup }; }
  const entry = { at: stamp(now), amount: e.amount, currency: e.currency, merchant: e.merchant || '', source: e.source, note: e.note || '' };
  all.push(entry); return { added: true, entry };
}

// ---------- categories (written from your config's rules) ----------
const RULES = CONFIG.rules.map(r => [new RegExp(r[0], 'i'), r[1]]);
function categorize(m) { for (const [re, cat] of RULES) if (re.test(m)) return cat; return 'Other'; }
function catOf(e) { return e.source === 'cash' ? 'Cash' : e.merchant ? categorize(e.merchant.trim()) : 'Other'; }
function groupOf(c) { return CONFIG.groups[c] || 'want'; }
function isSpend(e) { const g = groupOf(catOf(e)); return e.currency === CUR && (g === 'need' || g === 'want'); }

// ---------- dates ----------
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
let NF; try { NF = new Intl.NumberFormat(CONFIG.locale, { style: 'currency', currency: CUR, maximumFractionDigits: 0 }); } catch (e) { NF = null; }
function fmt(n) { return NF ? NF.format(Math.round(n)) : CUR + ' ' + Math.round(n).toLocaleString(); }
function ymd(d) { return stamp(d).slice(0, 10); }
function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function weekMon(d) { const m = dayStart(d); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; }
function dshort(d) { return d.getDate() + ' ' + MONTH[d.getMonth()].slice(0, 3); }
function payOn(y, m) { const last = new Date(y, m + 1, 0).getDate(); return new Date(y, m, Math.min(CONFIG.payDay, last)); }
function cycleOf(d) {
  let s = payOn(d.getFullYear(), d.getMonth());
  if (dayStart(d) < s) s = payOn(d.getFullYear(), d.getMonth() - 1);
  return { start: s, end: payOn(s.getFullYear(), s.getMonth() + 1), cap: CAP, name: MONTH[s.getMonth()] };
}

// ---------- the numbers (same maths as the dashboard) ----------
function compute(all, now) {
  now = now || new Date();
  const t = dayStart(now), c = cycleOf(now), tk = ymd(t);
  const rows = all.filter(isSpend).map(e => Object.assign({ day: e.at.slice(0, 10), cat: catOf(e) }, e));
  const D = {}; rows.forEach(e => { D[e.day] = (D[e.day] || 0) + e.amount; });
  const s0 = ymd(c.start), s1 = ymd(c.end), cyc = rows.filter(e => e.day >= s0 && e.day < s1);
  const spent = cyc.reduce((s, e) => s + e.amount, 0), left = c.cap - spent;
  const days = Math.max(1, Math.round((c.end - t) / 864e5)), perDay = left / days;
  const mon = weekMon(t), wFrom = ymd(c.start > mon ? c.start : mon);
  const wTotal = rows.filter(e => e.day >= wFrom).reduce((s, e) => s + e.amount, 0);
  const wLeft = WEEKLY - wTotal, wDays = 7 - ((t.getDay() + 6) % 7);
  const todaySpent = D[tk] || 0, wk = Math.min(wLeft, Math.max(0, left));
  const wk0 = Math.min(wLeft + todaySpent, Math.max(0, left + todaySpent)), share = Math.max(0, Math.min((left + todaySpent) / days, wk0 / wDays));
  const safeToday = Math.max(0, share - todaySpent);
  let free = 0, past = 0;
  for (let d = new Date(mon); d < t; d = addDays(d, 1)) { past++; if (!(D[ymd(d)] > 0)) free++; }
  const lm = addDays(mon, -7), l0 = ymd(lm), l1 = ymd(mon), cats = {};
  let lTotal = 0, lFree = 0;
  for (let d = new Date(lm); d < mon; d = addDays(d, 1)) { const v = D[ymd(d)] || 0; lTotal += v; if (!(v > 0)) lFree++; }
  rows.forEach(e => { if (e.day >= l0 && e.day < l1) cats[e.cat] = (cats[e.cat] || 0) + e.amount; });
  const topCat = Object.keys(cats).sort((a, b) => cats[b] - cats[a])[0] || '';
  const firstAt = all.reduce((m, e) => (!m || e.at < m ? e.at : m), '');
  const first = firstAt ? weekMon(addDays(toDate(firstAt), 6)) : mon;
  let streak = 0, under = 0, weeks = 0;
  for (let w = addDays(mon, -7), i = 0; w >= first && i < 26; w = addDays(w, -7), i++) {
    let s = 0; for (let k = 0; k < 7; k++) s += D[ymd(addDays(w, k))] || 0;
    weeks++; if (s <= WEEKLY) { under++; if (streak === i) streak++; }
  }
  const lk = {}, mer = {};
  cyc.forEach(e => { if (groupOf(e.cat) !== 'want') return; lk[e.cat] = lk[e.cat] || { s: 0, n: 0 }; lk[e.cat].s += e.amount; lk[e.cat].n++;
    const k = (e.merchant || '').trim().toLowerCase(); if (k) { mer[k] = mer[k] || { name: e.merchant.trim(), s: 0, n: 0 }; mer[k].s += e.amount; mer[k].n++; } });
  const leaks = Object.keys(lk).map(k => ({ cat: k, s: lk[k].s, n: lk[k].n })).sort((a, b) => b.s - a.s);
  const repeats = Object.keys(mer).map(k => mer[k]).filter(m => m.n >= 2).sort((a, b) => b.s - a.s);
  const needRows = rows.filter(e => groupOf(e.cat) === 'need'), span = firstAt ? (now - toDate(firstAt)) / 864e5 : 0;
  const needs = span >= 14 ? needRows.reduce((s, e) => s + e.amount, 0) / span : NEEDS_PER_DAY_DEFAULT;
  const lastAt = all.reduce((m, e) => (e.at > m ? e.at : m), ''), staleH = lastAt ? (now - toDate(lastAt)) / 36e5 : 999;
  return { c, t, rows, cyc, spent, left, days, perDay, mon, wTotal, wLeft, wDays, wk, share, todaySpent, safeToday, free, past,
    lTotal, lFree, topCat, topAmt: cats[topCat] || 0, streak, under, weeks, leaks, repeats, lastAt, staleH, needs };
}

// ---------- Can I buy this? ----------
function buyCheck(N, a, what) {
  const rows = [], room = N.safeToday, need = N.needs;
  const rest = Math.max(1, N.wDays - 1), afterWk = N.wk - a, perAfter = afterWk / rest;
  const nextWk = WEEKLY + Math.min(0, afterWk), mDays = Math.max(1, N.days - 1), perMonthAfter = (N.left - a) / mDays;
  rows.push({ ok: a <= room ? 'ok' : 'no', t: 'Today', d: a <= room ? "fits today's " + fmt(room) : fmt(a - room) + " more than today's " + fmt(room) });
  rows.push({ ok: perAfter >= need ? (a <= room ? 'ok' : 'wn') : 'no', t: 'Rest of this week after it',
    d: afterWk < 0 ? 'nothing left' : fmt(perAfter) + ' a day for ' + rest + ' day' + (rest === 1 ? '' : 's') + ' (needs cost about ' + fmt(need) + ')' });
  if (afterWk < 0) rows.push({ ok: 'no', t: 'Next week', d: nextWk < 0 ? 'wiped out too' : 'starts at ' + fmt(nextWk) + ' instead of ' + fmt(WEEKLY) });
  rows.push({ ok: perMonthAfter >= need ? 'ok' : 'no', t: 'Rest of the cycle after it', d: fmt(Math.max(0, perMonthAfter)) + ' a day for ' + mDays + ' days' });
  if (a > HOLD) rows.push({ ok: 'no', t: '48-hour rule (over ' + fmt(HOLD) + ')', d: 'wait first' });
  const big = CONFIG.bigPurchaseKeywords.some(k => new RegExp('\\b' + k + '\\b', 'i').test(what || ''));
  if (big) rows.push({ ok: 'no', t: 'Big-purchase rule', d: 'emergency fund full first: check the dashboard' });
  let v, bad = true;
  if (a > HOLD) v = 'Wait. Write it down and decide in 48 hours.';
  else if (a > N.left) v = 'No. It breaks your ' + fmt(N.c.cap) + ' cap: only ' + fmt(Math.max(0, N.left)) + ' left this cycle.';
  else if (afterWk < 0) v = 'No. It eats the rest of this week and ' + fmt(-afterWk) + ' of next week.';
  else if (perAfter < need) v = 'No. After it you have ' + fmt(perAfter) + ' a day until Sunday, less than your needs cost.';
  else if (a > room) v = "Not today. It is more than today's " + fmt(room) + '. Buy it and live on ' + fmt(perAfter) + ' a day until Sunday.';
  else { v = 'It fits. You still have ' + fmt(perAfter) + ' a day until Sunday. Your call.'; bad = false; }
  return { v, bad, rows, a, what: what || '' };
}

// ---------- widget ----------
const K = c => (IOS ? new Color(c) : c);
const BG = K('#0c0c0e'), OVER_BG = K('#3a1014'), INK = K('#f4f2ec'), MUTE = K('#8a8a92'),
  GOLD = K('#f2b83a'), RED = K('#ff6159'), GREEN = K('#4cc38a');
function bar(p, w) {
  const c = new DrawContext(); c.size = new Size(w, 8); c.opaque = false; c.respectScreenScale = true;
  const bg = new Path(); bg.addRoundedRect(new Rect(0, 0, w, 8), 4, 4); c.addPath(bg); c.setFillColor(new Color('#24242a')); c.fillPath();
  if (p > 0) { const fg = new Path(); fg.addRoundedRect(new Rect(0, 0, Math.max(8, Math.min(1, p) * w), 8), 4, 4); c.addPath(fg); c.setFillColor(p > 1 ? RED : p > 0.8 ? GOLD : GREEN); c.fillPath(); }
  return c.getImage();
}
function line(w, txt, size, color, bold) { const t = w.addText(txt); t.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size); t.textColor = color; t.lineLimit = 1; t.minimumScaleFactor = 0.7; return t; }
function buildWidget(all, family) {
  const N = compute(all), wide = family === 'medium' || family === 'large' || family === 'extraLarge', over = N.wLeft < 0, stale = N.staleH > CONFIG.staleHours;
  if (['small', 'medium', 'large', 'extraLarge'].indexOf(family) < 0) return lockWidget(N, family || 'accessoryRectangular', over, stale);
  const w = new ListWidget(); w.backgroundColor = over ? OVER_BG : BG; w.setPadding(14, 16, 14, 16);
  line(w, stale ? 'NOT LOGGING - CHECK AUTOMATION' : over ? 'OVER THIS WEEK' : 'SAFE TO SPEND TODAY', 11, stale || over ? RED : MUTE, true);
  w.addSpacer(2);
  const big = w.addText(over ? '-' + fmt(-N.wLeft) : fmt(N.safeToday));
  big.font = Font.boldSystemFont(wide ? 30 : 24); big.textColor = over ? RED : INK; big.minimumScaleFactor = 0.6; big.lineLimit = 1;
  line(w, over ? 'Spend nothing more until Monday' : N.todaySpent > 0 ? fmt(N.todaySpent) + ' spent today' : 'nothing spent today', 11, over ? RED : GOLD, true);
  w.addSpacer(8);
  const bw = wide ? 300 : 130, img = w.addImage(bar(N.wTotal / WEEKLY, bw)); img.imageSize = new Size(bw, 8);
  w.addSpacer(4);
  line(w, 'Week ' + fmt(N.wTotal) + ' of ' + fmt(WEEKLY) + (wide ? ', ' + fmt(Math.max(0, N.wk) / N.wDays) + ' a day to Sunday' : ''), 11, over ? RED : INK);
  line(w, 'No-spend days: ' + N.free + ' of ' + N.past, 11, MUTE);
  if (wide) line(w, N.c.name + ' cycle: ' + (N.left >= 0 ? fmt(N.left) + ' left of ' : fmt(-N.left) + ' over ') + fmt(N.c.cap) + ', ' + fmt(Math.max(0, N.perDay)) + ' a day for ' + N.days + ' days', 10, N.left < 0 ? RED : MUTE);
  w.addSpacer();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
  return w;
}
function lockWidget(N, family, over, stale) {
  const w = new ListWidget(), wkLeft = Math.max(0, N.wk);
  const head = stale ? 'NOT LOGGING' : over ? 'OVER BY ' + fmt(-N.wLeft) : 'TODAY ' + fmt(N.safeToday);
  if (family === 'accessoryInline') { w.addText(head + ' | week ' + fmt(wkLeft) + ' left'); }
  else if (family === 'accessoryCircular') {
    const a = w.addText(stale ? '!' : fmt(N.safeToday)); a.font = Font.boldSystemFont(16); a.centerAlignText(); a.minimumScaleFactor = 0.5; a.lineLimit = 1;
    const b = w.addText('today'); b.font = Font.systemFont(10); b.centerAlignText();
  } else {
    const a = w.addText(head); a.font = Font.boldSystemFont(15); a.lineLimit = 1; a.minimumScaleFactor = 0.7;
    const b = w.addText('Week ' + fmt(wkLeft) + ' left, ' + fmt(wkLeft / N.wDays) + '/day'); b.font = Font.systemFont(12); b.lineLimit = 1; b.minimumScaleFactor = 0.7;
    const c = w.addText(N.c.name + ' cycle ' + fmt(Math.max(0, N.left)) + ' left'); c.font = Font.systemFont(12); c.lineLimit = 1; c.minimumScaleFactor = 0.7;
  }
  w.refreshAfterDate = new Date(Date.now() + 15 * 60000);
  return w;
}

// ---------- full screen ----------
async function logCash(all) {
  const a = new Alert(); a.title = 'Log a cash spend';
  a.addTextField('Amount').setDecimalPadKeyboard(); a.addTextField('What for');
  a.addAction('Save'); a.addCancelAction('Cancel');
  if (await a.presentAlert() < 0) return false;
  const amt = num(a.textFieldValue(0)); if (!(amt > 0)) return false;
  addEntry(all, { amount: amt, currency: CUR, merchant: a.textFieldValue(1), source: 'cash' }); save(all);
  return true;
}
async function askBuy() {
  const a = new Alert(); a.title = 'Can I buy this?'; a.message = 'Judged by today and the days after it, not the month.';
  a.addTextField('Amount').setDecimalPadKeyboard(); a.addTextField('What is it?');
  a.addAction('Check'); a.addCancelAction('Cancel');
  if (await a.presentAlert() < 0) return null;
  const amt = num(a.textFieldValue(0));
  return amt > 0 ? { amt, what: a.textFieldValue(1).trim() } : null;
}
async function undoLast(all) {
  const e = all[all.length - 1]; if (!e) return false;
  const a = new Alert(); a.title = 'Remove the last entry?'; a.message = e.at + '  ' + (e.merchant || e.source) + '  ' + e.currency + ' ' + e.amount.toFixed(2);
  a.addDestructiveAction('Remove'); a.addCancelAction('Keep');
  if (await a.presentAlert() === 0) { all.pop(); save(all); return true; }
  return false;
}
async function showDashboard(all) {
  const tb = new UITable(); tb.showSeparators = true;
  let check = null;
  const DOT = { ok: GREEN, wn: GOLD, no: RED };
  function head(txt) { const r = new UITableRow(); r.isHeader = true; r.height = 36; const c = r.addText(txt); c.titleFont = Font.semiboldSystemFont(13); c.titleColor = MUTE; tb.addRow(r); }
  function row(a, b, color, h) { const r = new UITableRow(); r.height = h || (b ? 62 : 44); const c = r.addText(a, b || null); c.titleFont = Font.semiboldSystemFont(16); if (color) c.titleColor = color; c.subtitleColor = MUTE; tb.addRow(r); }
  function button(txt, fn) { const r = new UITableRow(); r.height = 48; const c = r.addText(txt); c.titleColor = GOLD; c.titleFont = Font.semiboldSystemFont(16); r.dismissOnSelect = false; r.onSelect = async () => { await fn(); render(); }; tb.addRow(r); }
  function render() {
    tb.removeAllRows();
    const N = compute(all), over = N.wLeft < 0;
    if (N.staleH > CONFIG.staleHours) row('NOT LOGGING since ' + (N.lastAt || 'never'), 'Check the Apple Pay and SMS automations.', RED, 70);
    head('SAFE TO SPEND TODAY');
    row(fmt(N.safeToday), over ? 'You are ' + fmt(-N.wLeft) + ' over this week. Spend nothing more until Monday.'
      : (N.share < N.needs ? 'Tight. Only essentials today.' : 'On track. Stay under this number today.') + (N.todaySpent > 0 ? ' ' + fmt(N.todaySpent) + ' already spent today.' : ''), over ? RED : INK, 72);
    button('Can I buy this?', async () => { const x = await askBuy(); if (x) check = buyCheck(compute(all), x.amt, x.what); });
    if (check) {
      head('CAN I BUY: ' + (check.what ? check.what.toUpperCase() + ', ' : '') + fmt(check.a));
      row(check.v, null, check.bad ? RED : GREEN, 80);
      check.rows.forEach(x => row(x.t, x.d, DOT[x.ok]));
    }
    button('Log a cash spend', async () => { await logCash(all); });
    head('THIS WEEK (FROM ' + dshort(N.mon).toUpperCase() + ')');
    row(fmt(N.wTotal) + ' of ' + fmt(WEEKLY) + ' spent', over ? fmt(-N.wLeft) + ' over' : fmt(Math.max(0, N.wk)) + ' left, ' + fmt(Math.max(0, N.wk) / N.wDays) + ' a day for ' + N.wDays + ' day' + (N.wDays === 1 ? '' : 's') + ' to Sunday', over ? RED : null);
    row('No-spend days: ' + N.free + ' of ' + N.past + ' so far', 'Resets Monday.');
    head(N.c.name.toUpperCase() + ' CYCLE (' + dshort(N.c.start).toUpperCase() + ' TO ' + dshort(addDays(N.c.end, -1)).toUpperCase() + ')');
    row(fmt(N.spent) + ' of ' + fmt(N.c.cap) + ' spent', N.left >= 0 ? fmt(N.left) + ' left, ' + fmt(N.perDay) + ' a day for ' + N.days + ' days' : fmt(-N.left) + ' over the cap', N.left < 0 ? RED : null);
    head('LAST WEEK (' + dshort(addDays(N.mon, -7)).toUpperCase() + ' TO ' + dshort(addDays(N.mon, -1)).toUpperCase() + ')');
    row(fmt(N.lTotal) + ' of ' + fmt(WEEKLY) + (N.lTotal > WEEKLY ? ', ' + fmt(N.lTotal - WEEKLY) + ' over' : ', under'), (N.topCat ? 'Top: ' + N.topCat + ' ' + fmt(N.topAmt) + '. ' : '') + 'No-spend days: ' + N.lFree + ' of 7.', N.lTotal > WEEKLY ? RED : GREEN);
    row('Weeks under ' + fmt(WEEKLY) + ' in a row: ' + N.streak, N.weeks ? N.under + ' of the last ' + N.weeks + ' whole weeks' : 'No whole week logged yet');
    head('LEAKS THIS CYCLE');
    if (!N.leaks.length) row('No wants logged yet this cycle', null, GREEN);
    N.leaks.slice(0, 5).forEach(l => row(l.cat + '  ' + fmt(l.s), l.n + ' buy' + (l.n === 1 ? '' : 's') + ', ' + Math.round(l.s / Math.max(1, N.spent) * 100) + '% of cycle spending'));
    N.repeats.slice(0, 3).forEach(m => row('Repeat: ' + m.name, m.n + ' times, ' + fmt(m.s) + ' this cycle', null, 54));
    head('THIS CYCLE, NEWEST FIRST');
    button('Undo last entry', async () => { await undoLast(all); });
    all.filter(e => { const d = e.at.slice(0, 10); return d >= ymd(N.c.start) && d < ymd(N.c.end); }).slice().reverse().slice(0, 60).forEach(e =>
      row((e.merchant || '(no name)') + '  ' + e.currency + ' ' + e.amount.toFixed(2), e.at + '  ' + catOf(e) + '  ' + e.source + (isSpend(e) ? '' : '  (not counted)') + (e.note ? '  ' + e.note : ''), null, 54));
    tb.reload();
  }
  render();
  await tb.present(true);
}

// ---------- main ----------
async function main() {
  const all = await load();
  const p = args.shortcutParameter;
  if (p != null && p !== '') {
    const e = parseParam(p);
    let msg;
    if (e.skip) msg = 'Not logged: ' + e.skip;
    else { const r = addEntry(all, e); save(all); const N = compute(all);
      msg = (r.added ? 'Logged ' : 'Already logged ') + e.currency + ' ' + e.amount.toFixed(2) + (e.merchant ? ' at ' + e.merchant : '') + '. Safe today: ' + fmt(N.safeToday) + '. Week: ' + fmt(N.wTotal) + ' of ' + fmt(WEEKLY) + '.'; }
    Script.setShortcutOutput(msg);
    return;
  }
  if (config.runsInWidget) { Script.setWidget(buildWidget(all, config.widgetFamily)); return; }
  await showDashboard(all);
}

if (typeof module !== 'undefined' && typeof Script === 'undefined') module.exports = { parseParam, addEntry, fromSms, num, currencyOf, splitCsv, compute, buyCheck, cycleOf, categorize };
else { main().then(() => Script.complete()); }

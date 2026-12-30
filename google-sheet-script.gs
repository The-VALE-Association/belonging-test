/**
 * Belonging test: saves answers in this Google Sheet.
 *
 * Setting up:
 * 1. In the Sheet: Extensions > Apps Script. Delete what's there, paste all of this, and save.
 * 2. Choose "setUp" at the top and press Run. It makes the tabs and a secret key.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 *    "Anyone" can only reach this script, and it ignores everyone who doesn't have the key. The Sheet stays private.
 * 4. The web app address goes into Vercel as SHEET_URL. The key goes in as SHEET_KEY.
 *    Find the key under Project Settings > Script properties. Don't put it in chats or emails.
 *
 * Pasting in a newer version of this script: save, run "setUp" again, then Deploy > Manage deployments > pencil > Version: New version > Deploy.
 * The link and the key stay the same, and no answers are touched.
 */
const MIN_TESTS = 30;   // fewer than this, and visitors are compared with the workshop groups instead
const MAX_BATCH = 40;   // more tests than this from one connection in a day are left out of the averages, unless you write "yes" in the "use" column

const KEEP_MONTHS = 24;  // after this, tidyUp removes what could link answers to a person. The privacy note on the site promises this

const NAMES = {
  i1: 'Shared purpose', i2: 'Being missed', i3: 'Being seen or recognised publicly', i4: 'Being known by name', i5: 'A role or task of my own',
  i6a: 'Shared effort', i6b: 'Shared hardship', i7: 'Informal time together', i8: 'A recurring ritual', i9: 'Inside jokes and shared language',
  i10: 'Food or drink together', i11: 'Welcoming to newcomers', i12: 'Trust and safety', i13: 'Humour', i14: 'A leader who cares', i15: 'Equal say',
  i16: 'Chosen, not assigned', i17: 'Freedom to leave', i18: 'Shared history and stories', i19: 'A symbol, uniform or object', i20: 'Being part of something bigger',
  i21: 'Conflict handled well', i22: 'Shared values', i23a: 'Needed for my skills', i23b: 'Needed as an extra pair of hands', i23c: 'Needed in a crisis',
  i24a: 'Needed for my presence', i24b: 'Needed for my views', i25a: 'Needed to hold it together', i25b: 'Needed for my care', i26: 'Being asked'
};
const IDS = Object.keys(NAMES);
const THERE = ['love', 'like', 'none', 'off'];
const MISSING = ['relief', 'nocare', 'cope', 'hurts'];
const INFO = ['received_at', 'use', 'test_id', 'person_code', 'batch', 'batch_size', 'checks', 'cards_shown', 'cards_answered', 'first_side',
  'kind', 'kind_other', 'status', 'youth', 'volunteers', 'setting', 'often', 'belong', 'first_time', 'found',
  'total_seconds', 'pace_first_side', 'pace_second_side', 'top_1', 'top_2', 'top_3'];
const HEAD = INFO.concat(...IDS.map(i => [i + '_there', i + '_missing']), 'card_order', 'card_times_ms');
const FEEDBACK = ['received_at', 'test_id', 'clear', 'length', 'comments'];

const GUIDE = [
  ['use', 'For you to fill in. Empty: decided automatically. "yes": always count in the averages. "no": never count.'],
  ['test_id', 'One finished test. Going on from the short to the full test updates the same row.'],
  ['person_code', 'Random code for one browser. The same code means the same person came back, or someone sharing their device.'],
  ['batch', 'The same label means the same connection on the same day (UTC). Could be a workshop, a school or a bot.'],
  ['batch_size', 'How many tests have that label.'],
  ['checks', 'Signs of careless answers: "very fast", "same answers on nearly every card", "skipped more than half".'],
  ['received_at', 'When the test was sent, or last updated. Two years later, the codes, the connection label and typed text are removed automatically.'],
  ['first_side', 'Which side of every card was shown first.'],
  ['belong', 'How much they feel they belong, from 0 (not at all) to 10 (completely).'],
  ['first_time', 'First time taking the test about this community. "No" is left out of the averages.'],
  ['pace_first_side', 'Typical seconds on the side shown first. 0: too few cards to tell.'],
  ['..._there', 'love: I love it. like: I like it. none: I hardly notice it. off: It puts me off. Empty: skipped or not shown.'],
  ['..._missing', 'relief: I’m relieved. nocare: I don’t care. cope: I miss it, but I cope. hurts: It really hurts. Empty: skipped or not shown.'],
  ['card_times_ms', 'Milliseconds per card: when it’s there / when it’s missing.']
];

function setUp() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  tab_(book, 'Answers', HEAD);
  tab_(book, 'Feedback', FEEDBACK);
  const rows = [['column', 'meaning']].concat(GUIDE, IDS.map(i => [i, NAMES[i]]));
  (book.getSheetByName('Guide') || book.insertSheet('Guide')).getRange(1, 1, rows.length, 2).setValues(rows);
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KEY')) p.setProperty('KEY', Utilities.getUuid() + Utilities.getUuid());
  // Tidy up once a week, early on Monday
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'tidyUp')) {
    ScriptApp.newTrigger('tidyUp').timeBased().everyWeeks(1).onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(4).create();
  }
}

// Two years after a test or feedback was sent: removes the random codes, the connection label and typed text. Card answers stay
function tidyUp() {
  const limit = new Date();
  limit.setMonth(limit.getMonth() - KEEP_MONTHS);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    [['Answers', ['person_code', 'batch', 'kind_other']], ['Feedback', ['comments']]].forEach(([name, clear]) => {
      const s = sheet_(name), n = s.getLastRow() - 1;
      if (n < 1) return;
      const head = heads_(s), when = s.getRange(2, head.indexOf('received_at') + 1, n, 1).getValues();
      const old = r => when[r][0] && new Date(when[r][0]) < limit;
      const each = (h, change) => {
        const c = head.indexOf(h) + 1;
        if (!c) return;
        const cells = s.getRange(2, c, n, 1), v = cells.getValues();
        if (!v.some((x, r) => old(r) && x[0] !== change(x[0]))) return;
        cells.setValues(v.map((x, r) => [old(r) ? change(x[0]) : x[0]]));
      };
      clear.forEach(h => each(h, () => ''));
      // The browser may still know the test's code, so it gets a new one here
      each('test_id', x => String(x).indexOf('old-') === 0 ? x : 'old-' + Utilities.getUuid());
    });
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}

function tab_(book, name, head) {
  if (book.getSheetByName(name)) return;
  const s = book.insertSheet(name);
  if (s.getMaxColumns() < head.length) s.insertColumnsAfter(s.getMaxColumns(), head.length - s.getMaxColumns());
  s.getRange(1, 1, 1, head.length).setValues([head]);
  s.setFrozenRows(1);
}

function doPost(e) {
  const out = x => ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
  try {
    const b = JSON.parse(e.postData.contents), key = PropertiesService.getScriptProperties().getProperty('KEY');
    if (!key || b.key !== key) return out({ ok: false, error: 'key' });
    if (b.action === 'averages') return out(averages_());
    // One at a time, so two people finishing together can't write over each other
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (b.action === 'save') save_(b.row);
      else if (b.action === 'feedback') write_('Feedback', b.row, 0);
      else return out({ ok: false, error: 'action' });
      SpreadsheetApp.flush();
    } finally { lock.releaseLock(); }
    return out({ ok: true });
  } catch (err) { return out({ ok: false, error: String(err) }); }
}

function sheet_(name) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name); }

// Goes by the column names, so columns can be moved or added. Renaming one stops it being filled in.
function heads_(s) { return s.getRange(1, 1, 1, s.getLastColumn()).getValues()[0]; }

function write_(name, row, at) {
  const s = sheet_(name), head = heads_(s), n = at || s.getLastRow() + 1, old = at ? s.getRange(at, 1, 1, head.length).getValues()[0] : [];
  if (n > s.getMaxRows()) s.insertRowsAfter(s.getMaxRows(), 200);
  const all = Object.assign({ received_at: new Date() }, row);
  s.getRange(n, 1, 1, head.length).setValues([head.map((h, i) => h in all ? all[h] : at ? old[i] : '')]);
}

function save_(row) {
  const s = sheet_('Answers'), head = heads_(s), rows = Math.max(0, s.getLastRow() - 1);
  const col = h => rows ? s.getRange(2, head.indexOf(h) + 1, rows, 1).getValues().map(x => x[0]) : [];
  const ids = col('test_id'), batches = col('batch'), at = ids.indexOf(row.test_id);
  const flat = Object.assign({}, row);
  delete flat.answers;
  IDS.forEach(i => { const a = row.answers[i] || ['', '']; flat[i + '_there'] = a[0]; flat[i + '_missing'] = a[1]; });
  // An updated test keeps its first label
  if (at >= 0) flat.batch = batches[at];
  const mates = flat.batch ? batches.map((b, i) => b === flat.batch && i !== at ? i : -1).filter(i => i >= 0) : [];
  flat.batch_size = flat.batch ? mates.length + 1 : '';
  write_('Answers', flat, at < 0 ? 0 : at + 2);
  // Earlier tests in the batch get the new size too
  if (at < 0) { const c = head.indexOf('batch_size') + 1; mates.forEach(i => s.getRange(i + 2, c).setValue(flat.batch_size)); }
}

function averages_() {
  const all = sheet_('Answers').getDataRange().getValues(), head = all.shift(), at = h => head.indexOf(h);
  const use = at('use'), size = at('batch_size'), checks = at('checks'), first = at('first_time'), id = at('test_id');
  const good = all.filter(r => {
    if (!r[id]) return false;
    const u = String(r[use]).trim().toLowerCase();
    return u === 'yes' || (u !== 'no' && !r[checks] && r[first] !== 'No' && !(r[size] > MAX_BATCH));
  });
  if (good.length < MIN_TESTS) return { ok: true, tests: good.length, counts: null };
  const count = (h, list) => { const c = at(h); return list.map(v => good.filter(r => r[c] === v).length); };
  const counts = {};
  IDS.forEach(i => { counts[i] = [count(i + '_there', THERE), count(i + '_missing', MISSING)]; });
  return { ok: true, tests: good.length, counts: counts };
}

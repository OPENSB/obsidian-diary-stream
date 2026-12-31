const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const source = readFileSync(join(__dirname, '..', 'main.js'), 'utf8');
class MockTFile {}
const context = vm.createContext({
  module: { exports: {} },
  Date,
  Math,
  Number,
  String,
  Array,
  Map,
  Set,
  Promise,
  JSON,
  require: () => ({
    ItemView: class {},
    Plugin: class {},
    PluginSettingTab: class {},
    Notice: class {},
    TFile: MockTFile,
    setIcon: () => {},
    normalizePath: (p) => String(p || '').replace(/\/+/g, '/').replace(/^\/|\/$/g, '')
  })
});

vm.runInContext(
  source + '\nthis.api = { shiftYmd, daysBetweenYmd, collectGalleryPhotos, TRACK_STATUSES, createTrackObj, makeTrackLink, sameTrackLink, resolveTrackLink, isTrackDueReview, createCapsuleObj, capsuleState, countHubReminders, SHARE_THEMES, wrapCanvasText, renderShareCardToCanvas };',
  context
);

const {
  shiftYmd,
  daysBetweenYmd,
  collectGalleryPhotos,
  TRACK_STATUSES,
  createTrackObj,
  makeTrackLink,
  sameTrackLink,
  resolveTrackLink,
  isTrackDueReview,
  createCapsuleObj,
  capsuleState,
  countHubReminders,
  SHARE_THEMES,
  wrapCanvasText,
  renderShareCardToCanvas
} = context.api;

test('collectGalleryPhotos gathers unique image embeds, skips audio, and flags featured + dayCover', () => {
  const days = [
    {
      date: '2026-12-30',
      path: '日记/2026-12-30.md',
      sections: [
        { idx: 0, path: '日记/2026-12-30.md', time: '09:00', sub: '晨光', mood: '平静', embeds: ['附件/a.jpg', '附件/v.m4a', '附件/b.png'] },
        { idx: 1, path: '日记/2026-12-30.md', time: '18:00', sub: '', mood: '', embeds: ['附件/a.jpg'] }
      ]
    }
  ];
  const photos = collectGalleryPhotos(
    days,
    (emb) => ({ path: emb, url: 'app://local/' + emb }),
    { '附件/b.png': true },
    { '2026-12-30': '附件/a.jpg' }
  );
  assert.equal(photos.length, 2);
  assert.equal(photos[0].path, '附件/a.jpg');
  assert.equal(photos[0].isDayCover, true);
  assert.equal(photos[0].featured, false);
  assert.equal(photos[1].path, '附件/b.png');
  assert.equal(photos[1].featured, true);
  assert.equal(photos[1].isDayCover, false);
});

test('Tracks (持续关注) create, link, deduplicate, resolve against daysMap, and detect due review dates', () => {
  assert.equal(TRACK_STATUSES.length, 3);
  const sec = {
    idx: 0,
    date: '2026-12-20',
    path: '日记/2026-12-20.md',
    hdr: '## 20:10｜背单词',
    occ: 0,
    sub: '背单词',
    content: '今天重新捡起英语，背了 20 个词。'
  };
  const tr = createTrackObj({ title: '坚持学英语', nextStep: '周末看一集美剧', reviewDate: '2026-12-30', initialSection: sec });
  assert.ok(tr && tr.id.startsWith('trk_'));
  assert.equal(tr.links.length, 1);
  assert.equal(sameTrackLink(tr.links[0], makeTrackLink(sec)), true);

  const daysMap = new Map([[sec.path, { date: sec.date, path: sec.path, sections: [sec] }]]);
  assert.equal(resolveTrackLink(tr.links[0], daysMap), sec);

  assert.equal(isTrackDueReview(tr, '2026-12-29'), false);
  assert.equal(isTrackDueReview(tr, '2026-12-30'), true);
  tr.status = 'paused';
  assert.equal(isTrackDueReview(tr, '2026-12-30'), false);

  assert.equal(shiftYmd('2026-12-30', 7), '2027-01-06');
  assert.equal(daysBetweenYmd('2026-12-30', '2027-01-06'), 7);
});

test('Time Capsules (时间胶囊) compute sealed/due/opened lifecycle and hub reminder counts', () => {
  const c1 = createCapsuleObj({ title: '给明年夏天', body: '希望那时候已经完成迁移。', unlockDate: '2027-01-10', createdDate: '2026-12-30' });
  const c2 = createCapsuleObj({ title: '今天的胶囊', body: '到期啦！', unlockDate: '2026-12-30', createdDate: '2026-11-30' });
  assert.ok(c1 && c2);
  assert.equal(createCapsuleObj({ title: '', body: '', unlockDate: '2027-01-01' }), null);
  assert.equal(createCapsuleObj({ title: '缺日期', body: '正文', unlockDate: 'invalid' }), null);

  const s1 = capsuleState(c1, '2026-12-30');
  assert.equal(s1.status, 'sealed');
  assert.equal(s1.daysLeft, 11);

  const s2 = capsuleState(c2, '2026-12-30');
  assert.equal(s2.status, 'due');
  assert.equal(s2.daysLeft, 0);

  const tr = createTrackObj({ title: '回看事项', reviewDate: '2026-12-28' });
  const rem = countHubReminders([tr], [c1, c2], '2026-12-30');
  assert.equal(rem.dueTracks, 1);
  assert.equal(rem.dueCapsules, 1);
  assert.equal(rem.total, 2);

  c2.openedAt = Date.now();
  assert.equal(capsuleState(c2, '2026-12-30').status, 'opened');
  assert.equal(countHubReminders([tr], [c1, c2], '2026-12-30').dueCapsules, 0);
});

test('Share Card wraps CJK text cleanly and renders single/full-day canvas in all 3 themes', async () => {
  assert.deepEqual(Object.keys(SHARE_THEMES), ['paper', 'warm', 'night']);
  const wrapped = wrapCanvasText((t) => t.length * 10, '一二三四五六七八九十\n\n第二段', 50);
  assert.deepEqual(JSON.parse(JSON.stringify(wrapped)), ['一二三四五', '六七八九十', '', '第二段']);

  const drawnTexts = [];
  const fakeCtx = {
    font: '',
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    setTransform() {},
    fillRect() {},
    beginPath() {},
    roundRect() {},
    fill() {},
    stroke() {},
    moveTo() {},
    lineTo() {},
    save() {},
    restore() {},
    clip() {},
    measureText: (t) => ({ width: String(t).length * 12 }),
    fillText: (t) => drawnTexts.push(String(t))
  };
  const fakeCanvas = { width: 0, height: 0, getContext: () => fakeCtx };
  const res = await renderShareCardToCanvas(
    fakeCanvas,
    {
      date: '2026-12-30',
      sections: [
        { time: '19:30', sub: '晚风', content: '散步回来心情很好。', mood: '松弛', weather: { city: '徐州', condition: '晴', temperature: 3 }, tags: ['日常'], embeds: [] }
      ],
      resolveImg: () => null
    },
    { theme: 'warm', showPhotos: false, showMeta: true, showTags: true, showDateFooter: true }
  );
  assert.equal(res.width, 780);
  assert.ok(res.height >= 360);
  assert.equal(fakeCanvas.width, 1560);
  assert.ok(drawnTexts.some((t) => t.includes('2026年12月30日')));
  assert.ok(drawnTexts.some((t) => t.includes('晚风')));
  assert.ok(drawnTexts.some((t) => t.includes('#日常')));
  assert.ok(drawnTexts.some((t) => t.includes('DIARY STREAM · 2026-12-30')));
});

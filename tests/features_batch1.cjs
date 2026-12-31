const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const source = readFileSync(join(__dirname, '..', 'main.js'), 'utf8');
class MockTFile {}
const context = vm.createContext({
  module: { exports: {} },
  URLSearchParams,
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
  source + '\nthis.api = { MOOD_PRESETS, DEFAULT_SETTINGS, WEATHER_LOCATION_MODES, formatEntryMetaLine, parseEntryMetaLine, formatWeatherLabel, coarsePosition, extractPlaceParts, formatPlaceName, WeatherService, parseDay, planAppend, planEdit, refOf, sectionCopyText, buildAtlasSummary, findThrowbackEntries, pickRandomEntry, Composer, DiaryStreamView };',
  context
);

const {
  MOOD_PRESETS,
  DEFAULT_SETTINGS,
  WEATHER_LOCATION_MODES,
  formatEntryMetaLine,
  parseEntryMetaLine,
  formatWeatherLabel,
  coarsePosition,
  extractPlaceParts,
  formatPlaceName,
  WeatherService,
  parseDay,
  planAppend,
  planEdit,
  refOf,
  sectionCopyText,
  buildAtlasSummary,
  findThrowbackEntries,
  pickRandomEntry,
  Composer,
  DiaryStreamView
} = context.api;

test('Markdown mood & weather metadata round-trips cleanly and never misparses ordinary blockquotes', () => {
  assert.equal(MOOD_PRESETS.length, 18);
  assert.equal(DEFAULT_SETTINGS.weatherAutoFetch, false);
  assert.equal(DEFAULT_SETTINGS.weatherLocationMode, 'city');
  assert.equal(WEATHER_LOCATION_MODES.length, 3);

  const line = formatEntryMetaLine('平静', { city: '徐州', condition: '晴', temperature: -2 });
  assert.equal(line, '> 心情：平静 · 地点：徐州 · 天气：晴 -2°');

  const parsed = parseEntryMetaLine(line);
  assert.equal(parsed.mood, '平静');
  assert.equal(parsed.weather.city, '徐州');
  assert.equal(parsed.weather.condition, '晴');
  assert.equal(parsed.weather.temperature, -2);
  assert.equal(formatWeatherLabel(parsed.weather), '徐州 晴 -2°');

  // Ordinary blockquote is never misparsed as metadata
  assert.equal(parseEntryMetaLine('> 今天读到一句很好的话'), null);
  assert.equal(parseEntryMetaLine('> 心情：平静 · 随便写的一段话'), null);

  // Full append -> parse -> copy -> edit round trip
  const md = planAppend(null, '2026-12-30', {
    time: '19:20',
    sub: '晚间散步',
    body: '河边风有点冷，但心情很放松。',
    tags: ['散步'],
    mood: '松弛',
    weather: { city: '徐州', condition: '晴', temperature: 3 }
  }, 'memos', 4);
  const day = parseDay('日记/2026-12-30.md', md, 4);
  assert.equal(day.sections.length, 1);
  const s = day.sections[0];
  assert.equal(s.mood, '松弛');
  assert.equal(s.weather.city, '徐州');
  assert.equal(s.weather.condition, '晴');
  assert.equal(s.weather.temperature, 3);
  assert.equal(s.content, '河边风有点冷，但心情很放松。');
  assert.equal(sectionCopyText(s), '晚间散步\n\n河边风有点冷，但心情很放松。');

  // Legacy edit without mood/weather argument preserves existing mood & weather
  const md2 = planEdit(md, refOf(s), { sub: '晚间散步', body: '河边风有点冷，走了三公里。', tags: ['散步'] }, 4);
  const day2 = parseDay('日记/2026-12-30.md', md2, 4);
  assert.equal(day2.sections[0].mood, '松弛');
  assert.equal(day2.sections[0].weather.city, '徐州');
  assert.equal(day2.sections[0].content, '河边风有点冷，走了三公里。');

  // Clearing mood & weather removes the metadata line cleanly
  const md3 = planEdit(md2, refOf(day2.sections[0]), { sub: '晚间散步', body: '河边风有点冷，走了三公里。', tags: ['散步'], mood: '', weather: null }, 4);
  assert.ok(!md3.includes('心情：') && !md3.includes('地点：'));
  const day3 = parseDay('日记/2026-12-30.md', md3, 4);
  assert.equal(day3.sections[0].mood, '');
  assert.equal(day3.sections[0].weather, null);
});

test('WeatherService parses Chinese cities/districts accurately and queries realtime vs historical weather', async () => {
  assert.deepEqual(JSON.parse(JSON.stringify(coarsePosition(34.26123, 117.18567))), { latitude: '34.26', longitude: '117.19' });
  assert.equal(coarsePosition(99, 10), null);

  const hz = extractPlaceParts({ city: '西湖区' }, '北山街道, 西湖区, 杭州市, 浙江省, 中国');
  assert.deepEqual(JSON.parse(JSON.stringify(hz)), { city: '杭州市', district: '西湖区' });
  assert.equal(formatPlaceName(hz, 'city'), '杭州市');
  assert.equal(formatPlaceName(hz, 'district'), '西湖区');
  assert.equal(formatPlaceName(hz, 'city_district'), '杭州市 西湖区');

  const sh = extractPlaceParts({ state: '上海市', district: '黄浦区' }, '外滩街道, 黄浦区, 上海市, 中国');
  assert.deepEqual(JSON.parse(JSON.stringify(sh)), { city: '上海市', district: '黄浦区' });

  const calledUrls = [];
  const svc = new WeatherService({
    fetch: async (url) => {
      calledUrls.push(String(url));
      if (String(url).includes('nominatim.openstreetmap.org/reverse')) {
        return { ok: true, json: async () => ({ address: { city: '泉山区' }, display_name: '泉山区, 徐州市, 江苏省, 中国' }) };
      }
      if (String(url).includes('archive-api.open-meteo.com')) {
        const ts = Math.floor(Date.parse('2026-08-01T04:00:00Z') / 1000);
        return { ok: true, json: async () => ({ hourly: { time: [ts], temperature_2m: [31.4], weather_code: [0] } }) };
      }
      return { ok: true, json: async () => ({ current: { time: Math.floor(Date.now() / 1000), temperature_2m: 6.6, weather_code: 2 } }) };
    }
  });

  const live = await svc.lookup({ latitude: 34.26, longitude: 117.19 }, { locationMode: 'city_district' });
  assert.equal(live.city, '徐州市 泉山区');
  assert.equal(live.condition, '多云');
  assert.equal(live.temperature, 7);

  // Backfill (>60 days ago) routes to archive-api.open-meteo.com
  const hist = await svc.lookup({ latitude: 34.26, longitude: 117.19 }, { at: '2026-08-01T04:00:00Z', cityOverride: '徐州市' });
  assert.equal(hist.city, '徐州市');
  assert.equal(hist.condition, '晴');
  assert.equal(hist.temperature, 31);
  assert.ok(calledUrls.some((u) => u.includes('archive-api.open-meteo.com')));
});

test('Composer backdate clears auto-fetched today weather, drafts preserve mood & weather, and isDirty tracks mood/weather changes', () => {
  const c = Object.create(Composer.prototype);
  Object.assign(c, {
    mode: 'new',
    blocks: [{ id: 'b0', type: 'text', text: '测试' }],
    activeBlockId: 'b0',
    activeCaret: 2,
    nextBlockUid: 1,
    atts: [],
    tags: [],
    sub: '',
    mood: '开心',
    weather: { city: '徐州市', condition: '晴', temperature: 8 },
    weatherAuto: true,
    when: null,
    buji: false,
    ta: { value: '测试' },
    q: () => null,
    renderQuickTags: () => {},
    renderMetaStrip: () => {},
    renderBlocks: () => {},
    renderFields: () => {},
    autosize: () => {},
    update: () => {}
  });

  const draft = c.exportDraft();
  assert.equal(draft.mood, '开心');
  assert.equal(draft.weather.city, '徐州市');

  // Switching to backdate clears auto-fetched today weather
  c.setBackdate('2026-12-20');
  assert.equal(c.buji, true);
  assert.equal(c.weather, null);

  // Restoring draft brings back mood & weather
  assert.equal(c.restoreDraft(draft), true);
  assert.equal(c.mood, '开心');
  assert.equal(c.weather.city, '徐州市');

  // Edit mode dirty detection reacts to mood-only change
  c.mode = 'edit';
  c.initialEditState = c.editSignature();
  assert.equal(c.isDirty(), false);
  c.mood = '思考';
  assert.equal(c.isDirty(), true);
});

test('Atlas summary, Throwback On-This-Day/milestones, Random Walk, and historical month filter work accurately', () => {
  const mkDay = (date, secs) => ({
    date,
    path: `日记/${date}.md`,
    sections: secs.map((s, idx) => ({
      idx,
      date,
      path: `日记/${date}.md`,
      sub: s.sub || '',
      content: s.content || '',
      text: s.content || '',
      mood: s.mood || '',
      tags: s.tags || [],
      allTags: s.tags || []
    }))
  });
  const days = [
    mkDay('2026-12-30', [{ content: '今天很好', mood: '平静', tags: ['日常'] }]),
    mkDay('2026-11-30', [{ content: '30天前记录', mood: '充实', tags: ['工作', '日常'] }]),
    mkDay('2025-12-30', [{ content: '去年今日下雪了', mood: '怀念', tags: ['冬天'] }]),
    mkDay('2024-03-15', [{ content: '很早以前的记录', mood: '平静', tags: ['旅行'] }])
  ];

  const sum = buildAtlasSummary(days, '2026-12-30', 18);
  assert.equal(sum.dayCount, 4);
  assert.equal(sum.entryCount, 4);
  assert.equal(sum.moodKindCount, 3);
  assert.equal(sum.moodCounts[0][0], '平静');
  assert.equal(sum.moodCounts[0][1], 2);
  assert.equal(sum.tagCounts[0][0], '日常');
  assert.equal(sum.yearMonths[0].year, '2026');
  assert.equal(sum.yearMonths[2].year, '2024');
  assert.equal(sum.heatmap.length, 18 * 7);

  const tb = findThrowbackEntries(days, '2026-12-30');
  assert.ok(tb.some((x) => x.date === '2025-12-30' && x.label.includes('1 年前')));
  assert.ok(tb.some((x) => x.date === '2026-11-30' && x.label.includes('30 天前')));

  const allSecs = days.flatMap((d) => d.sections);
  const picked = pickRandomEntry(allSecs, '日记/2026-12-30.md#0', () => 0);
  assert.notEqual(`${picked.path}#${picked.idx}`, '日记/2026-12-30.md#0');

  // Dynamic historical month filter resolves months older than top 6
  const view = Object.create(DiaryStreamView.prototype);
  view.plugin = { store: { list: () => days } };
  const f = view.fdef('m:2024-03');
  assert.equal(f.key, 'm:2024-03');
  assert.equal(f.fn({ date: '2024-03-15' }), true);
  assert.equal(f.fn({ date: '2026-12-30' }), false);
});

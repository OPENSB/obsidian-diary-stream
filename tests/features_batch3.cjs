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
  Float32Array,
  AbortController,
  encodeURIComponent,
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
  source + '\nthis.api = { DEFAULT_SETTINGS, AI_MODELS, AI_REVIEW_RANGES, getAiModelPricing, extractGeminiUsage, extractGeminiResponseText, supportsGeminiThinking, l2Normalize, dotProduct, hashEntryText, entryVectorKey, buildEntryEmbeddingText, normalizeMatchText, verifyQuoteGrounded, fuseHybridHits, findSimilarOldEntries, parseJsonLenient, GeminiDiaryService, DiaryStreamView };',
  context
);

const {
  DEFAULT_SETTINGS,
  AI_MODELS,
  AI_REVIEW_RANGES,
  getAiModelPricing,
  extractGeminiUsage,
  extractGeminiResponseText,
  supportsGeminiThinking,
  l2Normalize,
  dotProduct,
  hashEntryText,
  entryVectorKey,
  buildEntryEmbeddingText,
  verifyQuoteGrounded,
  fuseHybridHits,
  findSimilarOldEntries,
  parseJsonLenient,
  GeminiDiaryService,
  DiaryStreamView
} = context.api;

function createMemVectorStore() {
  const map = new Map();
  return {
    map,
    async getAllMap() {
      return new Map(map);
    },
    async putMany(records) {
      for (const r of records) map.set(r.key, r);
    },
    async removeKey(key) {
      map.delete(key);
    },
    async clearAll() {
      map.clear();
    }
  };
}

test('l2Normalize, dotProduct, hashEntryText, and buildEntryEmbeddingText work deterministically', () => {
  const v = l2Normalize([3, 4]);
  assert.ok(Math.abs(v[0] - 0.6) < 1e-5);
  assert.ok(Math.abs(v[1] - 0.8) < 1e-5);
  assert.ok(Math.abs(dotProduct(v, v) - 1) < 1e-5);

  const sec = {
    path: '日记/2026-12-30.md',
    hdr: '## 21:00｜夜跑',
    occ: 0,
    date: '2026-12-30',
    time: '21:00',
    mood: '松弛',
    weather: { city: '徐州', condition: '晴', temperature: 2 },
    sub: '夜跑',
    allTags: ['运动'],
    text: '今晚绕着云龙湖跑了五公里，微风很舒服。'
  };
  assert.equal(entryVectorKey(sec), '日记/2026-12-30.md::## 21:00｜夜跑::0');
  const txt = buildEntryEmbeddingText(sec);
  assert.ok(txt.includes('日期：2026-12-30 21:00'));
  assert.ok(txt.includes('心情：松弛'));
  assert.ok(txt.includes('地点天气：徐州 晴 2°'));
  assert.ok(txt.includes('标签：#运动'));
  assert.equal(hashEntryText(txt), hashEntryText(txt));
  assert.notEqual(hashEntryText(txt), hashEntryText(txt + '!'));
});

test('verifyQuoteGrounded, extractGeminiResponseText, and extractGeminiUsage handle grounding and thinking tokens', () => {
  const body = '今天下午在图书馆改完了插件代码，回家路上买了一杯热美式，觉得很踏实。';
  assert.equal(verifyQuoteGrounded('买了一杯热美式，觉得很踏实', body), true);
  assert.equal(verifyQuoteGrounded('买了一杯热美式觉得很踏实', body), true);
  assert.equal(verifyQuoteGrounded('下午在图书馆改完了插件代码回家买热美式', body), true);
  assert.equal(verifyQuoteGrounded('完全编造的一句海边旅行日记', body), false);
  assert.equal(verifyQuoteGrounded('海边', body), false);

  const payload = {
    candidates: [
      {
        content: {
          parts: [
            { thought: true, text: 'internal reasoning should be skipped' },
            { text: '```json\n{"answer":"ok"}\n```' }
          ]
        }
      }
    ],
    usageMetadata: {
      promptTokenCount: 1000,
      cachedContentTokenCount: 200,
      candidatesTokenCount: 300,
      thoughtsTokenCount: 100,
      totalTokenCount: 1400
    }
  };
  const rawText = extractGeminiResponseText(payload);
  assert.equal(rawText.includes('internal reasoning'), false);
  assert.deepEqual(JSON.parse(JSON.stringify(parseJsonLenient(rawText))), { answer: 'ok' });

  const usage = extractGeminiUsage(payload, 'gemini-4-hydrogen', '2026-12-30');
  assert.equal(usage.promptTokens, 1000);
  assert.equal(usage.thinkingTokens, 100);
  assert.equal(usage.outputTokens, 400);
  assert.ok(usage.estimatedCostUsd > 0);
  assert.equal(supportsGeminiThinking('gemini-4-hydrogen'), true);
  assert.equal(supportsGeminiThinking('gemini-3.5-flash-lite'), false);
  assert.ok(getAiModelPricing('gemini-3.5-flash-lite').input < getAiModelPricing('gemini-4-hydrogen').input);
});

test('fuseHybridHits and findSimilarOldEntries respect cutoffs, exclusions, and 30-day preference', () => {
  const s1 = { path: 'a.md', hdr: '## 09:00', occ: 0, date: '2026-12-30' };
  const s2 = { path: 'b.md', hdr: '## 09:00', occ: 0, date: '2026-12-28' };
  const s3 = { path: 'c.md', hdr: '## 09:00', occ: 0, date: '2026-10-01' };
  const s4 = { path: 'd.md', hdr: '## 09:00', occ: 0, date: '2026-09-01' };

  const fused = fuseHybridHits(
    [s1],
    [
      { section: s1, similarity: 0.85 },
      { section: s2, similarity: 0.78 },
      { section: s3, similarity: 0.45 }
    ],
    { limit: 10, minSim: 0.5, maxDrop: 0.14 }
  );
  assert.equal(fused.length, 2);
  assert.equal(fused[0].matchType, 'both');
  assert.equal(fused[1].matchType, 'semantic');

  const vecMap = new Map([
    [entryVectorKey(s1), { vector: l2Normalize([1, 0]) }],
    [entryVectorKey(s2), { vector: l2Normalize([0.99, 0.1]) }],
    [entryVectorKey(s3), { vector: l2Normalize([0.9, 0.43]) }],
    [entryVectorKey(s4), { vector: l2Normalize([0.95, 0.31]) }]
  ]);
  const excluded = { [entryVectorKey(s4)]: true };
  // Should skip excluded s4, prefer >=30 days apart (s3) over 2-day-old s2
  const echoes = findSimilarOldEntries(s1, [s1, s2, s3, s4], vecMap, excluded, { minDaysApart: 30, limit: 2, minSim: 0.55 });
  assert.equal(echoes.length, 1);
  assert.equal(echoes[0].section.date, '2026-10-01');

  // Fallback to younger entries when no >=30d echo exists
  const youngEchoes = findSimilarOldEntries(s1, [s1, s2], vecMap, {}, { minDaysApart: 30, limit: 2, minSim: 0.55 });
  assert.equal(youngEchoes.length, 1);
  assert.equal(youngEchoes[0].section.date, '2026-12-28');
});

test('GeminiDiaryService syncVectors, hybridSearch, askQuestion, and generateCrossReview enforce exclusion & grounding', async () => {
  const store = createMemVectorStore();
  const s1 = { idx: 0, path: '日记/2026-12-20.md', hdr: '## 20:00｜读书', occ: 0, date: '2026-12-20', time: '20:00', mood: '平静', sub: '读书', tags: ['阅读'], text: '今晚读完了《人类简史》，对认知革命这一章很有共鸣。', content: '今晚读完了《人类简史》，对认知革命这一章很有共鸣。' };
  const s2 = { idx: 0, path: '日记/2026-12-29.md', hdr: '## 22:00｜私密', occ: 0, date: '2026-12-29', time: '22:00', mood: '低落', sub: '私密', tags: [], text: '这是一条排除在 AI 之外的私密日记。', content: '这是一条排除在 AI 之外的私密日记。' };
  const excluded = { [entryVectorKey(s2)]: true };

  // Seed stale excluded vector to ensure syncVectors deletes it
  await store.putMany([{ key: entryVectorKey(s2), vector: l2Normalize([1, 0]) }]);

  const calls = [];
  const svc = new GeminiDiaryService({
    vectorStore: store,
    fetch: async (url, init) => {
      const body = JSON.parse(init.body);
      calls.push({ url, body });
      if (url.includes(':batchEmbedContents')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            embeddings: body.requests.map(() => ({ values: Array.from({ length: 768 }, (_, i) => (i === 0 ? 1 : 0)) }))
          })
        };
      }
      if (url.includes('gemini-3.5-flash-lite:generateContent')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            candidates: [{
              content: {
                parts: [{
                  text: JSON.stringify({
                    answer: '你在 12 月 20 日读完了《人类简史》。',
                    sufficient: true,
                    insufficiencyNote: '',
                    citations: [
                      { id: 'E1', quote: '读完了《人类简史》，对认知革命这一章很有共鸣' },
                      { id: 'E1', quote: '这是一句模型编造的假引用' }
                    ]
                  })
                }]
              }
            }],
            usageMetadata: { promptTokenCount: 300, candidatesTokenCount: 80, totalTokenCount: 380 }
          })
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{
            content: {
              parts: [{
                text: JSON.stringify({
                  headline: '年末保持了安静的阅读节奏',
                  recurringThemes: [{ title: '阅读与思考', summary: '重拾深度阅读。', citations: [{ id: 'E1', quote: '对认知革命这一章很有共鸣' }] }],
                  recurringPeople: [],
                  plansAndDecisions: [],
                  worriesAndEnergizers: [],
                  gentleReflection: '继续保持这份从容。'
                })
              }]
            }
          }],
          usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 120, thoughtsTokenCount: 50, totalTokenCount: 670 }
        })
      };
    }
  });

  const cfg = { apiKey: 'test-key', baseUrl: 'https://generativelanguage.googleapis.com', qaModel: 'gemini-3.5-flash-lite', reviewModel: 'gemini-4-hydrogen' };
  const syncRes = await svc.syncVectors([s1, s2], excluded, cfg);
  assert.equal(syncRes.indexedNow, 1);
  assert.equal(store.map.has(entryVectorKey(s1)), true);
  assert.equal(store.map.has(entryVectorKey(s2)), false);

  // Second sync is a no-op because hash matches
  const syncRes2 = await svc.syncVectors([s1, s2], excluded, cfg);
  assert.equal(syncRes2.indexedNow, 0);

  const hits = await svc.hybridSearch('人类简史', [s1, s2], excluded, cfg);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].section.date, '2026-12-20');

  const qa = await svc.askQuestion('我最近读了什么书？', [s1, s2], excluded, cfg);
  assert.equal(qa.sufficient, true);
  assert.equal(qa.citations.length, 1);
  assert.equal(qa.citations[0].date, '2026-12-20');
  assert.equal(qa.retrievedCount, 1);

  const rev = await svc.generateCrossReview({ rangeKey: '30d', focusTopic: '' }, [s1, s2], excluded, '2026-12-30', cfg);
  assert.equal(rev.entryCount, 1);
  assert.equal(rev.content.headline, '年末保持了安静的阅读节奏');
  assert.equal(rev.content.recurringThemes.length, 1);
  assert.equal(rev.content.recurringThemes[0].citations.length, 1);
  assert.equal(rev.usage.thinkingTokens, 50);
});

test('DEFAULT_SETTINGS includes AI/reading fields and renderMonth displays per-day + monthly entry counts', () => {
  assert.equal(DEFAULT_SETTINGS.qaModel, 'gemini-3.5-flash-lite');
  assert.equal(DEFAULT_SETTINGS.reviewModel, 'gemini-4-hydrogen');
  assert.equal(DEFAULT_SETTINGS.autoEmbedNewEntries, false);
  assert.equal(DEFAULT_SETTINGS.readingSerif, false);
  assert.equal(DEFAULT_SETTINGS.readingFontSize, 15);
  assert.equal(DEFAULT_SETTINGS.readingLineHeight, 1.8);
  assert.ok(AI_MODELS.length >= 4);
  assert.ok(AI_REVIEW_RANGES.length === 5);

  const calEl = { innerHTML: '' };
  const fakeView = {
    S: { month: '2026-12', date: '2026-12-30' },
    visibleMonth: '2026-12',
    days: () => [
      { date: '2026-12-30', sections: [{ idx: 0 }, { idx: 1 }, { idx: 2 }] },
      { date: '2026-12-15', sections: [{ idx: 0 }] }
    ],
    setHeaderMonth: () => {},
    q: (sel) => (sel === '.ds-mcal' ? calEl : null),
    icons: () => {}
  };
  DiaryStreamView.prototype.renderMonth.call(fakeView);
  assert.ok(calEl.innerHTML.includes('<span class="ds-mhd-cnt">4 篇</span>'));
  assert.ok(calEl.innerHTML.includes('data-date="2026-12-30"><span>30</span><i class="ds-md-cnt">3</i></button>'));
  assert.ok(calEl.innerHTML.includes('data-date="2026-12-15"><span>15</span><i class="ds-md-cnt">1</i></button>'));
});

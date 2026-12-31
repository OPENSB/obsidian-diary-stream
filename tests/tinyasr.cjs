const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const source = readFileSync(join(__dirname, '..', 'main.js'), 'utf8');
class MockTFile {}
const notices = [];
const context = vm.createContext({
  module: { exports: {} },
  TextDecoder,
  TextEncoder,
  Uint8Array,
  Float32Array,
  ArrayBuffer,
  Blob,
  Response,
  AbortController,
  DOMException,
  WebAssembly,
  setTimeout,
  clearTimeout,
  window: { setInterval, clearInterval, setTimeout, clearTimeout },
  require: () => ({
    ItemView: class {},
    Plugin: class {},
    PluginSettingTab: class {},
    Notice: class { constructor(msg) { notices.push(msg); } },
    TFile: MockTFile,
    setIcon: () => {},
    normalizePath: (p) => String(p || '').replace(/\/+/g, '/').replace(/^\/|\/$/g, '')
  })
});

vm.runInContext(
  source + '\nthis.api = { DEFAULT_SETTINGS, TINYASR_LANGUAGES, normalizeTinyAsrLang, joinTinyAsrWords, TinyASRTranscriptAssembler, InlineDictationTextSync, computePcmRmsDb, resampleTo16kChunk, gunzipArrayBuffer, TinyASRStore, TinyASRManager, Composer };',
  context
);

const {
  DEFAULT_SETTINGS,
  TINYASR_LANGUAGES,
  normalizeTinyAsrLang,
  joinTinyAsrWords,
  TinyASRTranscriptAssembler,
  InlineDictationTextSync,
  computePcmRmsDb,
  resampleTo16kChunk,
  gunzipArrayBuffer,
  TinyASRManager,
  Composer
} = context.api;

test('TinyASR defaults and language normalization map zh -> zh-Hans and preserve zh-Hant', () => {
  assert.equal(DEFAULT_SETTINGS.asrLanguage, 'zh');
  assert.equal(TINYASR_LANGUAGES.length, 2);
  assert.equal(normalizeTinyAsrLang('zh'), 'zh-Hans');
  assert.equal(normalizeTinyAsrLang('zh-Hans'), 'zh-Hans');
  assert.equal(normalizeTinyAsrLang('zh-Hant'), 'zh-Hant');
  assert.equal(normalizeTinyAsrLang(''), 'zh-Hans');
});

test('TinyASRTranscriptAssembler joins CJK without extra spaces, preserves English spaces and paragraph breaks', () => {
  const joined = joinTinyAsrWords([
    { text: '今天' },
    { text: '测试' },
    { text: 'TinyASR' },
    { text: 'offline' },
    { text: '模型。' },
    { text: '\n\n' },
    { text: '第二段' }
  ]);
  assert.equal(joined, '今天测试 TinyASR offline 模型。\n\n第二段');

  const asm = new TinyASRTranscriptAssembler();
  asm.apply([
    { type: 'partial', open: [{ text: '晚上' }], tail: [{ text: '散步' }] }
  ]);
  assert.equal(asm.snapshot().committed, '');
  assert.equal(asm.snapshot().liveUncommitted, '晚上散步');
  assert.equal(asm.snapshot().fullText, '晚上散步');

  asm.apply([
    { type: 'commit', words: [{ text: '晚上散步回来。' }] },
    { type: 'partial', open: [{ text: '风很舒服' }], tail: [] }
  ]);
  assert.equal(asm.snapshot().committed, '晚上散步回来。');
  assert.equal(asm.snapshot().liveUncommitted, '风很舒服');
  assert.equal(asm.snapshot().fullText, '晚上散步回来。风很舒服');

  asm.apply([
    { type: 'replace', words: [{ text: '晚上散步回来。' }, { text: '\n\n' }, { text: '风很舒服。' }] }
  ]);
  assert.equal(asm.snapshot().formattedFinalText, '晚上散步回来。\n\n风很舒服。');
  assert.equal(asm.snapshot().fullText, '晚上散步回来。\n\n风很舒服。');
});

test('InlineDictationTextSync streams live updates, applies paragraph-formatted final text, and protects manual edits', () => {
  // 1) Untouched dictation appended to existing text applies formattedFinalText on finish
  const sync = new InlineDictationTextSync();
  sync.begin('先写了一行');
  let cur = '先写了一行';

  let r = sync.apply({ committed: '', liveUncommitted: '今天天气', formattedFinalText: null }, cur, false);
  assert.equal(r.changed, true);
  cur = r.text;
  assert.equal(cur, '先写了一行\n\n今天天气');

  r = sync.apply({ committed: '今天天气不错。', liveUncommitted: '晚上想散步', formattedFinalText: null }, cur, false);
  cur = r.text;
  assert.equal(cur, '先写了一行\n\n今天天气不错。晚上想散步');

  r = sync.apply({
    committed: '今天天气不错。晚上想散步。',
    liveUncommitted: '',
    formattedFinalText: '今天天气不错。\n\n晚上想散步。'
  }, cur, true);
  assert.equal(r.text, '先写了一行\n\n今天天气不错。\n\n晚上想散步。');

  // 2) Manual user edit mid-dictation is preserved and NOT overwritten by formattedFinalText
  const sync2 = new InlineDictationTextSync();
  sync2.begin('');
  let cur2 = '';
  cur2 = sync2.apply({ committed: '你好世界。', liveUncommitted: '测试', formattedFinalText: null }, cur2, false).text;
  assert.equal(cur2, '你好世界。测试');
  // User manually deletes "世界" before finish
  cur2 = '你好。测试';
  const final2 = sync2.apply({
    committed: '你好世界。测试完成。',
    liveUncommitted: '',
    formattedFinalText: '你好世界。\n\n测试完成。'
  }, cur2, true);
  assert.equal(final2.text, '你好。测试完成。');
});

test('resampleTo16kChunk downsamples 48 kHz to 16 kHz and computePcmRmsDb bounds silence/full-scale', () => {
  const st = { t: 0, p: 0, q: 0 };
  const input48k = new Float32Array(480);
  for (let i = 0; i < input48k.length; i++) input48k[i] = 0.5;
  const out16k = resampleTo16kChunk(input48k, st, 48000);
  assert.ok(out16k.length >= 159 && out16k.length <= 161, `unexpected length ${out16k.length}`);
  assert.ok(Math.abs(out16k[50] - 0.5) < 1e-4);

  const pass = resampleTo16kChunk(new Float32Array([0.2, -0.2]), { t: 0, p: 0, q: 0 }, 16000);
  assert.equal(pass.length, 2);

  assert.equal(computePcmRmsDb(new Float32Array(16)), -60);
  const loud = computePcmRmsDb(new Float32Array(16).fill(1));
  assert.ok(loud <= 0 && loud > -0.1);
});

test('TinyASRManager downloads, caches, inspects, and clears offline assets via store + mirrors', async () => {
  const memDb = new Map();
  const fakeStore = {
    async get(k) { return memDb.get(k) || null; },
    async put(rec) { memDb.set(rec.key, rec); },
    async clearAll() { memDb.clear(); },
    async inspect() {
      const req = ['wasm', 'zh.tzf', 'silero_vad.onnx', 'tinypar.tpar'];
      const missing = req.filter((k) => !memDb.has(k));
      let totalBytes = 0;
      for (const k of req) if (memDb.has(k)) totalBytes += memDb.get(k).bytes;
      return { ready: missing.length === 0, totalBytes, wasmName: memDb.get('wasm')?.name || '', missing };
    }
  };
  const payload = new Uint8Array(12000).fill(7).buffer;
  const fetchedUrls = [];
  const mgr = new TinyASRManager({
    store: fakeStore,
    gunzip: async (buf) => buf,
    fetch: async (url) => {
      fetchedUrls.push(url);
      // Force fallback from relaxed.wasm to tinyasr.wasm by returning non-wasm bytes for relaxed
      if (url.endsWith('tinyasr-relaxed.wasm')) {
        return { ok: true, arrayBuffer: async () => new Uint8Array([0, 1, 2, 3]).buffer };
      }
      return { ok: true, arrayBuffer: async () => payload.slice(0) };
    }
  });

  const s0 = await mgr.refreshState();
  assert.equal(s0.status, 'not_downloaded');

  const s1 = await mgr.downloadModels();
  assert.equal(s1.status, 'ready');
  assert.equal(s1.wasmName, 'tinyasr.wasm');
  assert.equal(s1.totalBytes, 48000);
  assert.ok(fetchedUrls.some((u) => u.endsWith('zh.tzf.gz')));
  assert.ok(fetchedUrls.some((u) => u.endsWith('silero_vad.onnx.gz')));
  assert.ok(fetchedUrls.some((u) => u.endsWith('tinypar.tpar.gz')));

  const s2 = await mgr.deleteModels();
  assert.equal(s2.status, 'not_downloaded');
  assert.equal(memDb.size, 0);
});

test('gunzipArrayBuffer passes uncompressed buffers through unchanged', async () => {
  const plain = new Uint8Array([1, 2, 3, 4]).buffer;
  const out = await gunzipArrayBuffer(plain);
  assert.equal(out.byteLength, 4);
});

test('Composer dictation marks edit dirty, prevents voice attachment creation, and cleans up on stopRec', async () => {
  const c = Object.create(Composer.prototype);
  let micStopped = false;
  let cancelledSid = null;
  let finishedSid = null;
  const fakeTa = { value: '已有文字', focus() {}, setSelectionRange() {} };
  Object.assign(c, {
    mode: 'edit',
    blocks: [{ id: 'b0', type: 'text', text: '已有文字' }],
    activeBlockId: 'b0',
    activeCaret: 4,
    atts: [],
    tags: [],
    sub: '',
    mood: '',
    weather: null,
    when: null,
    buji: false,
    busy: false,
    rec: null,
    dictation: null,
    ta: fakeTa,
    box: { isConnected: true, querySelector: () => fakeTa, classList: { add() {}, remove() {} } },
    host: {
      dayStartHour: () => 4,
      asr: () => ({
        cancelSession: (sid) => { cancelledSid = sid; },
        finishSession: async (sid) => { finishedSid = sid; }
      })
    },
    q: () => null,
    autosize: () => {},
    scrollCaretIntoView: () => {},
    update: () => {},
    updateRecButton: () => {},
    renderAsrSlot: () => {}
  });
  c.initialEditState = c.editSignature();

  assert.equal(c.isDirty(), false);
  const sync = new InlineDictationTextSync();
  sync.begin('已有文字');
  c.dictation = {
    phase: 'listening',
    sessionId: 42,
    mic: { stop: () => { micStopped = true; } },
    sync,
    blockId: 'b0',
    t0: Date.now(),
    accMs: 0,
    timer: 0,
    aborted: false
  };
  assert.equal(c.isDictating(), true);
  assert.equal(c.isDirty(), true);

  // Live dictation updates text directly in block without adding any voice attachment
  c.applyDictationSnapshot(c.dictation, { committed: '口述内容。', liveUncommitted: '', formattedFinalText: null }, false);
  assert.equal(c.blocks[0].text, '已有文字\n\n口述内容。');
  assert.equal(c.atts.length, 0);

  // Completing dictation finishes session cleanly and clears dictation state
  await c.stopRec(false);
  assert.equal(micStopped, true);
  assert.equal(finishedSid, 42);
  assert.equal(cancelledSid, null);
  assert.equal(c.isDictating(), false);
  assert.equal(c.atts.length, 0);
});

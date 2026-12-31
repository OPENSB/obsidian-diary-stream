/* 日记流 diary-stream — 把日记库当数据库的 memos 式前端 */
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

// src/main.ts
var main_exports = {};
__export(main_exports, {
  default: () => DiaryStreamPlugin
});
module.exports = __toCommonJS(main_exports);
var import_obsidian5 = require("obsidian");

// src/view.ts
var import_obsidian3 = require("obsidian");

// src/core.ts
var WD = ["\u5468\u65E5", "\u5468\u4E00", "\u5468\u4E8C", "\u5468\u4E09", "\u5468\u56DB", "\u5468\u4E94", "\u5468\u516D"];
var IMG_EXT = /\.(jpe?g|png|gif|webp|heic|heif|bmp|svg|avif)$/i;
var AUD_EXT = /\.(m4a|mp3|wav|aac|ogg|oga|opus|webm|amr|flac|3gp)$/i;
var EMBED_RE = /!\[\[([^\]|#^]+)(?:[#^][^\]|]*)?(?:\|[^\]]*)?\]\]/g;
var TAG_CHARS = "[\\p{L}\\p{N}_\\-\\/]";
var TAG_RE = new RegExp(`(^|[\\s\\u3000-\\u303f\\uff00-\\uffef(\uFF08\\[\u3010])#(${TAG_CHARS}+)`, "gu");
var TAG_LINE_RE = new RegExp(`^\\s*(#${TAG_CHARS}+\\s*)+$`, "u");
var pad2 = (n) => String(n).padStart(2, "0");
var ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
var hm = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
var parseYmd = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
var weekday = (date) => WD[parseYmd(date).getDay()];
function logicalDate(d, dayStartHour = 4) {
  const x = new Date(d.getTime());
  if (x.getHours() < dayStartHour) x.setDate(x.getDate() - 1);
  return ymd(x);
}
function entryTime(when, dayStartHour = 4, recordedAt = null) {
  const targetDate = logicalDate(when, dayStartHour);
  const stamp = recordedAt || when;
  const actualDate = ymd(stamp);
  return { time: hm(stamp), timeDate: actualDate === targetDate ? null : actualDate };
}
function recordDateLabel(actualDate, diaryDate) {
  const year = actualDate.slice(0, 4) === diaryDate.slice(0, 4) ? "" : `${actualDate.slice(0, 4)}年`;
  return `${year}${+actualDate.slice(5, 7)}月${+actualDate.slice(8)}日`;
}
function sectionTimeLabel(section) {
  return section.recordedDate && section.recordedDate !== section.date
    ? `${recordDateLabel(section.recordedDate, section.date)} ${section.time}`
    : section.time || "";
}
function sectionCopyText(s) {
  if (!s) return "";
  const subClean = s.buji ? (s.sub || "").replace(/^\u8865\u8BB0\s*[·|｜:\uFF1A-]?\s*/, "").trim() : (s.sub || "").trim();
  const body = (s.content || "").trim();
  const parts = [subClean, body].filter(Boolean);
  return parts.length ? parts.join("\n\n") : (s.raw || "").trim();
}
function countDiaryChars(text) {
  if (!text) return 0;
  return String(text).replace(/\[\[DS_IMG:[^\]]+\]\]/g, "").replace(/\s+/g, "").length;
}
var MOOD_PRESETS = [
  "\u5E73\u9759", "\u5F00\u5FC3", "\u5145\u5B9E", "\u6109\u60A6", "\u677E\u5F1B", "\u7075\u611F",
  "\u4E13\u6CE8", "\u671F\u5F85", "\u611F\u52A8", "\u91CA\u7136", "\u601D\u8003", "\u7EA0\u7ED3",
  "\u75B2\u60EB", "\u7126\u8651", "\u70E6\u8E81", "\u59D4\u5C48", "\u4F4E\u843D", "\u6000\u5FF5"
];
function cleanMetaText(s, maxLen = 40) {
  return String(s || "").replace(/[\r\n\xB7|｜]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLen);
}
function normalizeMood(m) {
  return cleanMetaText(m, 12);
}
function normalizeWeather(w) {
  if (!w || typeof w !== "object") return null;
  const city = cleanMetaText(w.city || "", 60);
  const condition = cleanMetaText(w.condition || "", 20);
  const rawT = w.temperature;
  const hasT = rawT !== "" && rawT !== null && rawT !== void 0 && Number.isFinite(Number(rawT));
  const numT = hasT ? Math.round(Number(rawT)) : null;
  const temperature = numT !== null && numT >= -100 && numT <= 70 ? numT : null;
  if (!city && !condition && temperature === null) return null;
  const out = { city, condition, temperature };
  if (w.manual === true) out.manual = true;
  if (typeof w.observedAt === "string" && w.observedAt) out.observedAt = w.observedAt;
  return out;
}
function formatWeatherLabel(w) {
  const nw = normalizeWeather(w);
  if (!nw) return "";
  const temp = Number.isFinite(nw.temperature) ? `${Math.round(nw.temperature)}\xB0` : "";
  return [nw.city, nw.condition, temp].filter(Boolean).join(" ");
}
function formatEntryMetaLine(mood, weather) {
  const m = normalizeMood(mood);
  const w = normalizeWeather(weather);
  const parts = [];
  if (m) parts.push(`\u5FC3\u60C5\uFF1A${m}`);
  if (w?.city) parts.push(`\u5730\u70B9\uFF1A${w.city}`);
  const wt = [w?.condition || "", Number.isFinite(w?.temperature) ? `${Math.round(w.temperature)}\xB0` : ""].filter(Boolean).join(" ");
  if (wt) parts.push(`\u5929\u6C14\uFF1A${wt}`);
  return parts.length ? `> ${parts.join(" \xB7 ")}` : "";
}
function parseEntryMetaLine(line) {
  const m = String(line || "").match(/^\s*>\s*((?:\u5FC3\u60C5|\u5730\u70B9|\u5929\u6C14)\uFF1A.+)$/);
  if (!m) return null;
  const segs = m[1].split(/\s*\xB7\s*/).filter(Boolean);
  if (!segs.length) return null;
  let mood = "";
  let city = "";
  let condition = "";
  let temperature = null;
  for (const seg of segs) {
    const kv = seg.match(/^(\u5FC3\u60C5|\u5730\u70B9|\u5929\u6C14)\uFF1A(.*)$/);
    if (!kv) return null;
    const key = kv[1], val = kv[2].trim();
    if (key === "\u5FC3\u60C5") mood = normalizeMood(val);
    else if (key === "\u5730\u70B9") city = cleanMetaText(val, 60);
    else if (key === "\u5929\u6C14") {
      const tm = val.match(/(-?\d+(?:\.\d+)?)\s*(?:\xB0C?|\u2103)?$/);
      if (tm) {
        const n = Math.round(Number(tm[1]));
        if (Number.isFinite(n) && n >= -100 && n <= 70) temperature = n;
        condition = cleanMetaText(val.slice(0, tm.index), 20);
      } else {
        condition = cleanMetaText(val, 20);
      }
    }
  }
  const weather = normalizeWeather({ city, condition, temperature });
  if (!mood && !weather) return null;
  return { mood, weather };
}
var okTag = (t) => !!t && !/^[\d\/_-]+$/.test(t);
var normTag = (t) => t.trim().replace(/^#+/, "").replace(/[\s,，;；]+/g, "-").replace(/^-+|-+$/g, "");
function isTagLine(l) {
  if (/^#{1,6}\s/.test(l) || !TAG_LINE_RE.test(l)) return false;
  return scanTags(l).length > 0;
}
function scanTags(text) {
  const out = [];
  let fence = false;
  for (const line of text.split(/\r\n|\n|\r/)) {
    if (/^\s*(```|~~~)/.test(line)) {
      fence = !fence;
      continue;
    }
    if (fence || /^#{1,6}\s/.test(line)) continue;
    const clean = line.replace(/`[^`]*`/g, " ");
    for (const m of clean.matchAll(TAG_RE)) if (okTag(m[2]) && !out.includes(m[2])) out.push(m[2]);
  }
  return out;
}
function splitLines(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    let j = i;
    while (j < s.length && s[j] !== "\n" && s[j] !== "\r") j++;
    const eol = j >= s.length ? "" : s[j] === "\r" && s[j + 1] === "\n" ? "\r\n" : s[j];
    out.push({ text: s.slice(i, j), eol });
    i = j + eol.length;
  }
  return out;
}
var joinLines = (ls) => ls.map((l) => l.text + l.eol).join("");
function detectEol(s) {
  const m = s.match(/\r\n|\n|\r/);
  return m ? m[0] : "\n";
}
var DEFAULT_TAG = "\u65E5\u8BB0";
function normFmTags(v) {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,，\s]+/) : v == null ? [] : [v];
  return dedupe(raw.filter((x) => typeof x === "string" || typeof x === "number").map((x) => String(x).trim().replace(/^#+/, "").trim()).filter(Boolean));
}
function withFmTags(day, extra = []) {
  const fmTags = dedupe([...day.fmTags, ...normFmTags(extra)]);
  const entry = new Set(day.sections.flatMap((s) => s.tags));
  const fileLevel = fmTags.filter((t) => t !== DEFAULT_TAG);
  const dayTags = fileLevel.filter((t) => !entry.has(t));
  for (const s of day.sections) s.allTags = dedupe([...s.tags, ...dayTags]);
  return { ...day, fmTags, dayTags };
}
function parseFrontmatter(lines) {
  const fm = {};
  if (!lines.length || lines[0].text.trim() !== "---") return { fm, end: 0, has: false };
  let j = -1;
  for (let i = 1; i < lines.length; i++) if (/^(---|\.\.\.)\s*$/.test(lines[i].text)) {
    j = i;
    break;
  }
  if (j < 0) return { fm, end: 0, has: false };
  let listKey = null;
  for (const { text } of lines.slice(1, j)) {
    const li = text.match(/^\s*-(?:\s+(.*))?$/);
    if (li && listKey) {
      const v2 = unq((li[1] || "").trim());
      if (v2) fm[listKey].push(v2);
      continue;
    }
    const kv = text.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) {
      listKey = null;
      continue;
    }
    const v = kv[2].trim();
    if (v === "") {
      fm[kv[1]] = [];
      listKey = kv[1];
      continue;
    }
    listKey = null;
    if (/^\[.*\]$/.test(v)) fm[kv[1]] = v.slice(1, -1).split(",").map((x) => unq(x.trim())).filter(Boolean);
    else if (/^[[{|>]/.test(v)) continue;
    else fm[kv[1]] = unq(v);
  }
  return { fm, end: j + 1, has: true };
}
var unq = (s) => s.replace(/^["']|["']$/g, "");
var HDR_TIME = /^(?:(\d{4}-\d{2}-\d{2})\s+)?(\d{1,2}:\d{2})\s*(?:[｜|]\s*)?(.*)$/;
function parseDay(path, text, dayStartHour = 4) {
  const lines = splitLines(text);
  const { fm, end: fmEnd, has } = parseFrontmatter(lines);
  const date = (typeof fm.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(fm.date) ? fm.date : (path.match(/(\d{4}-\d{2}-\d{2})/) || [])[1]) || "";
  const raws = [];
  let cur = { hdr: null, start: fmEnd, end: lines.length };
  let seenTitle = false, fence = false, sawContent = false;
  for (let i = fmEnd; i < lines.length; i++) {
    const l = lines[i].text;
    if (/^\s*(```|~~~)/.test(l)) fence = !fence;
    if (!fence && !seenTitle && !sawContent && /^#\s/.test(l)) {
      seenTitle = true;
      cur.start = i + 1;
      continue;
    }
    if (!fence && /^##\s+/.test(l)) {
      cur.end = i;
      raws.push(cur);
      cur = { hdr: l, start: i, end: lines.length };
      sawContent = true;
      continue;
    }
    if (l.trim()) sawContent = true;
  }
  cur.end = lines.length;
  raws.push(cur);
  const occ = /* @__PURE__ */ new Map();
  const sections = [];
  for (const r of raws) {
    const bodyStart = r.hdr ? r.start + 1 : r.start;
    let ce = r.end;
    while (ce > bodyStart && !lines[ce - 1].text.trim()) ce--;
    if (!r.hdr && ce <= bodyStart) continue;
    if (!r.hdr) {
      while (r.start < ce && !lines[r.start].text.trim()) r.start++;
    }
    const body = lines.slice(r.hdr ? bodyStart : r.start, ce).map((l) => l.text);
    const tagLine = [];
    let k2 = body.length;
    while (k2 > 0 && (isTagLine(body[k2 - 1]) || !body[k2 - 1].trim())) {
      if (body[k2 - 1].trim()) tagLine.unshift(...scanTags(body[k2 - 1]));
      k2--;
    }
    let bodyFrom = 0;
    while (bodyFrom < k2 && !body[bodyFrom].trim()) bodyFrom++;
    let mood = "", weather = null, hasMetaLine = false;
    if (bodyFrom < k2) {
      const parsedMeta = parseEntryMetaLine(body[bodyFrom]);
      if (parsedMeta) {
        mood = parsedMeta.mood;
        weather = parsedMeta.weather;
        hasMetaLine = true;
        bodyFrom++;
        if (bodyFrom < k2 && !body[bodyFrom].trim()) bodyFrom++;
      }
    }
    const content = body.slice(hasMetaLine ? bodyFrom : 0, k2).join("\n").replace(/^\s*\n/, "").trimEnd();
    let time = null, timeDate = null, sub = "";
    if (r.hdr) {
      const h = r.hdr.replace(/^##\s+/, "").trim();
      const t = h.match(HDR_TIME);
      if (t) {
        timeDate = t[1] || null;
        time = t[2].padStart(5, "0");
        sub = t[3].trim();
      } else sub = h;
    }
    let recordedDate = time ? timeDate || date : null;
    if (time && !timeDate && date && +time.slice(0, 2) < dayStartHour) {
      const actual = parseYmd(date);
      actual.setDate(actual.getDate() + 1);
      recordedDate = ymd(actual);
    }
    const key = r.hdr ?? "\0";
    const o = occ.get(key) ?? 0;
    occ.set(key, o + 1);
    const embeds = [...content.matchAll(EMBED_RE)].map((m) => m[1].trim());
    const inlineTags = scanTags(content);
    sections.push({
      idx: sections.length,
      date,
      path,
      time,
      timeDate,
      recordedDate,
      sub,
      hdr: r.hdr,
      occ: o,
      start: r.start,
      end: r.end,
      contentEnd: ce,
      raw: lines.slice(r.start, ce).map((l) => l.text).join("\n"),
      content,
      tagLine: dedupe(tagLine),
      tags: dedupe([...tagLine, ...inlineTags]),
      allTags: [],
      late: !!(time && +time.slice(0, 2) < dayStartHour),
      buji: /补记/.test(sub),
      mood,
      weather,
      hasMetaLine,
      embeds,
      hasImg: embeds.some((e) => IMG_EXT.test(e)),
      hasVoice: embeds.some((e) => AUD_EXT.test(e)),
      text: content.replace(EMBED_RE, " ").replace(/^#+\s*/gm, "")
    });
  }
  return withFmTags({ path, date, fm, fmEnd, hasFm: has, size: utf8Len(text), sections, fmTags: normFmTags(fm.tags ?? fm.tag), dayTags: [] });
}
function dedupe(a) {
  return [...new Set(a)];
}
var utf8Len = (s) => {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0);
    n += c < 128 ? 1 : c < 2048 ? 2 : c < 65536 ? 3 : 4;
  }
  return n;
};
var ConflictError = class extends Error {
  constructor() {
    super("\u8FD9\u4E00\u6761\u5728\u522B\u5904\u88AB\u6539\u8FC7\u4E86\uFF0C\u8BF7\u5237\u65B0\u540E\u518D\u8BD5");
    this.name = "ConflictError";
  }
};
var refOf = (s) => ({ hdr: s.hdr, occ: s.occ, raw: s.raw });
var cleanSub = (s) => s.replace(/[\r\n]+/g, " ").replace(/[｜|]/g, "\uFF0F").trim();
function headerFor(time, sub, timeDate = null) {
  const s = cleanSub(sub);
  return time ? `## ${timeDate ? timeDate + " " : ""}${time}${s ? "\uFF5C" + s : ""}` : `## ${s || "\uFF08\u8865\u8BB0\uFF09"}`;
}
function sectionLines(e, headless = false) {
  const out = [];
  if (!headless) out.push(headerFor(e.time, e.sub, e.timeDate));
  const metaLine = formatEntryMetaLine(e.mood, e.weather);
  const body = (e.body || "").replace(/\r\n|\r/g, "\n").replace(/\s+$/, "");
  if (metaLine) {
    out.push(metaLine);
    if (body) out.push("");
  }
  if (body) out.push(...body.split("\n"));
  const tags = dedupe((e.tags || []).map(normTag).filter(okTag));
  if (tags.length) {
    if (body || metaLine) out.push("");
    out.push(tags.map((t) => "#" + t).join(" "));
  }
  return out;
}
function newFileText(date, source = "memos", eol = "\n") {
  return ["---", `date: "${date}"`, `source: "${source}"`, 'tags: ["\u65E5\u8BB0"]', "---", `# ${date} ${weekday(date)}`, ""].join(eol);
}
function appendSection(text, e) {
  const eol = detectEol(text);
  const m = text.match(/(\r\n|\n|\r)*$/);
  const trailing = (m[0].match(/\r\n|\n|\r/g) || []).length;
  const sep = text.length === 0 ? "" : trailing === 0 ? eol + eol : trailing === 1 ? eol : "";
  return text + sep + sectionLines(e).join(eol) + eol;
}
function locate(text, ref, dayStartHour) {
  const day = parseDay("", text, dayStartHour);
  const s = day.sections.find((x) => x.hdr === ref.hdr && x.occ === ref.occ);
  if (!s || s.raw !== ref.raw) throw new ConflictError();
  return { lines: splitLines(text), s, day };
}
function replaceSection(text, ref, e, dayStartHour = 4) {
  const { lines, s } = locate(text, ref, dayStartHour);
  const eol = detectEol(text);
  const old = lines.slice(s.start, s.contentEnd).map((l) => l.text);
  const out = [];
  const bodyStartOff = s.hdr ? 1 : 0;
  if (s.hdr) out.push(cleanSub(e.sub) === s.sub ? s.hdr : headerFor(s.time, e.sub || (s.time ? "" : s.sub), s.timeDate));
  let k2 = old.length;
  while (k2 > bodyStartOff && (isTagLine(old[k2 - 1]) || !old[k2 - 1].trim())) k2--;
  let oldBodyStart = bodyStartOff;
  if (s.hasMetaLine) {
    while (oldBodyStart < k2 && !old[oldBodyStart].trim()) oldBodyStart++;
    if (oldBodyStart < k2 && parseEntryMetaLine(old[oldBodyStart])) {
      oldBodyStart++;
      if (oldBodyStart < k2 && !old[oldBodyStart].trim()) oldBodyStart++;
    }
  }
  const oldBodyLines = old.slice(oldBodyStart, k2);
  const nextMood = e.mood === void 0 ? s.mood : e.mood;
  const nextWeather = e.weather === void 0 ? s.weather : e.weather;
  const metaLine = formatEntryMetaLine(nextMood, nextWeather);
  const newBody = (e.body || "").replace(/\r\n|\r/g, "\n").replace(/\s+$/, "");
  const bodyLines = newBody === s.content ? oldBodyLines : newBody ? newBody.split("\n") : [];
  if (metaLine) {
    out.push(metaLine);
    if (bodyLines.length) out.push("");
  }
  out.push(...bodyLines);
  const tags = dedupe((e.tags || []).map(normTag).filter(okTag));
  const sameTags = tags.length === s.tagLine.length && tags.every((t, i) => t === s.tagLine[i]);
  if (sameTags && s.tagLine.length && newBody === s.content && !metaLine && !s.hasMetaLine) out.push(...old.slice(k2));
  else if (tags.length) {
    if (bodyLines.length || metaLine) out.push("");
    out.push(tags.map((t) => "#" + t).join(" "));
  }
  if (!s.hdr && !out.length) out.push("");
  const repl = out.map((t) => ({ text: t, eol }));
  const lastOld = lines[s.contentEnd - 1];
  if (repl.length && lastOld) repl[repl.length - 1].eol = lastOld.eol;
  return joinLines([...lines.slice(0, s.start), ...repl, ...lines.slice(s.contentEnd)]);
}
function removeSection(text, ref, dayStartHour = 4) {
  const { lines, s } = locate(text, ref, dayStartHour);
  let from = s.start;
  const to = s.end;
  const fmEnd = parseFrontmatter(lines).end;
  if (to >= lines.length) while (from > fmEnd && !lines[from - 1].text.trim()) from--;
  const removed = joinLines(lines.slice(s.start, s.contentEnd)).replace(/(\r\n|\n|\r)$/, "");
  const kept = [...lines.slice(0, from), ...lines.slice(to)];
  const out = joinLines(kept);
  return { text: out, removed, emptyAfter: parseDay("", out, dayStartHour).sections.length === 0 };
}
function entryTagUnion(text, dayStartHour = 4) {
  return dedupe(parseDay("", text, dayStartHour).sections.flatMap((s) => s.tags));
}
function fmTagList(text) {
  const r = readTagsKey(splitLines(text));
  return r && r.ok ? r.cur.map(k) : [];
}
var k = (t) => t.replace(/^#+/, "").trim();
function readTagsKey(lines) {
  const { end, has } = parseFrontmatter(lines);
  if (!has) return null;
  let ti = -1, tEnd = -1;
  for (let i = 1; i < end - 1; i++) if (/^tags:/.test(lines[i].text)) {
    ti = i;
    tEnd = i + 1;
    while (tEnd < end - 1 && /^\s*-(\s|$)/.test(lines[tEnd].text)) tEnd++;
    break;
  }
  const r = { ok: true, end, ti, tEnd, style: "none", cur: [], indent: "  " };
  if (ti < 0) return r;
  if (tEnd < end - 1 && /^\s+\S/.test(lines[tEnd].text) && !/^\s*-(\s|$)/.test(lines[tEnd].text)) r.ok = false;
  const v = lines[ti].text.replace(/^tags:\s*/, "").trim();
  if (/^\[.*\]$/.test(v)) {
    r.style = "flow";
    r.cur = v.slice(1, -1).split(",").map((x) => unq(x.trim())).filter(Boolean);
    if (tEnd > ti + 1) r.ok = false;
  } else if (v === "") {
    r.style = "block";
    r.cur = lines.slice(ti + 1, tEnd).map((l) => unq(l.text.replace(/^\s*-\s*/, "").trim())).filter(Boolean);
    const m = lines[ti + 1]?.text.match(/^(\s*-\s*)/);
    if (m) r.indent = m[1].replace(/-\s*$/, "");
  } else if (/^[[{|>&*!]/.test(v) || /["']/.test(v.slice(1, -1)) || tEnd > ti + 1) r.ok = false;
  else {
    r.style = "scalar";
    r.cur = v.split(/[,\s]+/).map(unq).filter(Boolean);
  }
  return r;
}
function syncFmTags(before, after, dayStartHour = 4, owned = []) {
  const lines = splitLines(after);
  const r = readTagsKey(lines);
  if (!r || !r.ok) return after;
  const eol = detectEol(after);
  const u0 = before == null ? [] : entryTagUnion(before, dayStartHour);
  const u1 = entryTagUnion(after, dayStartHour);
  const curK = r.cur.map(k);
  const removable = new Set(owned.map(k).filter((t) => t !== DEFAULT_TAG && u0.includes(t) && !u1.includes(t)));
  const keepIdx = r.cur.map((_, i) => !removable.has(curK[i]));
  const kept = r.cur.filter((_, i) => keepIdx[i]);
  const keptK = kept.map(k);
  const prepend = keptK.includes(DEFAULT_TAG) ? [] : [DEFAULT_TAG];
  const add = u1.filter((t) => !keptK.includes(t) && !prepend.includes(t));
  const removedAny = keepIdx.includes(false);
  if (r.style !== "none" && !removedAny && !prepend.length && !add.length) return after;
  const q = (t) => JSON.stringify(t);
  let repl;
  if (r.style === "block") {
    const old = lines.slice(r.ti + 1, r.tEnd).filter((l) => l.text.replace(/^\s*-\s*/, "").trim());
    const keptLines = old.filter((_, i) => keepIdx[i]).map((l) => ({ text: l.text, eol }));
    repl = [{ text: lines[r.ti].text, eol }, ...prepend.map((t) => ({ text: `${r.indent}- ${t}`, eol })), ...keptLines, ...add.map((t) => ({ text: `${r.indent}- ${t}`, eol }))];
    if (r.tEnd - r.ti - 1 !== old.length || old.length !== r.cur.length) return after;
  } else if (r.style === "flow" && !removedAny && !prepend.length) {
    const t = lines[r.ti].text, a = t.indexOf("["), z = t.lastIndexOf("]");
    const inner = t.slice(a + 1, z).replace(/[\s,]*$/, "");
    repl = [{ text: t.slice(0, a + 1) + (inner.trim() ? inner + ", " : inner) + add.map(q).join(", ") + t.slice(z), eol }];
  } else {
    repl = [{ text: `tags: [${[...prepend.map(q), ...kept.map(q), ...add.map(q)].join(", ")}]`, eol }];
  }
  if (r.ti >= 0) {
    repl[repl.length - 1].eol = lines[r.tEnd - 1].eol;
    return joinLines([...lines.slice(0, r.ti), ...repl, ...lines.slice(r.tEnd)]);
  }
  return joinLines([...lines.slice(0, r.end - 1), ...repl, ...lines.slice(r.end - 1)]);
}
function planAppend(existing, date, e, source = "memos", dayStartHour = 4, owned = []) {
  const base = existing ?? newFileText(date, source);
  return syncFmTags(existing ?? base, appendSection(base, e), dayStartHour, owned);
}
function planEdit(text, ref, e, dayStartHour = 4, owned = []) {
  return syncFmTags(text, replaceSection(text, ref, e, dayStartHour), dayStartHour, owned);
}
function planDelete(text, ref, dayStartHour = 4, owned = []) {
  const r = removeSection(text, ref, dayStartHour);
  return { ...r, text: r.emptyAfter ? r.text : syncFmTags(text, r.text, dayStartHour, owned) };
}

// src/render.ts
var esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var EMBED_LINE = /^!\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]$/;
function inline(src, ctx) {
  return esc(src).split(/(`[^`]+`)/).map((part, i) => {
    if (i % 2) return `<code>${part.slice(1, -1)}</code>`;
    return part.replace(/!\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g, (_m, p) => embed(unesc(p), ctx, true)).replace(/\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g, (_m, p, a) => `<a class="internal-link" data-href="${p}">${a || p}</a>`).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a class="external-link" href="$2" target="_blank" rel="noopener">$1</a>').replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>").replace(/~~(.+?)~~/g, "<del>$1</del>").replace(/==(.+?)==/g, '<mark class="ds-hl">$1</mark>').replace(TAG_RE, (m, pre, t) => okTag(t) ? `${pre}<a class="ds-itag" data-tag="${t}">#${t}</a>` : m);
  }).join("");
}
var unesc = (s) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
function embed(link, ctx, inlineMode = false) {
  const name = link.split("/").pop() || link;
  const r = ctx.resolve(link.trim());
  if (IMG_EXT.test(link)) {
    if (!r) return `<span class="ds-missing">\u9644\u4EF6\u7F3A\u5931\uFF1A${esc(name)}</span>`;
    return `<figure class="ds-img"><img loading="lazy" decoding="async" alt="${esc(name)}" src="${esc(r.url)}" data-path="${esc(r.path)}"></figure>`;
  }
  if (AUD_EXT.test(link)) {
    if (!r) return `<span class="ds-missing">\u5F55\u97F3\u7F3A\u5931\uFF1A${esc(name)}</span>`;
    return `<span class="ds-voice" data-path="${esc(r.path)}"><button type="button" class="ds-vplay" aria-label="\u64AD\u653E" data-icon="play"></button><span class="ds-vlabel">\u8BED\u97F3</span><span class="ds-vbar"><i></i></span><span class="ds-vdur">--:--</span><audio preload="metadata" src="${esc(r.url)}"></audio></span>`;
  }
  return `<a class="internal-link ds-file" data-href="${esc(link)}">\u{1F4CE} ${esc(name)}</a>`;
}
function renderMarkdown(src, ctx) {
  const out = [];
  let list = null, code = null, para = [];
  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${para.map((l) => inline(l, ctx)).join("<br>")}</p>`);
      para = [];
    }
  };
  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };
  const close = () => {
    flushPara();
    closeList();
  };
  for (const raw of src.split("\n")) {
    const l = raw.replace(/\s+$/, "");
    let m;
    if (code) {
      if (/^\s*(```|~~~)/.test(l)) {
        out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
        code = null;
      } else code.push(raw);
      continue;
    }
    if (/^\s*(```|~~~)/.test(l)) {
      close();
      code = [];
      continue;
    }
    if (!l.trim()) {
      close();
      continue;
    }
    if (m = l.match(EMBED_LINE)) {
      close();
      out.push(embed(m[1], ctx));
      continue;
    }
    if (m = l.match(/^(#{1,6})\s+(.*)/)) {
      close();
      out.push(`<h4 class="ds-h">${inline(m[2], ctx)}</h4>`);
      continue;
    }
    if (m = l.match(/^>\s?(.*)/)) {
      close();
      out.push(`<blockquote>${inline(m[1], ctx)}</blockquote>`);
      continue;
    }
    if (m = l.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)/)) {
      flushPara();
      if (list !== "ul") {
        closeList();
        out.push('<ul class="ds-task">');
        list = "ul";
      }
      out.push(`<li class="${m[1] === " " ? "" : "done"}"><span class="ds-cb"></span>${inline(m[2], ctx)}</li>`);
      continue;
    }
    if (m = l.match(/^\s*[-*+]\s+(.*)/)) {
      flushPara();
      if (list !== "ul") {
        closeList();
        out.push("<ul>");
        list = "ul";
      }
      out.push(`<li>${inline(m[1], ctx)}</li>`);
      continue;
    }
    if (m = l.match(/^\s*\d+[.)]\s+(.*)/)) {
      flushPara();
      if (list !== "ol") {
        closeList();
        out.push("<ol>");
        list = "ol";
      }
      out.push(`<li>${inline(m[1], ctx)}</li>`);
      continue;
    }
    closeList();
    para.push(l);
  }
  if (code) out.push(`<pre><code>${esc(code.join("\n"))}</code></pre>`);
  close();
  return out.join("");
}
function highlight(html, q) {
  q = q.trim();
  if (!q) return html;
  const re = new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return html.replace(/>([^<]+)</g, (_m, t) => ">" + t.replace(re, (x) => `<mark class="ds-search">${x}</mark>`) + "<");
}

// src/tinyasr.ts
var import_obsidian_asr = require("obsidian");
var TINYASR_DB_NAME = "diary-stream-tinyasr-v1";
var TINYASR_DB_STORE = "assets";
var TINYASR_WASM_MIRRORS = [
  "https://raw.githubusercontent.com/dkaraush/tinyasr/main/web/",
  "https://dkaraush.github.io/tinyasr/web/"
];
var TINYASR_MODEL_MIRRORS = [
  "https://raw.githubusercontent.com/dkaraush/tinyasr/main/models/",
  "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/"
];
var TINYASR_MODEL_SPECS = [
  { key: "zh.tzf", remote: "zh.tzf.gz", approxBytes: 37248441, label: "\u4E2D\u6587\u8BED\u97F3\u6A21\u578B" },
  { key: "silero_vad.onnx", remote: "silero_vad.onnx.gz", approxBytes: 1936861, label: "\u8BED\u97F3\u6D3B\u52A8\u68C0\u6D4B (VAD)" },
  { key: "tinypar.tpar", remote: "tinypar.tpar.gz", approxBytes: 714848, label: "\u81EA\u52A8\u5206\u6BB5\u6A21\u578B" }
];
var TINYASR_WASM_APPROX_BYTES = 885977;
var TINYASR_LANGUAGES = [
  ["zh", "\u7B80\u4F53\u4E2D\u6587"],
  ["zh-Hant", "\u7E41\u9AD4\u4E2D\u6587"]
];
function normalizeTinyAsrLang(lang) {
  return lang === "zh-Hant" ? "zh-Hant" : "zh-Hans";
}
function isCjkOrChinesePunctChar(ch) {
  if (!ch) return false;
  const v = ch.codePointAt(0);
  return v >= 19968 && v <= 40959 || v >= 13312 && v <= 19903 || v >= 12288 && v <= 12351 || v >= 65280 && v <= 65519 || v >= 8192 && v <= 8303;
}
function joinTinyAsrWords(words, previousChar = null) {
  if (!Array.isArray(words) || !words.length) return "";
  let output = "";
  let lastChar = previousChar;
  for (const word of words) {
    const txt = typeof word?.text === "string" ? word.text : "";
    if (!txt) continue;
    if (txt === "\n" || txt === "\n\n") {
      output += txt;
      lastChar = "\n";
      continue;
    }
    const nextFirst = Array.from(txt)[0];
    if (lastChar && lastChar !== "\n" && lastChar !== " " && !word.join && nextFirst && !(isCjkOrChinesePunctChar(lastChar) && isCjkOrChinesePunctChar(nextFirst))) {
      output += " ";
    }
    output += txt;
    const chars = Array.from(txt);
    if (chars.length) lastChar = chars[chars.length - 1];
  }
  return output;
}
var TinyASRTranscriptAssembler = class {
  constructor() {
    __publicField(this, "committedWords", []);
    __publicField(this, "replacedWords", null);
    __publicField(this, "openWords", []);
    __publicField(this, "tailWords", []);
  }
  apply(events) {
    if (!Array.isArray(events)) return;
    for (const ev of events) {
      if (!ev || typeof ev !== "object") continue;
      if (ev.type === "commit") {
        if (Array.isArray(ev.words) && ev.words.length) this.committedWords.push(...ev.words);
        this.openWords = [];
        this.tailWords = [];
      } else if (ev.type === "replace") {
        this.replacedWords = Array.isArray(ev.words) ? ev.words : [];
        this.openWords = [];
        this.tailWords = [];
      } else if (ev.type === "partial") {
        this.openWords = Array.isArray(ev.open) ? ev.open : [];
        this.tailWords = Array.isArray(ev.tail) ? ev.tail : [];
      }
    }
  }
  snapshot() {
    const committed = joinTinyAsrWords(this.committedWords, null);
    const committedLast = committed ? Array.from(committed).pop() : null;
    const open = joinTinyAsrWords(this.openWords, committedLast);
    const openLast = open ? Array.from(open).pop() : committedLast;
    const tail = joinTinyAsrWords(this.tailWords, openLast);
    const formattedFinalText = this.replacedWords !== null ? joinTinyAsrWords(this.replacedWords, null) : null;
    const liveUncommitted = open + tail;
    const fullText = formattedFinalText && formattedFinalText.length ? formattedFinalText : committed + liveUncommitted;
    return {
      committed,
      open,
      tail,
      liveUncommitted,
      formattedFinalText,
      fullText,
      isEmpty: !committed && !open && !tail && !(formattedFinalText && formattedFinalText.length)
    };
  }
};
var InlineDictationTextSync = class {
  constructor() {
    __publicField(this, "baseText", "");
    __publicField(this, "syncedCommitted", "");
    __publicField(this, "liveTail", "");
    __publicField(this, "lastAppliedText", "");
    __publicField(this, "userEdited", false);
    __publicField(this, "needsLeadingBreak", false);
  }
  begin(currentText = "") {
    const text = String(currentText || "");
    this.baseText = text;
    this.syncedCommitted = "";
    this.liveTail = "";
    this.lastAppliedText = text;
    this.userEdited = false;
    this.needsLeadingBreak = !!text.trim() && !text.endsWith("\n");
  }
  apply(snap, currentText = "", isFinal = false) {
    const current = String(currentText || "");
    if (this.lastAppliedText && current !== this.lastAppliedText) {
      this.userEdited = true;
    }
    const formatted = typeof snap?.formattedFinalText === "string" ? snap.formattedFinalText.trim() : "";
    if (isFinal && !this.userEdited && formatted) {
      const merged = InlineDictationTextSync.merge(this.baseText, formatted);
      this.syncedCommitted = snap.committed || "";
      this.liveTail = "";
      this.lastAppliedText = merged;
      this.needsLeadingBreak = false;
      return { text: merged, changed: merged !== current };
    }
    let working = current;
    if (this.liveTail && working.endsWith(this.liveTail)) {
      working = working.slice(0, working.length - this.liveTail.length);
    } else if (this.liveTail) {
      this.userEdited = true;
    }
    const committed = snap?.committed || "";
    const newCommitted = committed.startsWith(this.syncedCommitted)
      ? committed.slice(this.syncedCommitted.length)
      : "";
    const nextLiveTail = isFinal ? "" : (snap?.liveUncommitted || "");
    const incoming = newCommitted + nextLiveTail;
    if (incoming) {
      if (this.needsLeadingBreak && working.trim()) {
        if (!working.endsWith("\n")) working += "\n\n";
        this.needsLeadingBreak = false;
      }
      const cleanedIncoming = !working || working.endsWith("\n") || working.endsWith(" ")
        ? incoming.replace(/^ +/, "")
        : incoming;
      const cleanedTail = newCommitted ? nextLiveTail : cleanedIncoming;
      working += cleanedIncoming;
      this.liveTail = cleanedTail;
    } else {
      this.liveTail = "";
    }
    if (newCommitted) this.syncedCommitted = committed;
    this.lastAppliedText = working;
    return { text: working, changed: working !== current };
  }
  static merge(base, live) {
    if (!String(base || "").trim()) return live;
    if (base.endsWith("\n")) return base + live;
    return base + "\n\n" + live;
  }
};
function computePcmRmsDb(samples) {
  if (!samples || !samples.length) return -60;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  const rms = Math.sqrt(sum / samples.length);
  return rms > 1e-6 ? Math.max(-60, Math.min(0, 20 * Math.log10(rms))) : -60;
}
function resampleTo16kChunk(input, state, inputSampleRate) {
  const ratio = inputSampleRate / 16000;
  const n = input.length;
  if (!n) return new Float32Array(0);
  if (Math.abs(ratio - 1) < 1e-4) return Float32Array.from(input);
  const x = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    const a = j > 0 ? input[j - 1] : state.p;
    const b = input[j];
    const d = j + 1 < n ? input[j + 1] : input[j];
    x[j] = ratio >= 2 ? (a + b + d) / 3 : b;
  }
  let t = state.t;
  const out = [];
  while (t < n - 1) {
    const k = Math.floor(t);
    const f = t - k;
    const a = k < 0 ? state.q : x[k];
    out.push(a + (x[k + 1] - a) * f);
    t += ratio;
  }
  state.t = t - n;
  state.p = input[n - 1];
  state.q = x[n - 1];
  return Float32Array.from(out);
}
async function gunzipArrayBuffer(buf) {
  const bytes = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
  if (bytes.length < 2 || bytes[0] !== 31 || bytes[1] !== 139) return buf;
  if (typeof DecompressionStream !== "function") {
    throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 gzip \u89E3\u538B");
  }
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}
function formatBytesMB(bytes) {
  return `${(Math.max(0, Number(bytes) || 0) / (1024 * 1024)).toFixed(1)} MB`;
}
var TINYASR_WORKER_SRC = `
let MEM = null;
let x = null;
let M = 0;
let S = 0;
let activeSessionId = 0;
const decoder = new TextDecoder();
const encoder = new TextEncoder();
function mem() { return new Uint8Array(MEM.buffer); }
function str(p) {
  if (!p) return "";
  const m = mem();
  let e = p;
  while (m[e]) e++;
  return decoder.decode(m.slice(p, e));
}
function put(bytes) {
  const p = x.tinyasr_alloc(bytes.length);
  mem().set(bytes, p);
  return [p, bytes.length];
}
function cstr(s) { return put(encoder.encode(s + "\\0")); }
function freePair(pair) { x.tinyasr_dealloc(pair[0], pair[1]); }
function withPcm(a, fn) {
  const p = x.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try { return fn(p); } finally { x.tinyasr_dealloc(p, a.length * 4); }
}
function parseEvents(ptr) {
  const raw = str(ptr);
  if (!raw) return [];
  try { return JSON.parse(raw); } catch { return []; }
}
function closeSession() {
  if (S && x) {
    try { x.tinyasr_session_free(S); } catch {}
  }
  S = 0;
  activeSessionId = 0;
}
onmessage = async (ev) => {
  const m = ev.data || {};
  try {
    if (m.type === "init") {
      closeSession();
      if (M && x) { try { x.tinyasr_free(M); } catch {} M = 0; }
      const mod = new WebAssembly.Module(m.wasm);
      x = new WebAssembly.Instance(mod, { env: { now: () => performance.now() / 1000 } }).exports;
      MEM = x.memory;
      const a = put(new Uint8Array(m.model));
      const v = put(new Uint8Array(m.vad));
      const err = x.tinyasr_alloc(512);
      mem()[err] = 0;
      const handle = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 512);
      freePair(a);
      freePair(v);
      const errMsg = str(err);
      x.tinyasr_dealloc(err, 512);
      if (!handle) throw new Error(errMsg || "tinyasr_load failed");
      if (m.para) {
        const pb = put(new Uint8Array(m.para));
        const pe = x.tinyasr_alloc(512);
        mem()[pe] = 0;
        x.tinyasr_set_para(handle, pb[0], pb[1], pe, 512);
        freePair(pb);
        x.tinyasr_dealloc(pe, 512);
      }
      M = handle;
      postMessage({ type: "ready" });
    } else if (m.type === "start") {
      closeSession();
      if (!M || !x) throw new Error("TinyASR model not loaded");
      const l = cstr(m.lang || "zh-Hans");
      const err = x.tinyasr_alloc(512);
      mem()[err] = 0;
      const sess = x.tinyasr_session_new(M, l[0], x.tinyasr_clock(), m.beam ?? 0, m.lowCpu ?? 1, err, 512);
      const errMsg = str(err);
      freePair(l);
      x.tinyasr_dealloc(err, 512);
      if (!sess) throw new Error(errMsg || "tinyasr_session_new failed");
      S = sess;
      activeSessionId = m.sessionId || 0;
      postMessage({ type: "started", sessionId: activeSessionId });
    } else if (m.type === "audio") {
      if (!S || m.sessionId !== activeSessionId) return;
      const evs = parseEvents(withPcm(m.x, (p) => x.tinyasr_session_push(S, p, m.x.length)));
      if (evs.length) postMessage({ type: "events", sessionId: activeSessionId, ev: evs });
    } else if (m.type === "finish") {
      const sid = m.sessionId || 0;
      if (!S || sid !== activeSessionId) {
        postMessage({ type: "finished", sessionId: sid, ev: [] });
        return;
      }
      const evs = parseEvents(x.tinyasr_session_finish(S));
      closeSession();
      postMessage({ type: "finished", sessionId: sid, ev: evs });
    } else if (m.type === "cancel") {
      const sid = m.sessionId || 0;
      if (!sid || sid === activeSessionId) closeSession();
      postMessage({ type: "cancelled", sessionId: sid });
    } else if (m.type === "dispose") {
      closeSession();
      if (M && x) { try { x.tinyasr_free(M); } catch {} M = 0; }
      x = null;
      MEM = null;
    }
  } catch (err) {
    postMessage({ type: "error", sessionId: m.sessionId || activeSessionId || 0, message: String(err && err.message || err) });
  }
};
`;
var TINYASR_WORKLET_SRC = `
class DsTinyAsrPcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.r = sampleRate / 16000;
    this.t = 0;
    this.p = 0;
    this.q = 0;
    this.o = [];
  }
  process(inputs) {
    const c = inputs[0] && inputs[0][0];
    if (!c || !c.length) return true;
    const r = this.r, n = c.length;
    if (Math.abs(r - 1) < 1e-4) {
      for (let j = 0; j < n; j++) this.o.push(c[j]);
    } else {
      const x = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        const a = j > 0 ? c[j - 1] : this.p;
        const b = c[j];
        const d = j + 1 < n ? c[j + 1] : c[j];
        x[j] = r >= 2 ? (a + b + d) / 3 : b;
      }
      let t = this.t;
      while (t < n - 1) {
        const k = Math.floor(t), f = t - k, a = k < 0 ? this.q : x[k];
        this.o.push(a + (x[k + 1] - a) * f);
        t += r;
      }
      this.t = t - n;
      this.p = c[n - 1];
      this.q = x[n - 1];
    }
    if (this.o.length >= 640) {
      const out = Float32Array.from(this.o);
      this.o = [];
      this.port.postMessage(out, [out.buffer]);
    }
    return true;
  }
}
registerProcessor("ds-tinyasr-pcm", DsTinyAsrPcmProcessor);
`;
var TinyASRStore = class {
  constructor(idb = null) {
    this.idb = idb;
  }
  getFactory() {
    if (this.idb) return this.idb;
    if (typeof indexedDB !== "undefined") return indexedDB;
    return null;
  }
  open() {
    const factory = this.getFactory();
    if (!factory) return Promise.reject(new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u672C\u5730\u7F13\u5B58 (IndexedDB)"));
    return new Promise((resolve, reject) => {
      const req = factory.open(TINYASR_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(TINYASR_DB_STORE)) db.createObjectStore(TINYASR_DB_STORE, { keyPath: "key" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("\u65E0\u6CD5\u6253\u5F00\u79BB\u7EBF\u6A21\u578B\u7F13\u5B58"));
    });
  }
  async get(key) {
    const db = await this.open();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(TINYASR_DB_STORE, "readonly");
        const req = tx.objectStore(TINYASR_DB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  }
  async put(record) {
    const db = await this.open();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(TINYASR_DB_STORE, "readwrite");
        tx.objectStore(TINYASR_DB_STORE).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }
  async clearAll() {
    const db = await this.open();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(TINYASR_DB_STORE, "readwrite");
        tx.objectStore(TINYASR_DB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }
  async inspect() {
    const required = ["wasm", ...TINYASR_MODEL_SPECS.map((s) => s.key)];
    let totalBytes = 0;
    let wasmName = "";
    const missing = [];
    try {
      for (const key of required) {
        const rec = await this.get(key);
        const bytes = rec?.data?.byteLength || rec?.bytes || 0;
        if (!rec || !rec.data || bytes < 10000) {
          missing.push(key);
        } else {
          totalBytes += bytes;
          if (key === "wasm") wasmName = rec.name || "tinyasr.wasm";
        }
      }
    } catch {
      return { ready: false, totalBytes: 0, wasmName: "", missing: required };
    }
    return { ready: missing.length === 0, totalBytes, wasmName, missing };
  }
  async loadAssets() {
    const [wasm, model, vad, para] = await Promise.all([
      this.get("wasm"),
      this.get("zh.tzf"),
      this.get("silero_vad.onnx"),
      this.get("tinypar.tpar")
    ]);
    if (!wasm?.data || !model?.data || !vad?.data || !para?.data) {
      throw new Error("\u79BB\u7EBF\u8BED\u97F3\u6A21\u578B\u5C1A\u672A\u4E0B\u8F7D\u6216\u4E0D\u5B8C\u6574");
    }
    return {
      wasm: wasm.data.slice(0),
      wasmName: wasm.name || "tinyasr.wasm",
      model: model.data.slice(0),
      vad: vad.data.slice(0),
      para: para.data.slice(0)
    };
  }
};
var TinyASRManager = class {
  constructor(deps = {}) {
    __publicField(this, "store");
    __publicField(this, "state", { status: "checking", totalBytes: 0, wasmName: "", progress: 0, stage: "", error: "", loaded: false });
    __publicField(this, "listeners", /* @__PURE__ */ new Set());
    __publicField(this, "worker", null);
    __publicField(this, "workerReady", false);
    __publicField(this, "workerLoading", null);
    __publicField(this, "downloadPromise", null);
    __publicField(this, "downloadAbort", null);
    __publicField(this, "sessionSeq", 0);
    __publicField(this, "activeSession", null);
    __publicField(this, "deps", {});
    this.deps = deps;
    this.store = deps.store || new TinyASRStore(deps.indexedDB);
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  emitState(patch) {
    this.state = { ...this.state, ...patch };
    for (const fn of this.listeners) {
      try { fn(this.state); } catch {}
    }
    return this.state;
  }
  async refreshState() {
    if (this.state.status === "downloading") return this.state;
    const info = await this.store.inspect();
    return this.emitState({
      status: info.ready ? "ready" : "not_downloaded",
      totalBytes: info.totalBytes,
      wasmName: info.wasmName,
      progress: info.ready ? 1 : 0,
      stage: "",
      error: "",
      loaded: this.workerReady
    });
  }
  async fetchBufferWithMirrors(mirrors, filename, expectedBytes, onChunkProgress, signal) {
    let lastErr = null;
    const fetchFn = this.deps.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
    const reqUrlFn = this.deps.requestUrl || import_obsidian_asr?.requestUrl || null;
    for (const base of mirrors) {
      if (signal?.aborted) throw new DOMException("\u5DF2\u53D6\u6D88\u4E0B\u8F7D", "AbortError");
      const url = base + filename;
      if (fetchFn) {
        try {
          const res = await fetchFn(url, { signal });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          if (res.body && typeof res.body.getReader === "function") {
            const total = Number(res.headers?.get?.("content-length")) || expectedBytes || 1;
            const reader = res.body.getReader();
            const chunks = [];
            let got = 0;
            onChunkProgress?.(0, total);
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              if (signal?.aborted) {
                try { await reader.cancel(); } catch {}
                throw new DOMException("\u5DF2\u53D6\u6D88\u4E0B\u8F7D", "AbortError");
              }
              chunks.push(value);
              got += value.byteLength;
              onChunkProgress?.(got, total);
            }
            const out = new Uint8Array(got);
            let off = 0;
            for (const c of chunks) {
              out.set(c, off);
              off += c.byteLength;
            }
            return out.buffer;
          }
          const buf = await res.arrayBuffer();
          onChunkProgress?.(buf.byteLength, buf.byteLength || expectedBytes || 1);
          return buf;
        } catch (err) {
          if (err?.name === "AbortError" || signal?.aborted) throw err;
          lastErr = err;
        }
      }
      if (reqUrlFn) {
        try {
          if (signal?.aborted) throw new DOMException("\u5DF2\u53D6\u6D88\u4E0B\u8F7D", "AbortError");
          const res = await reqUrlFn({ url, method: "GET" });
          if (signal?.aborted) throw new DOMException("\u5DF2\u53D6\u6D88\u4E0B\u8F7D", "AbortError");
          if (res.status < 200 || res.status >= 300 || !res.arrayBuffer) throw new Error(`HTTP ${res.status}`);
          onChunkProgress?.(res.arrayBuffer.byteLength, res.arrayBuffer.byteLength || expectedBytes || 1);
          return res.arrayBuffer;
        } catch (err) {
          if (err?.name === "AbortError" || signal?.aborted) throw err;
          lastErr = err;
        }
      }
    }
    throw lastErr || new Error(`\u4E0B\u8F7D ${filename} \u5931\u8D25`);
  }
  async downloadModels() {
    if (this.downloadPromise) return this.downloadPromise;
    const abort = new AbortController();
    this.downloadAbort = abort;
    const totalExpected = TINYASR_WASM_APPROX_BYTES + TINYASR_MODEL_SPECS.reduce((s, item) => s + item.approxBytes, 0);
    let completed = 0;
    const gunzipFn = this.deps.gunzip || gunzipArrayBuffer;
    this.emitState({ status: "downloading", progress: 0, stage: "\u51C6\u5907\u4E0B\u8F7D\u79BB\u7EBF\u8BED\u97F3\u5F15\u64CE\u2026", error: "" });
    this.downloadPromise = (async () => {
      try {
        let wasmBuf = null;
        let wasmName = "tinyasr-relaxed.wasm";
        this.emitState({ stage: "\u6B63\u5728\u4E0B\u8F7D\u8BED\u97F3\u5F15\u64CE (1/4)\u2026", progress: 0 });
        try {
          const relaxed = await this.fetchBufferWithMirrors(
            TINYASR_WASM_MIRRORS,
            "tinyasr-relaxed.wasm",
            TINYASR_WASM_APPROX_BYTES,
            (got) => this.emitState({ progress: Math.min(0.98, Math.min(got, TINYASR_WASM_APPROX_BYTES) / totalExpected) }),
            abort.signal
          );
          if (typeof WebAssembly?.validate === "function" && WebAssembly.validate(relaxed)) {
            wasmBuf = relaxed;
          }
        } catch (err) {
          if (err?.name === "AbortError" || abort.signal.aborted) throw err;
        }
        if (!wasmBuf) {
          wasmName = "tinyasr.wasm";
          wasmBuf = await this.fetchBufferWithMirrors(
            TINYASR_WASM_MIRRORS,
            "tinyasr.wasm",
            TINYASR_WASM_APPROX_BYTES,
            (got) => this.emitState({ progress: Math.min(0.98, Math.min(got, TINYASR_WASM_APPROX_BYTES) / totalExpected) }),
            abort.signal
          );
        }
        await this.store.put({ key: "wasm", name: wasmName, data: wasmBuf, bytes: wasmBuf.byteLength, updatedAt: Date.now() });
        completed += TINYASR_WASM_APPROX_BYTES;
        for (let i = 0; i < TINYASR_MODEL_SPECS.length; i++) {
          const spec = TINYASR_MODEL_SPECS[i];
          const stepNum = i + 2;
          const prefix = `\u6B63\u5728\u4E0B\u8F7D${spec.label} (${stepNum}/4)\u2026`;
          const baseBytes = completed;
          this.emitState({ stage: prefix, progress: Math.min(0.98, baseBytes / totalExpected) });
          const rawBuf = await this.fetchBufferWithMirrors(
            TINYASR_MODEL_MIRRORS,
            spec.remote,
            spec.approxBytes,
            (got, total) => {
              const clamped = Math.min(spec.approxBytes, got);
              const mbText = `${formatBytesMB(got)} / ${formatBytesMB(total || spec.approxBytes)}`;
              this.emitState({
                stage: `${prefix} ${mbText}`,
                progress: Math.min(0.98, (baseBytes + clamped) / totalExpected)
              });
            },
            abort.signal
          );
          if (abort.signal.aborted) throw new DOMException("\u5DF2\u53D6\u6D88\u4E0B\u8F7D", "AbortError");
          this.emitState({ stage: `\u6B63\u5728\u89E3\u538B${spec.label}\u2026`, progress: Math.min(0.99, (baseBytes + spec.approxBytes) / totalExpected) });
          const unpacked = await gunzipFn(rawBuf);
          await this.store.put({ key: spec.key, name: spec.key, data: unpacked, bytes: unpacked.byteLength, updatedAt: Date.now() });
          completed += spec.approxBytes;
        }
        this.unloadEngine();
        const info = await this.store.inspect();
        if (!info.ready) throw new Error("\u6A21\u578B\u6821\u9A8C\u672A\u901A\u8FC7\uFF0C\u8BF7\u91CD\u8BD5");
        return this.emitState({
          status: "ready",
          totalBytes: info.totalBytes,
          wasmName: info.wasmName,
          progress: 1,
          stage: "",
          error: "",
          loaded: false
        });
      } catch (err) {
        if (err?.name === "AbortError" || abort.signal.aborted) {
          const info = await this.store.inspect();
          return this.emitState({
            status: info.ready ? "ready" : "not_downloaded",
            totalBytes: info.totalBytes,
            wasmName: info.wasmName,
            progress: info.ready ? 1 : 0,
            stage: "",
            error: ""
          });
        }
        return this.emitState({
          status: "error",
          stage: "",
          error: err?.message || String(err)
        });
      } finally {
        this.downloadAbort = null;
        this.downloadPromise = null;
      }
    })();
    return this.downloadPromise;
  }
  cancelDownload() {
    this.downloadAbort?.abort();
  }
  async deleteModels() {
    this.cancelDownload();
    this.unloadEngine();
    await this.store.clearAll();
    return this.emitState({ status: "not_downloaded", totalBytes: 0, wasmName: "", progress: 0, stage: "", error: "", loaded: false });
  }
  unloadEngine() {
    if (this.activeSession) {
      try { this.activeSession.rejectFinish?.(new Error("\u8BED\u97F3\u5F15\u64CE\u5DF2\u5378\u8F7D")); } catch {}
      this.activeSession = null;
    }
    this.workerLoading = null;
    this.workerReady = false;
    if (this.worker) {
      try { this.worker.postMessage({ type: "dispose" }); } catch {}
      try { this.worker.terminate(); } catch {}
      this.worker = null;
    }
    this.emitState({ loaded: false });
  }
  dispose() {
    this.cancelDownload();
    this.unloadEngine();
    this.listeners.clear();
  }
  async ensureWorkerLoaded() {
    if (this.worker && this.workerReady) return this.worker;
    if (this.workerLoading) return this.workerLoading;
    this.workerLoading = (async () => {
      const assets = await this.store.loadAssets();
      if (typeof Worker !== "function") {
        throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 Web Worker\uFF0C\u65E0\u6CD5\u8FD0\u884C TinyASR");
      }
      const blobUrl = URL.createObjectURL(new Blob([TINYASR_WORKER_SRC], { type: "text/javascript" }));
      const worker = new Worker(blobUrl);
      const releaseUrl = () => { try { URL.revokeObjectURL(blobUrl); } catch {} };
      return await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          releaseUrl();
          try { worker.terminate(); } catch {}
          reject(new Error("\u79BB\u7EBF\u8BED\u97F3\u6A21\u578B\u52A0\u8F7D\u8D85\u65F6"));
        }, 30000);
        worker.onmessage = (ev) => {
          const msg = ev.data || {};
          if (!this.workerReady) {
            if (msg.type === "ready") {
              clearTimeout(timeout);
              releaseUrl();
              this.worker = worker;
              this.workerReady = true;
              this.emitState({ loaded: true });
              resolve(worker);
              return;
            }
            if (msg.type === "error") {
              clearTimeout(timeout);
              releaseUrl();
              try { worker.terminate(); } catch {}
              reject(new Error(msg.message || "\u6A21\u578B\u52A0\u8F7D\u5931\u8D25"));
              return;
            }
          }
          this.handleWorkerMessage(msg);
        };
        worker.onerror = (err) => {
          clearTimeout(timeout);
          releaseUrl();
          if (!this.workerReady) {
            try { worker.terminate(); } catch {}
            reject(new Error(err?.message || "\u79BB\u7EBF\u8BED\u97F3\u5F15\u64CE\u542F\u52A8\u5931\u8D25"));
          } else {
            this.activeSession?.onError?.(err?.message || "\u79BB\u7EBF\u8BED\u97F3\u5F15\u64CE\u5F02\u5E38");
            this.unloadEngine();
          }
        };
        worker.postMessage(
          { type: "init", wasm: assets.wasm, model: assets.model, vad: assets.vad, para: assets.para },
          [assets.wasm, assets.model, assets.vad, assets.para]
        );
      });
    })();
    try {
      return await this.workerLoading;
    } finally {
      this.workerLoading = null;
    }
  }
  handleWorkerMessage(msg) {
    const sess = this.activeSession;
    if (!sess) return;
    if (msg.sessionId && msg.sessionId !== sess.id) return;
    if (msg.type === "started") {
      sess.resolveStart?.();
    } else if (msg.type === "events") {
      sess.assembler.apply(msg.ev);
      sess.onSnapshot?.(sess.assembler.snapshot(), false);
    } else if (msg.type === "finished") {
      sess.assembler.apply(msg.ev);
      const snap = sess.assembler.snapshot();
      const resolveFinish = sess.resolveFinish;
      this.activeSession = null;
      sess.onSnapshot?.(snap, true);
      resolveFinish?.(snap);
    } else if (msg.type === "error") {
      const err = new Error(msg.message || "\u8BED\u97F3\u8BC6\u522B\u5931\u8D25");
      if (sess.rejectStart) sess.rejectStart(err);
      else if (sess.rejectFinish) sess.rejectFinish(err);
      else sess.onError?.(err.message);
    }
  }
  async startSession({ lang = "zh", onSnapshot, onError } = {}) {
    if (this.activeSession) this.cancelSession();
    const worker = await this.ensureWorkerLoaded();
    const id = ++this.sessionSeq;
    const assembler = new TinyASRTranscriptAssembler();
    return await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (this.activeSession?.id === id) this.activeSession = null;
        reject(new Error("\u542F\u52A8\u8BED\u97F3\u8BC6\u522B\u4F1A\u8BDD\u8D85\u65F6"));
      }, 10000);
      const sess = {
        id,
        assembler,
        onSnapshot,
        onError,
        resolveStart: () => {
          clearTimeout(timeout);
          sess.resolveStart = null;
          sess.rejectStart = null;
          resolve(id);
        },
        rejectStart: (err) => {
          clearTimeout(timeout);
          if (this.activeSession?.id === id) this.activeSession = null;
          reject(err);
        },
        resolveFinish: null,
        rejectFinish: null
      };
      this.activeSession = sess;
      worker.postMessage({ type: "start", sessionId: id, lang: normalizeTinyAsrLang(lang), beam: 0, lowCpu: 1 });
    });
  }
  pushAudio(sessionId, pcm16k) {
    if (!this.worker || !this.activeSession || this.activeSession.id !== sessionId || !pcm16k?.length) return;
    const copy = pcm16k instanceof Float32Array ? pcm16k : Float32Array.from(pcm16k);
    this.worker.postMessage({ type: "audio", sessionId, x: copy }, [copy.buffer]);
  }
  async finishSession(sessionId) {
    const sess = this.activeSession;
    if (!this.worker || !sess || sess.id !== sessionId) return null;
    return await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (this.activeSession?.id === sessionId) this.activeSession = null;
        resolve(sess.assembler.snapshot());
      }, 15000);
      sess.resolveFinish = (snap) => {
        clearTimeout(timeout);
        resolve(snap);
      };
      sess.rejectFinish = (err) => {
        clearTimeout(timeout);
        reject(err);
      };
      this.worker.postMessage({ type: "finish", sessionId });
    });
  }
  cancelSession(sessionId = null) {
    const sess = this.activeSession;
    if (!sess) return;
    if (sessionId && sess.id !== sessionId) return;
    const sid = sess.id;
    this.activeSession = null;
    try { sess.rejectStart?.(new Error("\u5DF2\u53D6\u6D88\u542C\u5199")); } catch {}
    try { sess.resolveFinish?.(sess.assembler.snapshot()); } catch {}
    if (this.worker) {
      try { this.worker.postMessage({ type: "cancel", sessionId: sid }); } catch {}
    }
  }
};
var TinyASRMicCapture = class {
  constructor() {
    __publicField(this, "stream", null);
    __publicField(this, "ctx", null);
    __publicField(this, "source", null);
    __publicField(this, "node", null);
    __publicField(this, "workletUrl", null);
    __publicField(this, "paused", false);
    __publicField(this, "rawMode", true);
    __publicField(this, "heardSamples", 0);
    __publicField(this, "peak", 0);
    __publicField(this, "switchedToProcessed", false);
    __publicField(this, "closed", false);
    __publicField(this, "onChunk", null);
    __publicField(this, "onLevel", null);
    __publicField(this, "onWarn", null);
  }
  async start({ onChunk, onLevel, onWarn }) {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("\u8FD9\u53F0\u8BBE\u5907\u4E0D\u652F\u6301\u9EA6\u514B\u98CE\u91C7\u96C6");
    }
    this.closed = false;
    this.paused = false;
    this.onChunk = onChunk;
    this.onLevel = onLevel;
    this.onWarn = onWarn;
    this.heardSamples = 0;
    this.peak = 0;
    this.switchedToProcessed = false;
    await this.openStream(true);
  }
  async openStream(raw) {
    this.rawMode = raw;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: raw ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : true
      });
    } catch {
      if (raw) {
        this.rawMode = false;
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } else {
        throw new Error("\u65E0\u6CD5\u4F7F\u7528\u9EA6\u514B\u98CE\uFF1A\u8BF7\u5728\u7CFB\u7EDF\u8BBE\u7F6E\u91CC\u5141\u8BB8 Obsidian \u4F7F\u7528\u9EA6\u514B\u98CE");
      }
    }
    if (this.closed) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 Web Audio");
    }
    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(stream);
    const emitPcm = (pcm) => {
      if (this.closed || this.paused || !pcm.length) return;
      let chunkPeak = 0;
      for (let i = 0; i < pcm.length; i++) {
        const v = Math.abs(pcm[i]);
        if (v > chunkPeak) chunkPeak = v;
      }
      if (chunkPeak > this.peak) this.peak = chunkPeak;
      this.heardSamples += pcm.length;
      const db = computePcmRmsDb(pcm);
      const level = Math.max(0.08, Math.min(1, (db + 52) / 52));
      this.onLevel?.(level);
      if (this.heardSamples >= 32000 && this.peak < 1e-3 && !this.switchedToProcessed) {
        if (this.rawMode) {
          this.switchedToProcessed = true;
          this.heardSamples = 0;
          this.peak = 0;
          void this.reopenProcessed();
          return;
        }
        this.switchedToProcessed = true;
        this.onWarn?.("\u672A\u68C0\u6D4B\u5230\u9EA6\u514B\u98CE\u58F0\u97F3\uFF0C\u8BF7\u68C0\u67E5\u8F93\u5165\u8BBE\u5907\u6216\u6743\u9650");
      }
      this.onChunk?.(pcm);
    };
    let node = null;
    let workletUrl = null;
    if (ctx.audioWorklet && typeof AudioWorkletNode === "function") {
      try {
        workletUrl = URL.createObjectURL(new Blob([TINYASR_WORKLET_SRC], { type: "text/javascript" }));
        await ctx.audioWorklet.addModule(workletUrl);
        node = new AudioWorkletNode(ctx, "ds-tinyasr-pcm");
        node.port.onmessage = (ev) => emitPcm(ev.data);
        source.connect(node);
      } catch {
        if (workletUrl) { try { URL.revokeObjectURL(workletUrl); } catch {} workletUrl = null; }
        node = null;
      }
    }
    if (!node) {
      const sp = ctx.createScriptProcessor(4096, 1, 1);
      const rState = { t: 0, p: 0, q: 0 };
      let buf = [];
      sp.onaudioprocess = (ev) => {
        if (this.closed || this.paused) return;
        const ch = ev.inputBuffer.getChannelData(0);
        const resampled = resampleTo16kChunk(ch, rState, ctx.sampleRate);
        for (let i = 0; i < resampled.length; i++) buf.push(resampled[i]);
        while (buf.length >= 640) {
          emitPcm(Float32Array.from(buf.slice(0, 640)));
          buf = buf.slice(640);
        }
      };
      source.connect(sp);
      sp.connect(ctx.destination);
      node = sp;
    }
    if (ctx.state === "suspended") {
      try { await ctx.resume(); } catch {}
    }
    this.stream = stream;
    this.ctx = ctx;
    this.source = source;
    this.node = node;
    this.workletUrl = workletUrl;
  }
  async reopenProcessed() {
    this.releaseHardware();
    if (this.closed) return;
    try {
      await this.openStream(false);
    } catch (err) {
      this.onWarn?.(err?.message || "\u9EA6\u514B\u98CE\u91CD\u8FDE\u5931\u8D25");
    }
  }
  setPaused(flag) {
    this.paused = !!flag;
    if (this.paused) this.onLevel?.(0.08);
  }
  releaseHardware() {
    try { this.source?.disconnect(); } catch {}
    try { this.node?.disconnect(); } catch {}
    if (this.node?.port) this.node.port.onmessage = null;
    if (this.node) this.node.onaudioprocess = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    try { void this.ctx?.close(); } catch {}
    if (this.workletUrl) { try { URL.revokeObjectURL(this.workletUrl); } catch {} }
    this.stream = null;
    this.ctx = null;
    this.source = null;
    this.node = null;
    this.workletUrl = null;
  }
  stop() {
    this.closed = true;
    this.paused = false;
    this.releaseHardware();
  }
};

// src/weather.ts
var WEATHER_LABELS = {
  0: "\u6674", 1: "\u6674\u95F4\u591A\u4E91", 2: "\u591A\u4E91", 3: "\u9634", 45: "\u96FE", 48: "\u96FE\u51C7",
  51: "\u6BDB\u6BDB\u96E8", 53: "\u6BDB\u6BDB\u96E8", 55: "\u6BDB\u6BDB\u96E8", 56: "\u51BB\u96E8", 57: "\u51BB\u96E8",
  61: "\u5C0F\u96E8", 63: "\u4E2D\u96E8", 65: "\u5927\u96E8", 66: "\u51BB\u96E8", 67: "\u51BB\u96E8",
  71: "\u5C0F\u96EA", 73: "\u4E2D\u96EA", 75: "\u5927\u96EA", 77: "\u96EA\u7C92", 80: "\u9635\u96E8", 81: "\u9635\u96E8",
  82: "\u5F3A\u9635\u96E8", 85: "\u9635\u96EA", 86: "\u5F3A\u9635\u96EA", 95: "\u96F7\u96E8", 96: "\u96F7\u96E8\u51B0\u96F9", 99: "\u96F7\u96E8\u51B0\u96F9"
};
var WEATHER_CONDITIONS = [...new Set(Object.values(WEATHER_LABELS))];
var WEATHER_LOCATION_MODES = [
  ["city", "\u4EC5\u57CE\u5E02"],
  ["district", "\u4EC5\u533A\u57DF"],
  ["city_district", "\u57CE\u5E02 + \u533A\u57DF"]
];
function normalizeLocationMode(mode) {
  return mode === "district" || mode === "city_district" ? mode : "city";
}
function coarsePosition(lat, lon) {
  const la = Number(lat), lo = Number(lon);
  if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180) return null;
  return { latitude: la.toFixed(2), longitude: lo.toFixed(2) };
}
var CN_CITY_RE = /(?:\u5E02|\u81EA\u6CBB\u5DDE|\u5730\u533A|\u76DF|\u7279\u522B\u884C\u653F\u533A)$/;
var CN_DISTRICT_RE = /(?:\u533A|\u53BF|\u65D7)$/;
var CN_NON_DISTRICT_RE = /(?:\u81EA\u6CBB\u533A|\u7279\u522B\u884C\u653F\u533A|\u5730\u533A)$/;
function extractPlaceParts(address, displayName = "") {
  const a = address || {};
  const tokens = String(displayName || "").split(",").map((t) => t.trim()).filter(Boolean);
  const isCity = (s) => CN_CITY_RE.test(s);
  const isDist = (s) => CN_DISTRICT_RE.test(s) && !CN_NON_DISTRICT_RE.test(s);
  const cityCands = [], distCands = [];
  for (const t of tokens) {
    if (isDist(t)) distCands.push(t);
    else if (isCity(t)) cityCands.push(t);
  }
  for (const raw of [a.city_district, a.district, a.borough, a.suburb, a.county, a.town, a.city, a.municipality, a.region, a.state_district, a.state]) {
    const val = String(raw || "").trim();
    if (!val) continue;
    if (isDist(val) && !distCands.includes(val)) distCands.push(val);
    else if (isCity(val) && !cityCands.includes(val)) cityCands.push(val);
  }
  let city = "", district = "";
  if (cityCands.length || distCands.length) {
    if (a.state && isCity(String(a.state).trim())) city = String(a.state).trim();
    else if (cityCands.length) city = cityCands[cityCands.length - 1];
    if (distCands.length) district = distCands.find((d) => d !== city) || "";
    if (!district && cityCands.length > 1) district = cityCands.find((c) => c !== city) || "";
  } else {
    city = String(a.city || a.municipality || a.town || a.county || a.state || "").trim();
    const rawDist = String(a.city_district || a.district || a.borough || a.suburb || a.county || "").trim();
    district = rawDist && rawDist !== city ? rawDist : "";
  }
  if (district === city) district = "";
  return { city: city.slice(0, 40), district: district.slice(0, 40) };
}
function formatPlaceName(parts, mode = "city") {
  const m = normalizeLocationMode(mode);
  const city = String(parts?.city || "").trim();
  const district = String(parts?.district || "").trim();
  if (m === "district") return (district || city).slice(0, 60);
  if (m === "city_district") return city && district && city !== district ? `${city} ${district}`.slice(0, 60) : (city || district).slice(0, 60);
  return (city || district).slice(0, 60);
}
function parseHourlyWeatherMatch(hourly, targetMs) {
  const times = hourly?.time, temps = hourly?.temperature_2m, codes = hourly?.weather_code;
  if (!Array.isArray(times) || !Array.isArray(temps) || !Array.isArray(codes) || !times.length) return null;
  let bestIdx = -1, bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const t = times[i], temp = temps[i], code = codes[i];
    if (typeof t !== "number" || typeof temp !== "number" || !Number.isFinite(temp) || typeof code !== "number" || !(code in WEATHER_LABELS)) continue;
    const diff = Math.abs(t * 1000 - targetMs);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) return null;
  return {
    temperature: Math.round(temps[bestIdx]),
    condition: WEATHER_LABELS[codes[bestIdx]],
    observedAt: new Date(times[bestIdx] * 1000).toISOString()
  };
}
var WeatherService = class {
  constructor(deps = {}) {
    __publicField(this, "deps", {});
    __publicField(this, "placeCache", /* @__PURE__ */ new Map());
    __publicField(this, "weatherCache", /* @__PURE__ */ new Map());
    __publicField(this, "searchCache", /* @__PURE__ */ new Map());
    __publicField(this, "nextNominatim", 0);
    this.deps = deps;
  }
  async fetchJson(url, headers = {}) {
    const customFetch = this.deps.fetch;
    const reqUrlFn = this.deps.requestUrl || import_obsidian_asr?.requestUrl || null;
    if (customFetch) {
      const res = await customFetch(url, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
    if (reqUrlFn) {
      try {
        const res = await reqUrlFn({ url, method: "GET", headers });
        if (res.status >= 200 && res.status < 300) {
          return res.json !== void 0 ? res.json : JSON.parse(res.text || "{}");
        }
      } catch {}
    }
    if (typeof fetch === "function") {
      const res = await fetch(url, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    }
    throw new Error("\u7F51\u7EDC\u8BF7\u6C42\u4E0D\u53EF\u7528");
  }
  async reversePlace(pos) {
    const key = `${pos.latitude},${pos.longitude}`;
    const cached = this.placeCache.get(key);
    if (cached && cached.expires > Date.now()) return cached.parts;
    if (Date.now() < this.nextNominatim) return { city: "", district: "" };
    this.nextNominatim = Date.now() + 1100;
    try {
      const q = new URLSearchParams({
        lat: pos.latitude,
        lon: pos.longitude,
        format: "jsonv2",
        zoom: "12",
        addressdetails: "1",
        "accept-language": "zh-CN"
      });
      const body = await this.fetchJson(`https://nominatim.openstreetmap.org/reverse?${q}`, { "User-Agent": "ObsidianDiaryStream/0.3" });
      const parts = extractPlaceParts(body?.address, body?.display_name);
      if (this.placeCache.size >= 128) this.placeCache.delete(this.placeCache.keys().next().value);
      this.placeCache.set(key, { parts, expires: Date.now() + 864e5 });
      return parts;
    } catch {
      return { city: "", district: "" };
    }
  }
  async fetchCurrentWeather(pos) {
    const q = new URLSearchParams({
      latitude: pos.latitude,
      longitude: pos.longitude,
      current: "temperature_2m,weather_code",
      timeformat: "unixtime"
    });
    const json = await this.fetchJson(`https://api.open-meteo.com/v1/forecast?${q}`);
    const cur = json?.current;
    if (!cur || !(cur.weather_code in WEATHER_LABELS) || !Number.isFinite(cur.temperature_2m)) {
      throw new Error("\u65E0\u6CD5\u83B7\u53D6\u5B9E\u65F6\u5929\u6C14");
    }
    return {
      temperature: Math.round(cur.temperature_2m),
      condition: WEATHER_LABELS[cur.weather_code],
      observedAt: new Date(cur.time * 1000).toISOString()
    };
  }
  async fetchHourlyWeather(pos, targetMs) {
    const nowMs = Date.now();
    const ageDays = (nowMs - targetMs) / 864e5;
    const startDate = new Date(targetMs - 12 * 36e5).toISOString().slice(0, 10);
    const rawEnd = new Date(targetMs + 12 * 36e5).toISOString().slice(0, 10);
    const todayUtc = new Date(nowMs).toISOString().slice(0, 10);
    const queryBase = async (base, endDate) => {
      const q = new URLSearchParams({
        latitude: pos.latitude,
        longitude: pos.longitude,
        hourly: "temperature_2m,weather_code",
        start_date: startDate,
        end_date: endDate < startDate ? startDate : endDate,
        timeformat: "unixtime"
      });
      try {
        const json = await this.fetchJson(`${base}?${q}`);
        return parseHourlyWeatherMatch(json?.hourly, targetMs);
      } catch {
        return null;
      }
    };
    if (ageDays <= 60) {
      const fromFc = await queryBase("https://api.open-meteo.com/v1/forecast", rawEnd);
      if (fromFc) return fromFc;
      if (ageDays >= 2) {
        const fromArc = await queryBase("https://archive-api.open-meteo.com/v1/archive", rawEnd > todayUtc ? todayUtc : rawEnd);
        if (fromArc) return fromArc;
      }
    } else {
      const fromArc = await queryBase("https://archive-api.open-meteo.com/v1/archive", rawEnd > todayUtc ? todayUtc : rawEnd);
      if (fromArc) return fromArc;
    }
    throw new Error("\u65E0\u6CD5\u83B7\u53D6\u5386\u53F2\u5929\u6C14");
  }
  async lookup(rawCoords, options = {}) {
    const pos = coarsePosition(rawCoords?.latitude, rawCoords?.longitude);
    if (!pos) throw new Error("\u65E0\u6548\u7684\u5750\u6807");
    const mode = normalizeLocationMode(options.locationMode);
    const parsedAt = options.at ? Date.parse(options.at) : NaN;
    const atMs = Number.isFinite(parsedAt) ? parsedAt : null;
    const isRealtime = atMs === null || Math.abs(Date.now() - atMs) <= 30 * 6e4;
    const bucket = isRealtime ? "now" : String(Math.round(atMs / 36e5));
    const override = cleanMetaText(options.cityOverride || "", 60);
    const cacheKey = `${pos.latitude},${pos.longitude}|${override || mode}|${bucket}`;
    const cached = this.weatherCache.get(cacheKey);
    if (cached && cached.expires > Date.now()) return cached.value;
    const [city, obs] = await Promise.all([
      override ? Promise.resolve(override) : this.reversePlace(pos).then((p) => formatPlaceName(p, mode)),
      isRealtime ? this.fetchCurrentWeather(pos) : this.fetchHourlyWeather(pos, atMs)
    ]);
    const snap = normalizeWeather({ city, condition: obs.condition, temperature: obs.temperature, observedAt: obs.observedAt });
    if (!snap) throw new Error("\u5929\u6C14\u6570\u636E\u65E0\u6548");
    if (this.weatherCache.size >= 128) this.weatherCache.delete(this.weatherCache.keys().next().value);
    this.weatherCache.set(cacheKey, { value: snap, expires: Date.now() + (isRealtime ? 3e5 : 36e5) });
    return snap;
  }
  async searchPlaces(rawQuery, rawMode = "city") {
    const q = String(rawQuery || "").trim().slice(0, 60);
    if (!q) return [];
    const mode = normalizeLocationMode(rawMode);
    const key = `${mode}|${q.toLowerCase()}`;
    const cached = this.searchCache.get(key);
    if (cached && cached.expires > Date.now()) return cached.places;
    let places = [];
    if (Date.now() >= this.nextNominatim) {
      this.nextNominatim = Date.now() + 1100;
      try {
        const params = new URLSearchParams({ q, format: "jsonv2", addressdetails: "1", limit: "6", "accept-language": "zh-CN" });
        const items = await this.fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, { "User-Agent": "ObsidianDiaryStream/0.3" });
        const seen = /* @__PURE__ */ new Set();
        for (const item of Array.isArray(items) ? items : []) {
          const lat = Number(item.lat), lon = Number(item.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
          const parts = extractPlaceParts(item.address, item.display_name);
          const primary = String(item.name || "").trim();
          const label = formatPlaceName(parts, mode) || primary;
          if (!label) continue;
          const dk = `${label}|${lat.toFixed(1)},${lon.toFixed(1)}`;
          if (seen.has(dk)) continue;
          seen.add(dk);
          const detail = String(item.display_name || "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 4).join(" \xB7 ");
          places.push({ label, city: parts.city || primary, district: parts.district, detail, latitude: Number(lat.toFixed(2)), longitude: Number(lon.toFixed(2)) });
        }
      } catch {}
    }
    if (!places.length) {
      try {
        const params = new URLSearchParams({ name: q, count: "6", language: "zh", format: "json" });
        const data = await this.fetchJson(`https://geocoding-api.open-meteo.com/v1/search?${params}`);
        for (const item of data?.results || []) {
          const name = String(item.name || "").trim();
          if (!name || typeof item.latitude !== "number" || typeof item.longitude !== "number") continue;
          const parts = extractPlaceParts({ state: item.admin1, city: item.admin2 || name, district: item.admin3 }, [name, item.admin3, item.admin2, item.admin1].filter(Boolean).join(", "));
          const label = formatPlaceName(parts, mode) || name;
          const detail = [item.country, item.admin1, item.admin2].filter(Boolean).join(" \xB7 ");
          places.push({ label, city: parts.city || name, district: parts.district, detail, latitude: Number(item.latitude.toFixed(2)), longitude: Number(item.longitude.toFixed(2)) });
        }
      } catch {}
    }
    if (this.searchCache.size >= 64) this.searchCache.delete(this.searchCache.keys().next().value);
    this.searchCache.set(key, { places, expires: Date.now() + 6e5 });
    return places;
  }
  getCurrentCoarsePosition() {
    if (this.deps.getPosition) return this.deps.getPosition();
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return Promise.reject(new Error("\u5F53\u524D\u8BBE\u5907\u4E0D\u652F\u6301\u5B9A\u4F4D\uFF0C\u8BF7\u624B\u52A8\u641C\u7D22\u5730\u70B9"));
    }
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const c = coarsePosition(pos.coords.latitude, pos.coords.longitude);
          if (c) resolve(c);
          else reject(new Error("\u65E0\u6CD5\u8BFB\u53D6\u6709\u6548\u5B9A\u4F4D"));
        },
        (err) => {
          reject(new Error(err?.code === 1 ? "\u5B9A\u4F4D\u6743\u9650\u672A\u6388\u6743\uFF0C\u53EF\u624B\u52A8\u641C\u7D22\u5730\u70B9" : "\u5B9A\u4F4D\u8D85\u65F6\u6216\u5931\u8D25\uFF0C\u53EF\u624B\u52A8\u641C\u7D22\u5730\u70B9"));
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 3e5 }
      );
    });
  }
};

// src/ai.ts
var AI_VECTOR_DB_NAME = "diary-stream-vectors-v1";
var AI_VECTOR_DB_STORE = "vectors";
var DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001";
var DEFAULT_EMBEDDING_DIM = 768;
var AI_MODELS = [
  ["gemini-3.5-flash-lite", "Gemini 3.5 Flash Lite\uFF08\u6781\u901F\u4F4E\u4EF7\uFF0C\u95EE\u7B54\u63A8\u8350\uFF09"],
  ["gemini-4-hydrogen", "Gemini 4 Hydrogen\uFF08\u4F4E\u5E7B\u89C9\uFF0C\u56DE\u987E\u63A8\u8350\uFF09"],
  ["gemini-helium", "Gemini Helium\uFF08\u5E38\u9A7B\u5747\u8861\uFF09"],
  ["gemini-3.8-flash", "Gemini 3.8 Flash"],
  ["gemini-4-neon", "Gemini 4 Neon"],
  ["gemini-4-carbon", "Gemini 4 Carbon"]
];
var AI_REVIEW_RANGES = [
  ["7d", "\u8FD1 7 \u5929", 7],
  ["30d", "\u8FD1 30 \u5929", 30],
  ["90d", "\u8FD1 90 \u5929", 90],
  ["180d", "\u8FD1\u534A\u5E74", 180],
  ["all", "\u5168\u90E8\u5386\u53F2", 0]
];
function getAiModelPricing(model, dateYmd = "") {
  const m = String(model || "").trim().replace(/^models\//i, "").toLowerCase();
  if (m === "gemini-helium" || m === "gemini-4-helium" || m === "gemini-4-hydrogen") return { input: 1.5, cachedInput: 0.075, output: 7.5 };
  if (m === "gemini-3.5-flash-lite") return { input: 0.3, cachedInput: 0.03, output: 2.5 };
  if (m === "gemini-3.8-flash" || m === "gemini-3.6-flash") {
    const today = dateYmd || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    return today <= "2026-12-31" ? { input: 0.75, cachedInput: 0.075, output: 3.75 } : { input: 1.5, cachedInput: 0.15, output: 7.5 };
  }
  if (m === "gemini-4-neon") return { input: 3, cachedInput: 0.15, output: 15 };
  if (m === "gemini-4-carbon" || m === "gemini-4-argon") return { input: 4, cachedInput: 0.2, output: 20 };
  return null;
}
function extractGeminiUsage(payload, model, dateYmd = "") {
  const meta = payload?.usageMetadata;
  if (!meta || typeof meta !== "object") return null;
  const promptTokens = Math.max(0, Math.round(Number(meta.promptTokenCount || 0)));
  const cachedTokens = Math.max(0, Math.min(promptTokens, Math.round(Number(meta.cachedContentTokenCount || 0))));
  const candTokens = Math.max(0, Math.round(Number(meta.candidatesTokenCount || 0)));
  const thinkingTokens = Math.max(0, Math.round(Number(meta.thoughtsTokenCount || 0)));
  const outputTokens = candTokens + thinkingTokens;
  const totalTokens = Math.max(promptTokens + outputTokens, Math.round(Number(meta.totalTokenCount || 0)));
  if (!promptTokens && !outputTokens && !totalTokens) return null;
  const rates = getAiModelPricing(model, dateYmd);
  const nonCached = Math.max(0, promptTokens - cachedTokens);
  const usd = rates ? (nonCached * rates.input + cachedTokens * rates.cachedInput + outputTokens * rates.output) / 1e6 : 0;
  return {
    promptTokens,
    outputTokens,
    thinkingTokens,
    cachedTokens,
    totalTokens,
    estimatedCostUsd: Math.round(usd * 1e6) / 1e6
  };
}
function extractGeminiResponseText(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.filter((p) => p && !p.thought && typeof p.text === "string").map((p) => p.text).join("").trim();
}
function supportsGeminiThinking(model) {
  const m = String(model || "").toLowerCase();
  return m.includes("hydrogen") || m.includes("helium") || m.includes("neon") || m.includes("carbon") || m.includes("3.8-flash");
}
function l2Normalize(values) {
  const len = values?.length || 0;
  const out = new Float32Array(len);
  let sumSq = 0;
  for (let i = 0; i < len; i++) {
    const v = Number(values[i]);
    const clean = Number.isFinite(v) ? v : 0;
    out[i] = clean;
    sumSq += clean * clean;
  }
  const norm = Math.sqrt(sumSq);
  if (norm > 1e-12) {
    for (let i = 0; i < len; i++) out[i] /= norm;
  }
  return out;
}
function dotProduct(a, b) {
  const len = Math.min(a?.length || 0, b?.length || 0);
  let sum = 0;
  for (let i = 0; i < len; i++) sum += a[i] * b[i];
  return sum;
}
function hashEntryText(text) {
  const s = String(text || "");
  let h1 = 2166136261, h2 = 2166136261;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 16777619) >>> 0;
  }
  return `${s.length.toString(36)}_${h1.toString(36)}_${h2.toString(36)}`;
}
function entryVectorKey(s) {
  if (!s) return "";
  return `${s.path || ""}::${s.hdr || ""}::${Number(s.occ) || 0}`;
}
function buildEntryEmbeddingText(s) {
  const parts = [];
  if (s.date) parts.push(`\u65E5\u671F\uFF1A${s.date}${s.time ? " " + s.time : ""}`);
  if (s.mood) parts.push(`\u5FC3\u60C5\uFF1A${s.mood}`);
  const wl = formatWeatherLabel(s.weather);
  if (wl) parts.push(`\u5730\u70B9\u5929\u6C14\uFF1A${wl}`);
  const sub = (s.sub || "").replace(/^\u8865\u8BB0\s*[·|｜:\uFF1A-]?\s*/, "").trim();
  if (sub) parts.push(`\u6807\u9898\uFF1A${sub}`);
  const tags = s.allTags || s.tags || [];
  if (tags.length) parts.push(`\u6807\u7B7E\uFF1A${tags.map((t) => "#" + t).join(" ")}`);
  const body = (s.text || s.content || "").replace(/\s+/g, " ").trim();
  if (body) parts.push(body);
  return parts.join("\n").slice(0, 5200);
}
function normalizeMatchText(s) {
  return String(s || "").toLowerCase().replace(/[^\p{L}\p{N}\u4e00-\u9fff]+/gu, "");
}
function verifyQuoteGrounded(quote, entryText) {
  const q = normalizeMatchText(quote);
  const t = normalizeMatchText(entryText);
  if (!q || !t) return false;
  if (t.includes(q)) return true;
  if (q.length <= 3) return false;
  const qChars = Array.from(q), tChars = Array.from(t);
  const qBi = /* @__PURE__ */ new Set(), tBi = /* @__PURE__ */ new Set();
  for (let i = 0; i < qChars.length - 1; i++) qBi.add(qChars[i] + qChars[i + 1]);
  for (let i = 0; i < tChars.length - 1; i++) tBi.add(tChars[i] + tChars[i + 1]);
  if (!qBi.size) return false;
  let matched = 0;
  for (const bg of qBi) if (tBi.has(bg)) matched++;
  return matched / qBi.size >= 0.58;
}
function fuseHybridHits(keywordMatches, semanticMatches, { limit = 40, minSim = 0.5, maxDrop = 0.14 } = {}) {
  const K = 40;
  const byKey = /* @__PURE__ */ new Map();
  keywordMatches.forEach((item, rank) => {
    const key = entryVectorKey(item);
    byKey.set(key, {
      key,
      section: item,
      score: 1 / (K + rank + 1),
      matchType: "keyword",
      semanticScore: null
    });
  });
  let topSim = null;
  for (const sm of semanticMatches) {
    if (topSim === null || sm.similarity > topSim) topSim = sm.similarity;
  }
  const cutoff = topSim !== null ? Math.max(minSim, topSim - maxDrop) : minSim;
  semanticMatches.forEach((sm, rank) => {
    if (sm.similarity < cutoff) return;
    const key = entryVectorKey(sm.section);
    const prev = byKey.get(key);
    const rrf = 1 / (K + rank + 1);
    if (prev) {
      prev.score += rrf + sm.similarity * 0.05;
      prev.matchType = "both";
      prev.semanticScore = sm.similarity;
    } else {
      byKey.set(key, {
        key,
        section: sm.section,
        score: rrf + sm.similarity * 0.05,
        matchType: "semantic",
        semanticScore: sm.similarity
      });
    }
  });
  return [...byKey.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}
function findSimilarOldEntries(targetSection, allSections, vectorMap, excludedMap = {}, { minDaysApart = 30, limit = 2, minSim = 0.55 } = {}) {
  if (!targetSection || !vectorMap) return [];
  const tKey = entryVectorKey(targetSection);
  if (excludedMap[tKey]) return [];
  const tRec = vectorMap.get(tKey);
  if (!tRec?.vector?.length) return [];
  const scorePool = (daysReq) => {
    const hits = [];
    for (const s of allSections || []) {
      const k = entryVectorKey(s);
      if (k === tKey || excludedMap[k]) continue;
      if (s.date === targetSection.date) continue;
      if (daysReq > 0 && Math.abs(daysBetweenYmd(s.date, targetSection.date)) < daysReq) continue;
      const rec = vectorMap.get(k);
      if (!rec?.vector?.length) continue;
      const sim = dotProduct(tRec.vector, rec.vector);
      if (sim >= minSim) hits.push({ section: s, similarity: sim });
    }
    return hits.sort((a, b) => b.similarity - a.similarity).slice(0, limit);
  };
  const oldHits = scorePool(minDaysApart);
  return oldHits.length ? oldHits : scorePool(1);
}
function parseJsonLenient(text) {
  const clean = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  if (!clean) return null;
  try { return JSON.parse(clean); } catch {}
  const first = clean.indexOf("{"), last = clean.lastIndexOf("}");
  if (first >= 0 && last > first) {
    try { return JSON.parse(clean.slice(first, last + 1)); } catch {}
  }
  return null;
}
var VectorIndexStore = class {
  constructor(idb = null) {
    this.idb = idb;
  }
  getFactory() {
    if (this.idb) return this.idb;
    if (typeof indexedDB !== "undefined") return indexedDB;
    return null;
  }
  open() {
    const factory = this.getFactory();
    if (!factory) return Promise.reject(new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301 IndexedDB"));
    return new Promise((resolve, reject) => {
      const req = factory.open(AI_VECTOR_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(AI_VECTOR_DB_STORE)) db.createObjectStore(AI_VECTOR_DB_STORE, { keyPath: "key" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("\u65E0\u6CD5\u6253\u5F00\u5411\u91CF\u7F13\u5B58"));
    });
  }
  async getAllMap() {
    const map = /* @__PURE__ */ new Map();
    try {
      const db = await this.open();
      try {
        const items = await new Promise((resolve, reject) => {
          const tx = db.transaction(AI_VECTOR_DB_STORE, "readonly");
          const req = tx.objectStore(AI_VECTOR_DB_STORE).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
        for (const it of items) {
          if (!it?.key || !it.vector) continue;
          const vec = it.vector instanceof Float32Array ? it.vector : new Float32Array(it.vector);
          map.set(it.key, { ...it, vector: vec });
        }
      } finally {
        db.close();
      }
    } catch {}
    return map;
  }
  async putMany(records) {
    if (!records?.length) return;
    const db = await this.open();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(AI_VECTOR_DB_STORE, "readwrite");
        const st = tx.objectStore(AI_VECTOR_DB_STORE);
        for (const r of records) st.put(r);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }
  async removeKey(key) {
    if (!key) return;
    try {
      const db = await this.open();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(AI_VECTOR_DB_STORE, "readwrite");
          tx.objectStore(AI_VECTOR_DB_STORE).delete(key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    } catch {}
  }
  async clearAll() {
    try {
      const db = await this.open();
      try {
        await new Promise((resolve, reject) => {
          const tx = db.transaction(AI_VECTOR_DB_STORE, "readwrite");
          tx.objectStore(AI_VECTOR_DB_STORE).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    } catch {}
  }
};
var GeminiDiaryService = class {
  constructor(deps = {}) {
    __publicField(this, "deps", {});
    __publicField(this, "store");
    __publicField(this, "cache", /* @__PURE__ */ new Map());
    __publicField(this, "loaded", false);
    __publicField(this, "indexing", false);
    __publicField(this, "indexProgress", { done: 0, total: 0 });
    __publicField(this, "indexAbort", null);
    __publicField(this, "listeners", /* @__PURE__ */ new Set());
    this.deps = deps;
    this.store = deps.vectorStore || new VectorIndexStore(deps.indexedDB);
  }
  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  notify() {
    for (const fn of this.listeners) {
      try { fn(); } catch {}
    }
  }
  async ensureCache() {
    if (this.loaded) return this.cache;
    this.cache = await this.store.getAllMap();
    this.loaded = true;
    return this.cache;
  }
  statsFor(sections, excludedMap = {}) {
    let eligible = 0, indexed = 0, stale = 0, excluded = 0;
    for (const s of sections || []) {
      const k = entryVectorKey(s);
      if (excludedMap[k]) {
        excluded++;
        continue;
      }
      const txt = buildEntryEmbeddingText(s);
      if (!txt.trim()) continue;
      eligible++;
      const rec = this.cache.get(k);
      if (rec && rec.model === DEFAULT_EMBEDDING_MODEL && rec.dim === DEFAULT_EMBEDDING_DIM) {
        if (rec.contentHash === hashEntryText(txt)) indexed++;
        else stale++;
      }
    }
    return {
      eligible,
      indexed,
      stale,
      pending: Math.max(0, eligible - indexed),
      excluded,
      indexing: this.indexing,
      progress: this.indexProgress
    };
  }
  async postJson(url, body, apiKey, signal) {
    const headers = { "Content-Type": "application/json", "x-goog-api-key": apiKey };
    const payload = JSON.stringify(body);
    if (this.deps.fetch) {
      const res = await this.deps.fetch(url, { method: "POST", headers, body: payload, signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
      return data;
    }
    const reqUrlFn = this.deps.requestUrl || import_obsidian_asr?.requestUrl || null;
    if (reqUrlFn && !signal?.aborted) {
      const res = await reqUrlFn({ url, method: "POST", headers, body: payload, throw: false });
      const data = res.json !== void 0 ? res.json : (() => { try { return JSON.parse(res.text || "{}"); } catch { return {}; } })();
      if (res.status < 200 || res.status >= 300) throw new Error(data?.error?.message || `HTTP ${res.status}`);
      return data;
    }
    if (typeof fetch === "function") {
      const res = await fetch(url, { method: "POST", headers, body: payload, signal });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || `HTTP ${res.status}`);
      return data;
    }
    throw new Error("\u7F51\u7EDC\u8BF7\u6C42\u4E0D\u53EF\u7528");
  }
  baseUrlOf(cfg) {
    return String(cfg?.baseUrl || "https://generativelanguage.googleapis.com").trim().replace(/\/+$/, "");
  }
  async embedBatch(items, cfg, signal) {
    const apiKey = String(cfg?.apiKey || "").trim();
    if (!apiKey) throw new Error("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u586B\u5199 Gemini API Key");
    const url = `${this.baseUrlOf(cfg)}/v1beta/models/${DEFAULT_EMBEDDING_MODEL}:batchEmbedContents`;
    const requests = items.map((it) => ({
      model: `models/${DEFAULT_EMBEDDING_MODEL}`,
      content: { parts: [{ text: it.text }] },
      taskType: it.taskType || "RETRIEVAL_DOCUMENT",
      outputDimensionality: DEFAULT_EMBEDDING_DIM
    }));
    const data = await this.postJson(url, { requests }, apiKey, signal);
    const list = data?.embeddings;
    if (!Array.isArray(list) || list.length !== items.length) throw new Error("\u5411\u91CF\u63A5\u53E3\u8FD4\u56DE\u683C\u5F0F\u5F02\u5E38");
    return list.map((e) => l2Normalize(e?.values || []));
  }
  async generateJson(prompt, cfg, { model, thinkingLevel = "LOW" } = {}) {
    const apiKey = String(cfg?.apiKey || "").trim();
    if (!apiKey) throw new Error("\u8BF7\u5148\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u586B\u5199 Gemini API Key");
    const useModel = String(model || cfg?.qaModel || "gemini-3.5-flash-lite").trim();
    const url = `${this.baseUrlOf(cfg)}/v1beta/models/${encodeURIComponent(useModel)}:generateContent`;
    const generationConfig = { responseMimeType: "application/json", temperature: 0.2 };
    if (supportsGeminiThinking(useModel) && thinkingLevel) {
      generationConfig.thinkingConfig = { thinkingLevel };
    }
    const data = await this.postJson(url, {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig
    }, apiKey);
    const text = extractGeminiResponseText(data);
    const parsed = parseJsonLenient(text);
    const usage = extractGeminiUsage(data, useModel);
    return { parsed, rawText: text, modelUsed: useModel, usage };
  }
  async removeExcludedVector(key) {
    this.cache.delete(key);
    await this.store.removeKey(key);
    this.notify();
  }
  async clearVectors() {
    this.cancelIndexing();
    this.cache.clear();
    await this.store.clearAll();
    this.notify();
  }
  cancelIndexing() {
    this.indexAbort?.abort();
  }
  async syncVectors(sections, excludedMap, cfg) {
    if (this.indexing) return;
    await this.ensureCache();
    const queue = [];
    for (const s of sections || []) {
      const key = entryVectorKey(s);
      if (excludedMap[key]) {
        if (this.cache.has(key)) await this.removeExcludedVector(key);
        continue;
      }
      const text = buildEntryEmbeddingText(s);
      if (!text.trim()) continue;
      const contentHash = hashEntryText(text);
      const prev = this.cache.get(key);
      if (prev && prev.contentHash === contentHash && prev.model === DEFAULT_EMBEDDING_MODEL && prev.dim === DEFAULT_EMBEDDING_DIM) continue;
      queue.push({ key, date: s.date, path: s.path, text, contentHash });
    }
    if (!queue.length) return { indexedNow: 0 };
    const abort = new AbortController();
    this.indexAbort = abort;
    this.indexing = true;
    this.indexProgress = { done: 0, total: queue.length };
    this.notify();
    let indexedNow = 0;
    try {
      for (let i = 0; i < queue.length; i += 20) {
        if (abort.signal.aborted) break;
        const batch = queue.slice(i, i + 20);
        const vecs = await this.embedBatch(batch.map((b) => ({ text: b.text, taskType: "RETRIEVAL_DOCUMENT" })), cfg, abort.signal);
        const toSave = [];
        for (let j = 0; j < batch.length; j++) {
          if (excludedMap[batch[j].key]) continue;
          const rec = {
            key: batch[j].key,
            date: batch[j].date,
            path: batch[j].path,
            contentHash: batch[j].contentHash,
            model: DEFAULT_EMBEDDING_MODEL,
            dim: DEFAULT_EMBEDDING_DIM,
            vector: vecs[j],
            updatedAt: Date.now()
          };
          this.cache.set(rec.key, rec);
          toSave.push(rec);
          indexedNow++;
        }
        await this.store.putMany(toSave);
        this.indexProgress = { done: Math.min(queue.length, i + batch.length), total: queue.length };
        this.notify();
      }
      return { indexedNow };
    } finally {
      this.indexing = false;
      this.indexAbort = null;
      this.notify();
    }
  }
  async hybridSearch(query, sections, excludedMap, cfg, opts = {}) {
    const q = String(query || "").trim();
    if (!q) return [];
    await this.ensureCache();
    const ql = q.toLowerCase();
    const eligible = (sections || []).filter((s) => !excludedMap[entryVectorKey(s)]);
    const kwHits = eligible.filter((s) => `${s.sub || ""} ${s.mood || ""} ${formatWeatherLabel(s.weather)} ${s.text || ""} ${(s.allTags || s.tags || []).map((t) => "#" + t).join(" ")}`.toLowerCase().includes(ql));
    const semHits = [];
    if (String(cfg?.apiKey || "").trim() && this.cache.size > 0) {
      const [qVec] = await this.embedBatch([{ text: q, taskType: "RETRIEVAL_QUERY" }], cfg);
      for (const s of eligible) {
        const rec = this.cache.get(entryVectorKey(s));
        if (!rec?.vector?.length) continue;
        const sim = dotProduct(qVec, rec.vector);
        semHits.push({ section: s, similarity: sim });
      }
      semHits.sort((a, b) => b.similarity - a.similarity);
    }
    return fuseHybridHits(kwHits, semHits, opts);
  }
  async askQuestion(question, sections, excludedMap, cfg) {
    const q = String(question || "").trim();
    if (!q) throw new Error("\u8BF7\u8F93\u5165\u8981\u63D0\u95EE\u7684\u5185\u5BB9");
    const hits = await this.hybridSearch(q, sections, excludedMap, cfg, { limit: 30, minSim: 0.52, maxDrop: 0.12 });
    if (!hits.length) {
      return {
        id: uid("qa"),
        question: q,
        answer: "\u5728\u5F53\u524D\u53EF\u68C0\u7D22\u7684\u65E5\u8BB0\u4E2D\u6CA1\u6709\u627E\u5230\u8DB3\u591F\u76F8\u5173\u7684\u8BB0\u5F55\u3002",
        sufficient: false,
        insufficiencyNote: "\u53EF\u5148\u5728\u4E0A\u65B9\u8865\u9F50\u5411\u91CF\u7D22\u5F15\uFF0C\u6216\u6362\u4E00\u4E2A\u63D0\u95EE\u65B9\u5F0F\u3002",
        citations: [],
        retrievedCount: 0,
        modelUsed: cfg?.qaModel || "gemini-3.5-flash-lite",
        usage: null,
        createdAt: Date.now()
      };
    }
    const ordered = [...hits].sort((a, b) => (a.section.date || "").localeCompare(b.section.date || "") || (a.section.time || "").localeCompare(b.section.time || ""));
    const materials = [];
    const entryById = /* @__PURE__ */ new Map();
    let totalChars = 0;
    for (let i = 0; i < ordered.length; i++) {
      const s = ordered[i].section;
      const eid = `E${i + 1}`;
      const body = sectionCopyText(s).slice(0, 1600);
      const block = `[${eid}] ${s.date}${s.time ? " " + s.time : ""}${s.mood ? " | \u5FC3\u60C5:" + s.mood : ""}\n${body}`;
      if (totalChars + block.length > 24000 && materials.length >= 3) break;
      totalChars += block.length;
      materials.push(block);
      entryById.set(eid, s);
    }
    const prompt = `\u4F60\u662F\u7528\u6237\u7684\u79C1\u4EBA\u65E5\u8BB0\u68C0\u7D22\u52A9\u624B\u3002\u8BF7\u4EC5\u6839\u636E\u4E0B\u65B9\u65E5\u8BB0\u539F\u6587\u56DE\u7B54\u95EE\u9898\uFF0C\u4E25\u7981\u7F16\u9020\u6216\u63E3\u6D4B\u3002\u5982\u679C\u65E5\u8BB0\u4E2D\u8BC1\u636E\u4E0D\u8DB3\uFF0C\u8BF7\u5C06 sufficient \u8BBE\u4E3A false \u5E76\u8BF4\u660E\u7F3A\u5C11\u4EC0\u4E48\u3002
\u8BF7\u8FD4\u56DE\u4E25\u683C JSON\uFF1A{"answer":"\u7B80\u660E\u56DE\u7B54","sufficient":true,"insufficiencyNote":"","citations":[{"id":"E1","quote":"\u539F\u6587\u4E2D\u9010\u5B57\u6458\u5F55\u7684\u5173\u952E\u53E5"}]}
\u7528\u6237\u95EE\u9898\uFF1A${q}
\u65E5\u8BB0\u539F\u6587\uFF1A
${materials.join("\n\n---\n\n")}`;
    const res = await this.generateJson(prompt, cfg, { model: cfg?.qaModel || "gemini-3.5-flash-lite", thinkingLevel: "LOW" });
    const obj = res.parsed || {};
    const grounded = [];
    const seen = /* @__PURE__ */ new Set();
    for (const c of Array.isArray(obj.citations) ? obj.citations : []) {
      const s = entryById.get(String(c?.id || "").trim());
      const quote = String(c?.quote || "").trim();
      if (!s || !quote) continue;
      if (!verifyQuoteGrounded(quote, sectionCopyText(s))) continue;
      const dedup = `${s.path}#${s.idx}|${quote.slice(0, 24)}`;
      if (seen.has(dedup)) continue;
      seen.add(dedup);
      grounded.push({ date: s.date, time: s.time || "", path: s.path, idx: s.idx, quote: quote.slice(0, 140) });
    }
    const sufficient = !!obj.sufficient && grounded.length > 0;
    return {
      id: uid("qa"),
      question: q,
      answer: String(obj.answer || res.rawText || "\u672A\u80FD\u751F\u6210\u6709\u6548\u56DE\u7B54").trim(),
      sufficient,
      insufficiencyNote: sufficient ? "" : String(obj.insufficiencyNote || "\u672A\u5728\u539F\u6587\u4E2D\u6838\u9A8C\u5230\u8DB3\u591F\u76F4\u63A5\u4F9D\u636E\uFF0C\u8BF7\u8C28\u614E\u53C2\u8003\u3002").trim(),
      citations: grounded,
      retrievedCount: entryById.size,
      modelUsed: res.modelUsed,
      usage: res.usage,
      createdAt: Date.now()
    };
  }
  async generateCrossReview({ rangeKey = "30d", focusTopic = "" }, sections, excludedMap, todayYmd, cfg) {
    const def = AI_REVIEW_RANGES.find(([k]) => k === rangeKey) || AI_REVIEW_RANGES[1];
    const startDate = def[2] > 0 ? shiftYmd(todayYmd, -(def[2] - 1)) : "";
    let pool = (sections || []).filter((s) => !excludedMap[entryVectorKey(s)] && (!startDate || s.date >= startDate));
    if (!pool.length) throw new Error(`\u300C${def[1]}\u300D\u8303\u56F4\u5185\u6CA1\u6709\u53EF\u53C2\u4E0E AI \u56DE\u987E\u7684\u65E5\u8BB0`);
    const topic = String(focusTopic || "").trim();
    if (topic) {
      const hits = await this.hybridSearch(topic, pool, excludedMap, cfg, { limit: 50, minSim: 0.48, maxDrop: 0.16 });
      if (hits.length) pool = hits.map((h) => h.section);
    }
    pool = [...pool].sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.time || "").localeCompare(b.time || ""));
    const materials = [];
    const entryById = /* @__PURE__ */ new Map();
    const maxChars = 75000;
    let usedChars = 0;
    const step = pool.length > 80 ? Math.ceil(pool.length / 80) : 1;
    const sampled = step > 1 ? pool.filter((_, idx) => idx === 0 || idx === pool.length - 1 || idx % step === 0) : pool;
    for (let i = 0; i < sampled.length; i++) {
      const s = sampled[i];
      const eid = `E${i + 1}`;
      const body = sectionCopyText(s).slice(0, 1400);
      const block = `[${eid}] ${s.date}${s.time ? " " + s.time : ""}${s.mood ? " | \u5FC3\u60C5:" + s.mood : ""}\n${body}`;
      if (usedChars + block.length > maxChars && materials.length >= 4) break;
      usedChars += block.length;
      materials.push(block);
      entryById.set(eid, s);
    }
    const prompt = `\u4F60\u662F\u514B\u5236\u3001\u5BA2\u89C2\u7684\u4E2A\u4EBA\u65E5\u8BB0\u56DE\u987E\u7F16\u8F91\u3002\u4E0D\u505A\u5FC3\u7406\u8BCA\u65AD\u4E0E\u8BC4\u5206\uFF0C\u4EC5\u6839\u636E\u539F\u6587\u68B3\u7406\u8109\u7EDC\uFF0C\u6CA1\u6709\u8BC1\u636E\u7684\u680F\u76EE\u8FD4\u56DE\u7A7A\u6570\u7EC4\u3002
\u65F6\u95F4\u8303\u56F4\uFF1A${def[1]}${topic ? `\uFF1B\u805A\u7126\u4E3B\u9898\uFF1A${topic}` : ""}
\u8BF7\u8FD4\u56DE\u4E25\u683C JSON\uFF1A{"headline":"\u4E00\u53E5\u8BDD\u6982\u62EC","recurringThemes":[{"title":"\u4E3B\u9898","summary":"\u8109\u7EDC\u6982\u62EC","citations":[{"id":"E1","quote":"\u539F\u6587\u53E5"}]}],"recurringPeople":[{"name":"\u4EBA\u7269","summary":"\u4E92\u52A8\u4E0E\u53D8\u5316","citations":[{"id":"E1","quote":"\u539F\u6587\u53E5"}]}],"plansAndDecisions":[{"title":"\u8BA1\u5212\u6216\u51B3\u5B9A","evolution":"\u540E\u7EED\u6F14\u53D8","citations":[{"id":"E1","quote":"\u539F\u6587\u53E5"}]}],"worriesAndEnergizers":[{"kind":"worry|energizer","title":"\u6D88\u8017\u6216\u677E\u5F1B\u6765\u6E90","summary":"\u8BF4\u660E","citations":[{"id":"E1","quote":"\u539F\u6587\u53E5"}]}],"gentleReflection":"\u4E00\u6BB5\u6E29\u548C\u7684\u7ED3\u8BED"}
\u65E5\u8BB0\u539F\u6587\uFF1A
${materials.join("\n\n---\n\n")}`;
    const res = await this.generateJson(prompt, cfg, { model: cfg?.reviewModel || "gemini-4-hydrogen", thinkingLevel: "LOW" });
    const raw = res.parsed || {};
    const groundCits = (arr) => {
      const out = [];
      for (const c of Array.isArray(arr) ? arr : []) {
        const s = entryById.get(String(c?.id || "").trim());
        const quote = String(c?.quote || "").trim();
        if (!s || !quote || !verifyQuoteGrounded(quote, sectionCopyText(s))) continue;
        out.push({ date: s.date, time: s.time || "", path: s.path, idx: s.idx, quote: quote.slice(0, 120) });
      }
      return out;
    };
    const cleanItems = (arr, extraKey = "summary") => (Array.isArray(arr) ? arr : []).map((it) => ({
      title: String(it?.title || it?.name || "").trim(),
      kind: it?.kind === "energizer" ? "energizer" : "worry",
      summary: String(it?.[extraKey] || it?.summary || it?.evolution || "").trim(),
      citations: groundCits(it?.citations)
    })).filter((it) => it.title);
    return {
      id: uid("rev"),
      rangeKey: def[0],
      rangeLabel: def[1],
      focusTopic: topic,
      entryCount: pool.length,
      sampledCount: entryById.size,
      content: {
        headline: String(raw.headline || `${def[1]}\u65E5\u8BB0\u56DE\u987E`).trim(),
        recurringThemes: cleanItems(raw.recurringThemes, "summary"),
        recurringPeople: cleanItems(raw.recurringPeople, "summary"),
        plansAndDecisions: cleanItems(raw.plansAndDecisions, "evolution"),
        worriesAndEnergizers: cleanItems(raw.worriesAndEnergizers, "summary"),
        gentleReflection: String(raw.gentleReflection || "").trim()
      },
      modelUsed: res.modelUsed,
      usage: res.usage,
      createdAt: Date.now()
    };
  }
};

// src/composer.ts
var import_obsidian = require("obsidian");
var VOICE_TYPES = [["audio/mp4", "m4a"], ["audio/webm;codecs=opus", "webm"], ["audio/webm", "webm"], ["audio/ogg;codecs=opus", "ogg"]];
function pickVoiceType() {
  const MR = window.MediaRecorder;
  if (!MR) return null;
  return VOICE_TYPES.find(([t]) => {
    try {
      return MR.isTypeSupported(t);
    } catch {
      return false;
    }
  }) || ["", "webm"];
}
var icon = (el, name) => {
  if (el) (0, import_obsidian.setIcon)(el, name);
};
var fmtDur = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
var INLINE_IMG_RE = /\[\[DS_IMG:([a-zA-Z0-9_-]+)\]\]/g;
function resolveInlineImages(body, atts, pathFor) {
  let out = body || "";
  const remaining = [];
  for (let i = 0; i < atts.length; i++) {
    const a = atts[i];
    const token = a.id ? `[[DS_IMG:${a.id}]]` : "";
    const embed = `![[${pathFor(a, i)}]]`;
    if (token && out.includes(token)) {
      out = out.split(token).join(`\n\n${embed}\n\n`);
    } else {
      remaining.push(embed);
    }
  }
  out = out.replace(INLINE_IMG_RE, "").replace(/\n{3,}/g, "\n\n").trim();
  return [out, ...remaining].filter(Boolean).join("\n");
}
var Composer = class {
  constructor(parent, host, mode, init) {
    this.host = host;
    this.mode = mode;
    __publicField(this, "el");
    __publicField(this, "box");
    __publicField(this, "ta");
    __publicField(this, "tags", []);
    __publicField(this, "atts", []);
    __publicField(this, "blocks", [{ id: "b0", type: "text", text: "" }]);
    __publicField(this, "activeBlockId", "b0");
    __publicField(this, "activeCaret", 0);
    __publicField(this, "nextBlockUid", 1);
    __publicField(this, "sub", "");
    __publicField(this, "mood", "");
    __publicField(this, "weather", null);
    __publicField(this, "weatherAuto", false);
    __publicField(this, "weatherBusy", false);
    __publicField(this, "weatherQuery", "");
    __publicField(this, "weatherResults", []);
    __publicField(this, "moodOpen", false);
    __publicField(this, "weatherOpen", false);
    __publicField(this, "when", null);
    __publicField(this, "buji", false);
    __publicField(this, "subOpen", false);
    __publicField(this, "tagsOpen", false);
    __publicField(this, "busy", false);
    __publicField(this, "rec", null);
    __publicField(this, "dictation", null);
    __publicField(this, "asrSetupOpen", false);
    __publicField(this, "asrAutoStart", false);
    __publicField(this, "asrUnsub", null);
    __publicField(this, "inline", !!init?.inline);
    __publicField(this, "sheet", !!init?.sheet);
    __publicField(this, "initialEditState", null);
    __publicField(this, "revealAnimation", null);
    __publicField(this, "onDocClick", (e) => {
      const target = this.box.contains(e.target) ? e.target : null;
      const keep = target?.closest('.ds-fld-sub,[data-a="sub"]') ? "sub"
        : target?.closest('.ds-fld-tags,.ds-tagpop,.ds-qtags,[data-a="tags"]') ? "tags"
        : target?.closest('.ds-timepop,[data-a="time"]') ? "time"
        : target?.closest('.ds-moodpop,[data-a="mood"]') ? "mood"
        : target?.closest('.ds-weatherpop,[data-a="weather"]') ? "weather"
        : target?.closest('.ds-asr-slot,[data-a="rec"]') ? "asr"
        : target?.closest('.ds-preview,[data-a="pv"]') ? "pv" : null;
      this.dismissTools(keep);
    });
    this.el = parent;
    if (init) {
      this.sub = init.sub;
      this.mood = normalizeMood(init.mood || "");
      this.weather = normalizeWeather(init.weather || null);
      this.tags = [...init.tags];
      this.subOpen = !!init.sub && !this.inline;
      this.blocks = [{ id: "b0", type: "text", text: init.body || "" }];
    }
    this.build(init);
    if (this.mode === "edit") this.initialEditState = this.editSignature();
    this.el.ownerDocument.addEventListener("click", this.onDocClick, true);
  }
  destroy() {
    this.revealAnimation?.cancel();
    this.el.ownerDocument.removeEventListener("click", this.onDocClick, true);
    this.asrUnsub?.();
    this.asrUnsub = null;
    this.asrAutoStart = false;
    void this.stopRec(true);
    this.atts.forEach((a) => URL.revokeObjectURL(a.url));
    this.el.empty?.();
    this.el.innerHTML = "";
  }
  ib(a, ic, label, text = "") {
    return `<button type="button" class="ds-ib clickable-icon" data-a="${a}"><span data-icon="${ic}"></span>${text ? `<span class="ds-ib-txt">${esc(text)}</span>` : `<span class="ds-sr-only">${esc(label)}</span>`}</button>`;
  }
  build(init) {
    const isNew = this.mode === "new";
    const isSheet = isNew || this.sheet;
    this.el.innerHTML = `<div class="ds-cbox${isNew ? "" : " is-open is-edit"}${this.sheet ? " is-sheet-edit" : ""}${this.inline ? " ds-inline-editor" : ""}">
      ${isNew ? `<div class="ds-sheet-write-head"><button type="button" class="ds-write-back" data-a="close"><span data-icon="arrow-left"></span><span class="ds-sr-only">\u8FD4\u56DE</span></button><button type="button" class="ds-meta" data-a="time"></button><span class="ds-sp"></span><button type="button" class="ds-send" data-a="send" disabled>\u4FDD\u5B58</button></div>` : this.sheet ? `<div class="ds-sheet-write-head"><button type="button" class="ds-write-back" data-a="cancel"><span data-icon="arrow-left"></span><span class="ds-sr-only">\u8FD4\u56DE</span></button><span class="ds-meta ds-meta-static"><span data-icon="clock"></span><span>${esc(init?.timeLabel || "\u7F16\u8F91")}</span></span><span class="ds-sp"></span><button type="button" class="ds-send" data-a="send" disabled>\u4FDD\u5B58</button></div>` : this.inline ? "" : `<div class="ds-ed-head">\u7F16\u8F91 \xB7 ${esc(init.timeLabel)}</div>`}
      ${isNew ? `<div class="ds-pop ds-timepop" hidden><div class="ds-time-presets"><button type="button" class="ds-tp-chip" data-a="now">\u73B0\u5728</button><button type="button" class="ds-tp-chip" data-a="preset-yest">\u8865\u8BB0\u6628\u5929</button><button type="button" class="ds-tp-chip" data-a="preset-prev2">\u8865\u8BB0\u524D\u5929</button></div><div class="ds-time-row"><label class="ds-sr-only" for="ds-when-inp">\u5199\u5165\u65F6\u95F4</label><input id="ds-when-inp" type="datetime-local" class="ds-when"><button type="button" class="ds-buji-toggle" data-a="togglebuji">\u6807\u8BB0\u4E3A\u8865\u8BB0</button></div><div class="ds-row"><span class="ds-hint"></span></div></div>` : ""}
      <div class="ds-blocks"></div>
      ${this.inline ? '<div class="ds-edit-controls">' : ""}
      <div class="ds-att"></div>
      <div class="ds-fields"></div>
      ${isSheet ? '<div class="ds-qtags"></div>' : ""}
      <div class="ds-meta-strip"></div>
      <div class="ds-moodpop" hidden></div>
      <div class="ds-weatherpop" hidden></div>
      <div class="ds-asr-slot" hidden></div>
      <div class="ds-bar">
        ${init && !init.hasHeader ? "" : this.ib("sub", "heading", "\u526F\u6807\u9898", isSheet ? "\u6807\u9898" : "")}${this.ib("tags", "hash", "\u6807\u7B7E", isSheet ? "\u6807\u7B7E" : "")}${this.ib("img", "image", "\u63D2\u5165\u56FE\u7247", isSheet ? "\u63D2\u56FE" : "")}${this.ib("rec", "mic", "\u8BED\u97F3\u8F6C\u6587\u5B57", isSheet ? "\u8BED\u97F3" : "")}
        <span class="ds-sp"></span>
        ${isSheet ? '<span class="ds-wc" aria-live="polite" hidden></span>' : ""}
        ${this.ib("pv", "file-text", "\u9884\u89C8\u5C06\u5199\u5165\u7684\u5185\u5BB9")}
        ${isSheet ? "" : '<button type="button" class="ds-ghost" data-a="cancel">\u53D6\u6D88</button><button type="button" class="ds-send" data-a="send" disabled>\u4FDD\u5B58</button>'}
      </div>
      <div class="ds-preview" hidden></div>
      ${this.inline ? "</div>" : ""}
      <input type="file" accept="image/*" multiple class="ds-fileinput" hidden>
    </div>`;
    this.box = this.el.querySelector(".ds-cbox");
    this.renderBlocks();
    this.box.querySelectorAll("[data-icon]").forEach((b) => icon(b, b.dataset.icon));
    this.bind();
    this.renderFields();
    this.renderQuickTags();
    this.renderMetaStrip();
    this.autosize();
    this.update();
    if (this.inline && !this.el.ownerDocument.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const controls = this.q(".ds-edit-controls");
      controls.style.overflow = "hidden";
      this.revealAnimation = controls.animate([{ height: "0px", opacity: 0, transform: "translateY(-6px)" }, { height: `${controls.getBoundingClientRect().height}px`, opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.22,.68,.18,1)" });
      this.revealAnimation.onfinish = () => { controls.style.overflow = ""; };
    }
  }
  q(s) {
    return this.box.querySelector(s);
  }
  hasInlineImages() {
    return Array.isArray(this.blocks) && this.blocks.some((b) => b.type === "img");
  }
  renderBlocks(focusBlockId = null, caret = null) {
    const wrap = this.q(".ds-blocks");
    if (!wrap) return;
    const isNew = this.mode === "new";
    const isSolo = this.blocks.length === 1;
    wrap.innerHTML = this.blocks.map((b, idx) => {
      if (b.type === "text") {
        const ph = isNew ? (idx === 0 ? "\u76F4\u63A5\u8BF4\u51FA\u6216\u5199\u4E0B\u6B64\u523B\u7684\u60F3\u6CD5\u2026" : "\u5728\u56FE\u7247\u4E0B\u65B9\u7EE7\u7EED\u5199\u2026") : "";
        return `<textarea class="ds-body${isSolo ? " is-solo" : ""}" data-block-id="${esc(b.id)}" rows="1" placeholder="${ph}">${esc(b.text)}</textarea>`;
      }
      const att = this.atts.find((a) => a.id === b.attId);
      if (!att) return "";
      return `<div class="ds-inline-att" data-img-block="${esc(b.id)}"><img alt="" src="${esc(att.url)}"><button type="button" class="ds-ax" data-a="rmimgblock" data-bid="${esc(b.id)}"><span data-icon="x"></span><span class="ds-sr-only">\u79FB\u9664\u56FE\u7247</span></button></div>`;
    }).join("");
    wrap.querySelectorAll("[data-icon]").forEach((b) => icon(b, b.dataset.icon));
    const tas = [...wrap.querySelectorAll("textarea.ds-body")];
    this.ta = tas.find((t) => t.dataset.blockId === this.activeBlockId) || tas[0];
    this.autosize();
    if (focusBlockId) {
      const target = tas.find((t) => t.dataset.blockId === focusBlockId);
      if (target) {
        target.focus({ preventScroll: false });
        if (caret != null) target.setSelectionRange(caret, caret);
        target.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
      }
    }
  }
  normalizeBlocks() {
    const out = [];
    for (const b of this.blocks) {
      if (b.type === "text" && out.length && out[out.length - 1].type === "text") {
        const prev = out[out.length - 1];
        prev.text = [prev.text, b.text].filter(Boolean).join("\n\n");
      } else {
        out.push(b);
      }
    }
    if (!out.length || out[0].type !== "text") out.unshift({ id: "b" + (++this.nextBlockUid), type: "text", text: "" });
    if (out[out.length - 1].type !== "text") out.push({ id: "b" + (++this.nextBlockUid), type: "text", text: "" });
    this.blocks = out;
    if (!this.blocks.some((b) => b.id === this.activeBlockId && b.type === "text")) {
      const firstText = this.blocks.find((b) => b.type === "text");
      this.activeBlockId = firstText.id;
      this.activeCaret = firstText.text.length;
    }
  }
  insertInlineImages(files) {
    if (!files.length) return;
    let idx = this.blocks.findIndex((b) => b.id === this.activeBlockId && b.type === "text");
    if (idx < 0) idx = this.blocks.length - 1;
    const blk = this.blocks[idx];
    const pos = Math.max(0, Math.min(this.activeCaret ?? blk.text.length, blk.text.length));
    const before = blk.text.slice(0, pos).replace(/\s+$/, "");
    const after = blk.text.slice(pos).replace(/^\s+/, "");
    const inserted = [];
    for (const f of files) {
      const ext = (f.name.match(/\.([a-z0-9]+)$/i)?.[1] || (f.type.split("/")[1] || "jpg")).toLowerCase().replace("jpeg", "jpg");
      const id = "img_" + (++this.nextBlockUid);
      this.atts.push({ kind: "img", id, inline: true, blob: f, ext, url: URL.createObjectURL(f), name: f.name });
      inserted.push({ id: "bi_" + this.nextBlockUid, type: "img", attId: id });
    }
    const nextTextId = "b" + (++this.nextBlockUid);
    blk.text = before;
    this.blocks.splice(idx + 1, 0, ...inserted, { id: nextTextId, type: "text", text: after });
    this.activeBlockId = nextTextId;
    this.activeCaret = 0;
    this.renderBlocks(nextTextId, 0);
    this.renderAtts();
    this.update();
    this.box.classList.add("is-open");
  }
  serializeBlocks() {
    if (!this.hasInlineImages()) return this.ta?.value || "";
    const parts = [];
    for (const b of this.blocks) {
      if (b.type === "text") {
        if (b.text.trim()) parts.push(b.text.trim());
      } else {
        parts.push(`[[DS_IMG:${b.attId}]]`);
      }
    }
    return parts.join("\n\n");
  }
  setBackdate(ymdStr) {
    if (!ymdStr) {
      this.when = null;
      this.buji = false;
    } else {
      const [y, m, d] = ymdStr.split("-").map(Number);
      this.when = new Date(y, m - 1, d, 12, 0);
      this.buji = true;
      if (this.weather && this.weatherAuto) {
        this.weather = null;
        this.weatherAuto = false;
      }
    }
    const tp = this.q(".ds-timepop");
    if (tp) tp.hidden = true;
    this.renderQuickTags();
    this.renderMetaStrip();
    this.update();
  }
  renderMetaStrip() {
    const el = this.q(".ds-meta-strip");
    if (!el) return;
    const moodTxt = this.mood || "\u5FC3\u60C5";
    const wLabel = formatWeatherLabel(this.weather);
    const wTxt = this.weatherBusy ? "\u83B7\u53D6\u5929\u6C14\u4E2D\u2026" : wLabel || "\u5730\u70B9\u5929\u6C14";
    el.innerHTML = `<button type="button" class="ds-mchip${this.mood ? " is-set" : ""}${this.moodOpen ? " is-open" : ""}" data-a="mood"><span data-icon="smile"></span><span>${esc(moodTxt)}</span>${this.mood ? '<span class="ds-mchip-x" data-a="clearmood"><span data-icon="x"></span><span class="ds-sr-only">\u6E05\u9664\u5FC3\u60C5</span></span>' : ""}</button><button type="button" class="ds-mchip${wLabel ? " is-set" : ""}${this.weatherOpen ? " is-open" : ""}" data-a="weather"><span data-icon="cloud-sun"></span><span>${esc(wTxt)}</span>${wLabel ? '<span class="ds-mchip-x" data-a="clearweather"><span data-icon="x"></span><span class="ds-sr-only">\u6E05\u9664\u5929\u6C14</span></span>' : ""}</button>`;
    el.querySelectorAll("[data-icon]").forEach((ic) => icon(ic, ic.dataset.icon));
  }
  renderMoodPop() {
    const pop = this.q(".ds-moodpop");
    if (!pop) return;
    pop.hidden = !this.moodOpen;
    if (!this.moodOpen) {
      pop.innerHTML = "";
      return;
    }
    const isCustom = !!this.mood && !MOOD_PRESETS.includes(this.mood);
    pop.innerHTML = `<div class="ds-mood-grid">${MOOD_PRESETS.map((m) => `<button type="button" class="ds-mood-pill${this.mood === m ? " is-on" : ""}" data-a="pickmood" data-m="${esc(m)}">${esc(m)}</button>`).join("")}</div>
      <div class="ds-mood-custom"><input type="text" class="ds-mood-inp" maxlength="12" placeholder="\u81EA\u5B9A\u4E49\u5FC3\u60C5\uFF08\u6700\u591A 12 \u5B57\uFF09" value="${esc(isCustom ? this.mood : "")}"><button type="button" class="ds-asr-btn is-primary" data-a="applymood">\u786E\u5B9A</button>${this.mood ? '<button type="button" class="ds-asr-btn is-subtle" data-a="clearmood">\u6E05\u9664</button>' : ""}</div>`;
  }
  renderWeatherPop() {
    const pop = this.q(".ds-weatherpop");
    if (!pop) return;
    pop.hidden = !this.weatherOpen;
    if (!this.weatherOpen) {
      pop.innerHTML = "";
      return;
    }
    const curCity = this.weather?.city || "";
    const curCond = this.weather?.condition || "";
    const curTemp = Number.isFinite(this.weather?.temperature) ? String(Math.round(this.weather.temperature)) : "";
    const condOpts = ['<option value="">\u9009\u62E9\u5929\u6C14</option>', ...WEATHER_CONDITIONS.map((c) => `<option value="${esc(c)}"${curCond === c ? " selected" : ""}>${esc(c)}</option>`)].join("");
    const resHtml = this.weatherResults.length ? `<div class="ds-w-results">${this.weatherResults.map((p, i) => `<button type="button" class="ds-w-item" data-a="pickplace" data-pi="${i}"><b>${esc(p.label)}</b><span>${esc(p.detail || "")}</span></button>`).join("")}</div>` : "";
    pop.innerHTML = `<div class="ds-w-top">
        <button type="button" class="ds-asr-btn is-primary" data-a="autoweather"${this.weatherBusy ? " disabled" : ""}>${this.weatherBusy ? "\u5B9A\u4F4D\u4E2D\u2026" : this.buji ? "\u67E5\u8865\u8BB0\u65F6\u523B\u5929\u6C14" : "\u81EA\u52A8\u83B7\u53D6\u5F53\u524D\u5929\u6C14"}</button>
        ${this.weather ? '<button type="button" class="ds-asr-btn is-subtle" data-a="clearweather">\u79FB\u9664</button>' : ""}
      </div>
      <div class="ds-w-search">
        <input type="text" class="ds-w-q" placeholder="\u641C\u7D22\u57CE\u5E02\u6216\u533A\u57DF\uFF08\u5982 \u5F90\u5DDE / \u897F\u6E56\u533A\uFF09" value="${esc(this.weatherQuery)}">
        <button type="button" class="ds-asr-btn" data-a="searchplace"${this.weatherBusy ? " disabled" : ""}>\u641C\u7D22</button>
      </div>
      ${resHtml}
      <div class="ds-w-manual">
        <input type="text" class="ds-w-city" maxlength="60" placeholder="\u624B\u586B\u5730\u70B9" value="${esc(curCity)}">
        <select class="ds-w-cond">${condOpts}</select>
        <input type="number" class="ds-w-temp" min="-60" max="60" step="1" placeholder="\xB0C" value="${esc(curTemp)}">
        <button type="button" class="ds-asr-btn" data-a="applyweather">\u5E94\u7528</button>
      </div>`;
  }
  async autoFetchWeatherIfEnabled() {
    if (this.mode !== "new" || this.buji || this.weather || this.weatherBusy) return;
    const cfg = this.host.weatherConfig?.();
    const svc = this.host.weatherService?.();
    if (!cfg?.autoFetch || !svc) return;
    await this.fetchCurrentLocationWeather(true);
  }
  async fetchCurrentLocationWeather(silent = false) {
    const svc = this.host.weatherService?.();
    if (!svc || this.weatherBusy) return;
    const cfg = this.host.weatherConfig?.() || { locationMode: "city" };
    this.weatherBusy = true;
    this.renderMetaStrip();
    if (this.weatherOpen) this.renderWeatherPop();
    try {
      const pos = await svc.getCurrentCoarsePosition();
      const targetAt = this.when ? this.when.toISOString() : null;
      const snap = await svc.lookup(pos, { at: targetAt, locationMode: cfg.locationMode });
      this.weather = snap;
      this.weatherAuto = !this.buji;
      this.weatherOpen = false;
      this.weatherResults = [];
      this.renderMetaStrip();
      this.renderWeatherPop();
      this.update();
    } catch (err) {
      if (!silent) new import_obsidian.Notice(err?.message || "\u83B7\u53D6\u5929\u6C14\u5931\u8D25");
    } finally {
      this.weatherBusy = false;
      if (this.box?.isConnected) {
        this.renderMetaStrip();
        if (this.weatherOpen) this.renderWeatherPop();
      }
    }
  }
  async runPlaceSearch() {
    const svc = this.host.weatherService?.();
    if (!svc || this.weatherBusy) return;
    const q = (this.q(".ds-w-q")?.value || this.weatherQuery || "").trim();
    this.weatherQuery = q;
    if (!q) return;
    const cfg = this.host.weatherConfig?.() || { locationMode: "city" };
    this.weatherBusy = true;
    this.renderWeatherPop();
    try {
      this.weatherResults = await svc.searchPlaces(q, cfg.locationMode);
      if (!this.weatherResults.length) new import_obsidian.Notice("\u672A\u627E\u5230\u5339\u914D\u5730\u70B9\uFF0C\u53EF\u76F4\u63A5\u624B\u586B");
    } catch (err) {
      new import_obsidian.Notice(err?.message || "\u641C\u7D22\u5730\u70B9\u5931\u8D25");
    } finally {
      this.weatherBusy = false;
      if (this.box?.isConnected && this.weatherOpen) this.renderWeatherPop();
    }
  }
  async selectSearchedPlace(idx) {
    const place = this.weatherResults[idx];
    const svc = this.host.weatherService?.();
    if (!place || !svc || this.weatherBusy) return;
    const cfg = this.host.weatherConfig?.() || { locationMode: "city" };
    this.weatherBusy = true;
    this.renderMetaStrip();
    this.renderWeatherPop();
    try {
      const targetAt = this.when ? this.when.toISOString() : null;
      const snap = await svc.lookup(
        { latitude: place.latitude, longitude: place.longitude },
        { at: targetAt, locationMode: cfg.locationMode, cityOverride: place.label }
      );
      this.weather = snap;
      this.weatherAuto = false;
      this.weatherOpen = false;
      this.weatherResults = [];
      this.renderMetaStrip();
      this.renderWeatherPop();
      this.update();
    } catch {
      this.weather = normalizeWeather({ city: place.label, condition: "", temperature: null, manual: true });
      this.weatherAuto = false;
      this.weatherOpen = false;
      this.renderMetaStrip();
      this.renderWeatherPop();
      this.update();
      new import_obsidian.Notice("\u5DF2\u586B\u5165\u5730\u70B9\uFF0C\u5929\u6C14\u67E5\u8BE2\u6682\u65F6\u4E0D\u53EF\u7528");
    } finally {
      this.weatherBusy = false;
      if (this.box?.isConnected) {
        this.renderMetaStrip();
        if (this.weatherOpen) this.renderWeatherPop();
      }
    }
  }
  renderQuickTags() {
    const qel = this.q(".ds-qtags");
    if (!qel || (this.mode !== "new" && !this.sheet)) return;
    if (!this.tagsOpen) {
      qel.innerHTML = "";
      qel.hidden = true;
      return;
    }
    const top = this.host.tagCounts().slice(0, 8).map(([t]) => t);
    const merged = dedupe([...this.tags, ...top]);
    if (!merged.length) {
      qel.innerHTML = "";
      qel.hidden = true;
      return;
    }
    qel.hidden = false;
    qel.innerHTML = merged.map((t) => `<button type="button" class="ds-qtag${this.tags.includes(t) ? " is-on" : ""}" data-a="qtag" data-t="${esc(t)}">#${esc(t)}</button>`).join("");
  }
  dismissTools(keep = null) {
    let dismissed = false, fieldsChanged = false;
    const pendingTag = this.q(".ds-taginput")?.value || "";
    if (this.inline && this.subOpen && keep !== "sub") {
      this.subOpen = false;
      fieldsChanged = dismissed = true;
    }
    if ((this.inline || this.mode === "new" || this.sheet) && this.tagsOpen && keep !== "tags") {
      const tag = normTag(pendingTag);
      if (okTag(tag) && !this.tags.includes(tag)) this.tags.push(tag);
      this.tagsOpen = false;
      fieldsChanged = dismissed = true;
    }
    for (const [tool, selector] of [["tags", ".ds-tagpop"], ["time", ".ds-timepop"], ["pv", ".ds-preview"]]) {
      const panel = this.q(selector);
      if (tool !== keep && panel && !panel.hidden) {
        panel.hidden = true;
        dismissed = true;
      }
    }
    if (keep !== "mood" && this.moodOpen) {
      this.moodOpen = false;
      this.renderMoodPop();
      this.renderMetaStrip();
      dismissed = true;
    }
    if (keep !== "weather" && this.weatherOpen) {
      this.weatherOpen = false;
      this.renderWeatherPop();
      this.renderMetaStrip();
      dismissed = true;
    }
    if (keep !== "asr" && this.asrSetupOpen && this.host.asr?.()?.state?.status !== "downloading") {
      this.asrSetupOpen = false;
      this.renderAsrSlot();
      dismissed = true;
    }
    if (keep !== "pv") this.q('[data-a="pv"]')?.classList.remove("is-active");
    if (fieldsChanged) {
      this.renderFields();
      this.renderQuickTags();
      if (keep === "tags" && this.q(".ds-taginput")) this.q(".ds-taginput").value = pendingTag;
      this.update();
    }
    return dismissed;
  }
  empty() {
    const txt = this.hasInlineImages() ? this.serializeBlocks() : (this.ta?.value || "");
    return !txt.trim() && !this.tags.length && !this.atts.length && !this.sub.trim() && !this.mood && !this.weather;
  }
  bind() {
    const b = this.box;
    b.addEventListener("focusin", (e) => {
      b.classList.add("is-open");
      if (e.target.matches("textarea.ds-body")) {
        this.ta = e.target;
        this.activeBlockId = e.target.dataset.blockId || this.activeBlockId;
        this.activeCaret = e.target.selectionStart ?? e.target.value.length;
      }
    });
    ["keyup", "mouseup"].forEach((ev) => b.addEventListener(ev, (e) => {
      if (e.target.matches("textarea.ds-body")) {
        this.ta = e.target;
        this.activeBlockId = e.target.dataset.blockId || this.activeBlockId;
        this.activeCaret = e.target.selectionStart ?? e.target.value.length;
      }
    }));
    b.addEventListener("focusout", () => window.setTimeout(() => {
      if (this.mode === "new" && !b.contains(document.activeElement) && this.empty() && !this.rec && !this.dictation && !this.asrSetupOpen) b.classList.remove("is-open");
    }, 150));
    b.addEventListener("mousedown", (e) => {
      if (e.target.closest(".ds-tagpop button")) e.preventDefault();
    });
    b.addEventListener("input", (e) => {
      const t = e.target;
      if (t.matches("textarea.ds-body")) {
        this.ta = t;
        const blk = this.blocks.find((x) => x.id === t.dataset.blockId);
        if (blk) blk.text = t.value;
        this.activeBlockId = t.dataset.blockId || this.activeBlockId;
        this.activeCaret = t.selectionStart ?? t.value.length;
        this.autosize(t);
        this.scrollCaretIntoView(t, { align: "nearest" });
      }
      if (t.classList.contains("ds-taginput")) {
        if (/[\s,，]$/.test(t.value)) this.addTag(t.value);
        else this.tagAC();
      }
      if (t.classList.contains("ds-subinput")) this.sub = t.value;
      if (t.classList.contains("ds-when")) {
        this.when = t.value ? new Date(t.value) : null;
        if (this.when) {
          const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.host.dayStartHour());
          if (logicalDate(this.when, this.host.dayStartHour()) < todayLog) this.buji = true;
        }
      }
      this.update();
    });
    b.addEventListener("keydown", (e) => {
      const t = e.target;
      if (e.key === "Escape" && !e.isComposing) {
        const dismissed = this.dismissTools();
        if (dismissed || this.mode === "edit") {
          e.preventDefault();
          e.stopPropagation();
          if (dismissed) this.ta?.focus({ preventScroll: true });
          else this.host.cancel?.();
          return;
        }
      }
      const pop = this.q(".ds-tagpop");
      const items = pop && !pop.hidden ? [...pop.querySelectorAll("button")] : [];
      if (items.length && ["ArrowDown", "ArrowUp", "Enter", "Tab"].includes(e.key) && t.classList.contains("ds-taginput")) {
        const cur = items.findIndex((i) => i.classList.contains("is-on"));
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          items.forEach((i) => i.classList.remove("is-on"));
          items[(cur + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].classList.add("is-on");
          return;
        }
        if ((e.key === "Enter" || e.key === "Tab") && cur >= 0 && t.value) {
          e.preventDefault();
          this.addTag(items[cur].dataset.t);
          return;
        }
      }
      if (t.classList.contains("ds-taginput")) {
        if (e.key === "Enter" && !e.isComposing) {
          e.preventDefault();
          this.addTag(t.value);
        }
        if (e.key === "Backspace" && !t.value && this.tags.length) {
          this.tags.pop();
          this.renderFields(true);
          this.renderQuickTags();
          this.update();
        }
      }
      if (t.classList.contains("ds-subinput") && e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        this.dismissTools();
        this.ta?.focus();
      }
      if (t.classList.contains("ds-mood-inp") && e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        this.mood = normalizeMood(t.value);
        this.moodOpen = false;
        this.renderMoodPop();
        this.renderMetaStrip();
        this.update();
      }
      if (t.classList.contains("ds-w-q") && e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        void this.runPlaceSearch();
      }
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        void this.send();
      }
    });
    b.addEventListener("click", (e) => {
      const t = e.target.closest("[data-a]");
      if (!t) {
        if (e.target.classList?.contains("ds-blocks")) {
          const tas = [...b.querySelectorAll("textarea.ds-body")];
          const last = tas[tas.length - 1] || this.ta;
          if (last) {
            last.focus({ preventScroll: true });
            const end = last.value.length;
            last.setSelectionRange?.(end, end);
            this.scrollCaretIntoView(last, { align: "nearest" });
          }
        }
        return;
      }
      const a = t.dataset.a;
      if (a === "sub") {
        if (this.inline && this.subOpen) {
          this.dismissTools();
          this.ta?.focus({ preventScroll: true });
        } else {
          this.dismissTools("sub");
          this.subOpen = !this.subOpen || !!this.sub;
          this.renderFields();
          this.q(".ds-subinput")?.focus();
        }
      }
      if (a === "tags") {
        if ((this.inline || this.mode === "new") && this.tagsOpen) {
          this.dismissTools();
          this.ta?.focus({ preventScroll: true });
        } else {
          this.dismissTools("tags");
          this.tagsOpen = true;
          this.renderFields();
          this.renderQuickTags();
          this.q(".ds-taginput")?.focus();
          this.tagAC();
        }
      }
      if (a === "qtag") {
        const tag = t.dataset.t;
        if (this.tags.includes(tag)) this.tags = this.tags.filter((x) => x !== tag);
        else this.tags.push(tag);
        this.renderFields();
        this.renderQuickTags();
        this.update();
      }
      if (a === "closefield") {
        if (t.dataset.f === "sub") {
          this.sub = "";
          this.subOpen = false;
        } else {
          this.tagsOpen = false;
          this.tags = [];
        }
        this.renderFields();
        this.renderQuickTags();
        this.update();
        this.ta?.focus();
      }
      if (a === "rmtag") {
        this.tags = this.tags.filter((x) => x !== t.dataset.t);
        this.renderFields(true);
        this.renderQuickTags();
        this.update();
      }
      if (a === "pick") {
        this.addTag(t.dataset.t);
      }
      if (a === "rmatt") {
        const idx = +t.dataset.i;
        const [x] = this.atts.splice(idx, 1);
        if (x) {
          URL.revokeObjectURL(x.url);
          if (x.id) {
            this.blocks = this.blocks.filter((blk) => blk.attId !== x.id);
            this.normalizeBlocks();
            this.renderBlocks();
          }
        }
        this.renderAtts();
        this.update();
      }
      if (a === "rmimgblock") {
        const bid = t.dataset.bid;
        const blk = this.blocks.find((x) => x.id === bid);
        if (blk?.attId) {
          const idx = this.atts.findIndex((x) => x.id === blk.attId);
          if (idx >= 0) {
            URL.revokeObjectURL(this.atts[idx].url);
            this.atts.splice(idx, 1);
          }
        }
        this.blocks = this.blocks.filter((x) => x.id !== bid);
        this.normalizeBlocks();
        this.renderBlocks();
        this.renderAtts();
        this.update();
      }
      if (a === "img") this.q(".ds-fileinput").click();
      if (a === "rec") void this.toggleRec();
      if (a === "asr-download") void this.startAsrDownload();
      if (a === "asr-cancel-dl") {
        this.asrAutoStart = false;
        this.host.asr?.()?.cancelDownload();
      }
      if (a === "asr-close-setup") {
        this.asrAutoStart = false;
        this.asrSetupOpen = false;
        this.renderAsrSlot();
      }
      if (a === "asr-pause") this.toggleDictationPause();
      if (a === "asr-done") void this.stopRec(false);
      if (a === "asr-cancel") void this.stopRec(true);
      if (a === "mood") {
        this.dismissTools("mood");
        this.moodOpen = !this.moodOpen;
        this.renderMoodPop();
        this.renderMetaStrip();
      }
      if (a === "pickmood") {
        const m = normalizeMood(t.dataset.m || "");
        this.mood = this.mood === m ? "" : m;
        this.moodOpen = false;
        this.renderMoodPop();
        this.renderMetaStrip();
        this.update();
      }
      if (a === "applymood") {
        this.mood = normalizeMood(this.q(".ds-mood-inp")?.value || "");
        this.moodOpen = false;
        this.renderMoodPop();
        this.renderMetaStrip();
        this.update();
      }
      if (a === "clearmood") {
        e.stopPropagation();
        this.mood = "";
        this.moodOpen = false;
        this.renderMoodPop();
        this.renderMetaStrip();
        this.update();
      }
      if (a === "weather") {
        this.dismissTools("weather");
        this.weatherOpen = !this.weatherOpen;
        this.renderWeatherPop();
        this.renderMetaStrip();
      }
      if (a === "autoweather") void this.fetchCurrentLocationWeather(false);
      if (a === "searchplace") void this.runPlaceSearch();
      if (a === "pickplace") void this.selectSearchedPlace(Number(t.dataset.pi));
      if (a === "applyweather") {
        const city = this.q(".ds-w-city")?.value || "";
        const cond = this.q(".ds-w-cond")?.value || "";
        const tempRaw = this.q(".ds-w-temp")?.value;
        this.weather = normalizeWeather({ city, condition: cond, temperature: tempRaw === "" ? null : Number(tempRaw), manual: true });
        this.weatherAuto = false;
        this.weatherOpen = false;
        this.renderWeatherPop();
        this.renderMetaStrip();
        this.update();
      }
      if (a === "clearweather") {
        e.stopPropagation();
        this.weather = null;
        this.weatherAuto = false;
        this.weatherOpen = false;
        this.renderWeatherPop();
        this.renderMetaStrip();
        this.update();
      }
      if (a === "time") {
        this.dismissTools("time");
        const p = this.q(".ds-timepop");
        if (!p) return;
        p.hidden = !p.hidden;
        if (!p.hidden) this.syncTimeInput();
      }
      if (a === "now") {
        this.when = null;
        this.buji = false;
        const p = this.q(".ds-timepop");
        if (p) p.hidden = true;
        this.update();
      }
      if (a === "preset-yest" || a === "preset-prev2") {
        const d = parseYmd(logicalDate(/* @__PURE__ */ new Date(), this.host.dayStartHour()));
        d.setDate(d.getDate() - (a === "preset-yest" ? 1 : 2));
        d.setHours(12, 0, 0, 0);
        this.when = d;
        this.buji = true;
        this.syncTimeInput();
        this.update();
      }
      if (a === "togglebuji") {
        this.buji = !this.buji;
        this.update();
      }
      if (a === "pv") {
        this.dismissTools("pv");
        const p = this.q(".ds-preview");
        p.hidden = !p.hidden;
        t.classList.toggle("is-active", !p.hidden);
        this.update();
      }
      if (a === "close") this.host.close?.();
      if (a === "cancel") this.host.cancel?.();
      if (a === "send") void this.send();
    });
    this.q(".ds-fileinput").addEventListener("change", (ev) => {
      const inp = ev.target;
      const files = Array.from(inp.files || []);
      inp.value = "";
      this.insertInlineImages(files);
    });
  }
  syncTimeInput() {
    const w = this.q(".ds-when");
    if (!w) return;
    const d = new Date((this.when || /* @__PURE__ */ new Date()).getTime());
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    w.value = d.toISOString().slice(0, 16);
  }
  autosize(only = null) {
    const wrap = this.q?.(".ds-blocks");
    const prevScrollTop = wrap ? wrap.scrollTop : 0;
    const list = only ? [only] : [...(this.box?.querySelectorAll("textarea.ds-body") || [])];
    for (const ta of list) {
      ta.style.height = "auto";
      const minH = ta.classList.contains("is-solo") && (this.mode === "new" || this.sheet) ? 130 : 34;
      ta.style.height = Math.max(ta.scrollHeight, minH) + "px";
    }
    if (wrap && prevScrollTop > 0) wrap.scrollTop = prevScrollTop;
  }
  measureCaretY(ta, pos) {
    const doc = ta?.ownerDocument;
    const win = doc?.defaultView;
    const text = ta?.value || "";
    const idx = Math.max(0, Math.min(pos ?? ta?.selectionEnd ?? text.length, text.length));
    const fallbackH = 28;
    if (!doc?.body || !win?.getComputedStyle || !ta.clientWidth) {
      const ratio = text.length ? idx / text.length : 1;
      const totalH = ta.scrollHeight || fallbackH;
      return { top: Math.max(0, Math.round(totalH * ratio) - fallbackH), height: fallbackH };
    }
    const cs = win.getComputedStyle(ta);
    const mirror = doc.createElement("div");
    mirror.style.position = "fixed";
    mirror.style.top = "-9999px";
    mirror.style.left = "-9999px";
    mirror.style.visibility = "hidden";
    mirror.style.pointerEvents = "none";
    mirror.style.whiteSpace = "pre-wrap";
    mirror.style.wordWrap = "break-word";
    mirror.style.overflowWrap = cs.overflowWrap || "break-word";
    mirror.style.boxSizing = cs.boxSizing || "border-box";
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.font = cs.font || "";
    mirror.style.fontFamily = cs.fontFamily || "";
    mirror.style.fontSize = cs.fontSize || "";
    mirror.style.fontWeight = cs.fontWeight || "";
    mirror.style.lineHeight = cs.lineHeight || "";
    mirror.style.letterSpacing = cs.letterSpacing || "";
    mirror.style.padding = cs.padding || "0";
    mirror.style.border = cs.border || "0";
    mirror.textContent = text.slice(0, idx);
    const marker = doc.createElement("span");
    marker.textContent = "\u200b";
    mirror.appendChild(marker);
    doc.body.appendChild(mirror);
    const lineH = parseFloat(cs.lineHeight) || fallbackH;
    const top = marker.offsetTop || 0;
    const height = marker.offsetHeight || lineH;
    mirror.remove();
    return { top, height };
  }
  scrollCaretIntoView(ta = this.ta, opts = {}) {
    const wrap = this.q?.(".ds-blocks");
    if (!wrap || !ta) return false;
    const viewH = wrap.clientHeight || 0;
    const maxScroll = Math.max(0, (wrap.scrollHeight || 0) - viewH);
    if (viewH <= 0 || maxScroll <= 0) return false;
    const align = opts.align || "nearest";
    const pos = opts.pos ?? ta.selectionEnd ?? ta.value.length;
    if (align === "end" && pos >= (ta.value?.length || 0)) {
      wrap.scrollTop = maxScroll;
      return true;
    }
    const caret = this.measureCaretY(ta, pos);
    const taRect = ta.getBoundingClientRect?.();
    const wrapRect = wrap.getBoundingClientRect?.();
    const taOffsetInWrap = taRect && wrapRect ? (taRect.top - wrapRect.top) + wrap.scrollTop : 0;
    const caretY = taOffsetInWrap + caret.top;
    const caretBottom = caretY + caret.height;
    const viewTop = wrap.scrollTop;
    const viewBottom = viewTop + viewH;
    const padTop = Math.min(36, Math.round(viewH * 0.16));
    const padBottom = Math.min(48, Math.round(viewH * 0.22));
    let nextTop = null;
    if (align === "end") {
      nextTop = caretBottom - viewH + padBottom;
    } else if (align === "center") {
      if (caretY < viewTop + padTop || caretBottom > viewBottom - padBottom) {
        nextTop = caretY - Math.round(viewH * 0.45);
      }
    } else {
      if (caretY < viewTop + padTop) nextTop = caretY - padTop;
      else if (caretBottom > viewBottom - padBottom) nextTop = caretBottom - viewH + padBottom;
    }
    if (nextTop === null) return false;
    const clamped = Math.max(0, Math.min(maxScroll, Math.round(nextTop)));
    if (Math.abs(clamped - wrap.scrollTop) > 1) {
      wrap.scrollTop = clamped;
      return true;
    }
    return false;
  }
  /* ---- 副标题 / 标签字段（点图标才出现） ---- */
  renderFields(keepFocus = false) {
    const f = this.q(".ds-fields");
    let h = "";
    if (this.subOpen || this.sub && !this.inline) h += `<span class="ds-fld ds-fld-sub"><span class="ds-lbl" data-icon="heading"></span><input class="ds-subinput" placeholder="\u526F\u6807\u9898" value="${esc(this.sub)}"><button type="button" class="ds-x" data-a="closefield" data-f="sub"><span data-icon="x"></span><span class="ds-sr-only">\u53BB\u6389\u526F\u6807\u9898</span></button></span>`;
    if (this.tagsOpen || this.tags.length && !this.inline && this.mode === "edit" && !this.sheet) h += `<span class="ds-fld ds-fld-tags"><span class="ds-lbl" data-icon="hash"></span>${this.tags.map((t) => `<span class="ds-tchip">#${esc(t)}<button type="button" data-a="rmtag" data-t="${esc(t)}"><span data-icon="x"></span><span class="ds-sr-only">\u79FB\u9664</span></button></span>`).join("")}<input class="ds-taginput" placeholder="${this.tags.length ? "" : "\u8F93\u5165\u65B0\u6807\u7B7E"}" autocomplete="off" enterkeyhint="done"></span><div class="ds-pop ds-tagpop" hidden></div>`;
    else if ((this.mode === "new" || this.sheet) && this.tags.length) h += `<div class="ds-picked-tags">${this.tags.map((t) => `<span class="ds-tchip">#${esc(t)}<button type="button" data-a="rmtag" data-t="${esc(t)}"><span data-icon="x"></span><span class="ds-sr-only">\u79FB\u9664</span></button></span>`).join("")}</div>`;
    f.innerHTML = h;
    f.querySelectorAll("[data-icon]").forEach((b) => icon(b, b.dataset.icon));
    this.q("[data-a=sub]")?.classList.toggle("is-active", !!(this.subOpen || this.sub && !this.inline));
    this.q("[data-a=tags]")?.classList.toggle("is-active", !!(this.tagsOpen || this.tags.length && !this.inline));
    this.q("[data-a=sub]")?.setAttribute("aria-expanded", String(!!this.subOpen));
    this.q("[data-a=tags]")?.setAttribute("aria-expanded", String(!!this.tagsOpen));
    if (keepFocus) this.q(".ds-taginput")?.focus();
  }
  tagAC() {
    const inp = this.q(".ds-taginput"), pop = this.q(".ds-tagpop");
    if (!inp || !pop) return;
    const q = normTag(inp.value).toLowerCase();
    if ((this.mode === "new" || this.sheet) && !q) {
      pop.hidden = true;
      return;
    }
    const all = this.host.tagCounts();
    const items = all.filter(([t]) => !this.tags.includes(t) && (!q || t.toLowerCase().includes(q))).slice(0, 6);
    let h = `<div class="ds-ph">${q ? "\u6807\u7B7E" : "\u5E38\u7528\u6807\u7B7E"}</div>` + items.map(([t, n], i) => `<button type="button" class="${i === 0 ? "is-on" : ""}" data-a="pick" data-t="${esc(t)}">#${esc(t)}<i>${n}</i></button>`).join("");
    const nq = normTag(inp.value);
    if (nq && okTag(nq) && !all.some(([t]) => t === nq)) h += `<button type="button" class="${items.length ? "" : "is-on"}" data-a="pick" data-t="${esc(nq)}">\u65B0\u5EFA #${esc(nq)}</button>`;
    if (!items.length && !nq) {
      pop.hidden = true;
      return;
    }
    pop.innerHTML = h;
    pop.hidden = false;
  }
  addTag(raw) {
    const t = normTag(raw);
    if (okTag(t) && !this.tags.includes(t)) this.tags.push(t);
    this.tagsOpen = true;
    this.renderFields(true);
    this.renderQuickTags();
    const p = this.q(".ds-tagpop");
    if (p) p.hidden = true;
    this.update();
  }
  /* ---- 附件（非行内附件，如语音条） ---- */
  renderAtts() {
    const el = this.q(".ds-att");
    const nonInline = this.atts.map((a, i) => ({ a, i })).filter(({ a }) => !a.inline);
    el.innerHTML = nonInline.map(({ a, i }) => a.kind === "img" ? `<span class="ds-a ds-a-img"><img alt="" src="${a.url}"><button type="button" class="ds-ax" data-a="rmatt" data-i="${i}"><span data-icon="x"></span><span class="ds-sr-only">\u79FB\u9664</span></button></span>` : `<span class="ds-a ds-a-voice"><audio src="${a.url}" preload="metadata"></audio><button type="button" class="ds-aplay"><span data-icon="play"></span><span class="ds-sr-only">\u8BD5\u542C</span></button>\u8BED\u97F3 ${fmtDur(a.dur || 0)}<button type="button" class="ds-ax" data-a="rmatt" data-i="${i}"><span data-icon="x"></span><span class="ds-sr-only">\u79FB\u9664</span></button></span>`).join("");
    el.querySelectorAll("[data-icon]").forEach((b) => icon(b, b.dataset.icon));
    el.querySelectorAll(".ds-aplay").forEach((btn) => btn.addEventListener("click", () => {
      const au = btn.parentElement.querySelector("audio");
      const ic = btn.querySelector("[data-icon]") || btn;
      if (au.paused) {
        void au.play();
        icon(ic, "pause");
        au.onended = () => icon(ic, "play");
      } else {
        au.pause();
        icon(ic, "play");
      }
    }));
  }
  isDictating() {
    return !!this.dictation;
  }
  ensureAsrSubscribed() {
    if (this.asrUnsub) return;
    const asr = this.host.asr?.();
    if (!asr?.subscribe) return;
    this.asrUnsub = asr.subscribe((st) => {
      if (!this.box?.isConnected) return;
      if (this.asrAutoStart && st.status === "ready") {
        this.asrAutoStart = false;
        this.asrSetupOpen = false;
        this.renderAsrSlot();
        new import_obsidian.Notice("\u79BB\u7EBF\u8BED\u97F3\u6A21\u578B\u5DF2\u5C31\u7EEA\uFF0C\u5F00\u59CB\u542C\u5199");
        void this.startDictation(asr);
        return;
      }
      if (this.asrAutoStart && (st.status === "error" || st.status === "not_downloaded")) {
        this.asrAutoStart = false;
      }
      if (this.asrSetupOpen || this.dictation) this.renderAsrSlot();
    });
  }
  async startAsrDownload() {
    const asr = this.host.asr?.();
    if (!asr) return;
    this.ensureAsrSubscribed();
    this.asrSetupOpen = true;
    this.asrAutoStart = true;
    this.renderAsrSlot();
    await asr.downloadModels();
  }
  dictationElapsedSec() {
    const d = this.dictation;
    if (!d) return 0;
    const extra = d.phase === "listening" && d.t0 ? Math.max(0, Date.now() - d.t0) : 0;
    return (d.accMs + extra) / 1e3;
  }
  updateRecButton() {
    const btn = this.q("[data-a=rec]");
    if (!btn) return;
    const isSheet = this.mode === "new" || this.sheet;
    const d = this.dictation;
    if (d) {
      btn.classList.add("is-rec");
      btn.classList.toggle("is-paused", d.phase === "paused");
      const label = d.phase === "preparing" ? "\u51C6\u5907\u4E2D" : d.phase === "finalizing" ? "\u6574\u7406\u4E2D" : fmtDur(this.dictationElapsedSec());
      btn.innerHTML = `<span class="ds-dot"></span><span class="ds-rt">${esc(label)}</span><span class="ds-stop" data-icon="square"></span>`;
      icon(btn.querySelector(".ds-stop"), "square");
    } else {
      btn.classList.remove("is-rec", "is-paused");
      btn.innerHTML = `<span data-icon="mic"></span>${isSheet ? '<span class="ds-ib-txt">\u8BED\u97F3</span>' : '<span class="ds-sr-only">\u8BED\u97F3\u8F6C\u6587\u5B57</span>'}`;
      icon(btn.querySelector("[data-icon]"), "mic");
    }
  }
  renderAsrSlot() {
    const slot = this.q(".ds-asr-slot");
    if (!slot) return;
    const d = this.dictation;
    if (d) {
      slot.hidden = false;
      const lvl = d.phase === "listening" ? Math.max(0.12, Math.min(1, d.level || 0.12)) : 0.12;
      const h1 = Math.round(5 + lvl * 9);
      const h2 = Math.round(6 + lvl * 12);
      const h3 = Math.round(4 + lvl * 8);
      const statusTxt = d.phase === "preparing"
        ? "\u6B63\u5728\u52A0\u8F7D\u79BB\u7EBF\u6A21\u578B\u2026"
        : d.phase === "finalizing"
        ? "\u6B63\u5728\u6574\u7406\u5206\u6BB5\u2026"
        : d.phase === "paused"
        ? `\u5DF2\u6682\u505C \xB7 ${fmtDur(this.dictationElapsedSec())}`
        : `\u79BB\u7EBF\u542C\u5199\u4E2D \xB7 ${fmtDur(this.dictationElapsedSec())}`;
      const disabled = d.phase === "preparing" || d.phase === "finalizing";
      slot.innerHTML = `<div class="ds-asr-bar${d.phase === "paused" ? " is-paused" : ""}${d.phase === "finalizing" ? " is-finalizing" : ""}">
        <span class="ds-asr-meter" aria-hidden="true"><i style="height:${h1}px"></i><i style="height:${h2}px"></i><i style="height:${h3}px"></i></span>
        <span class="ds-asr-status">${esc(d.warn || statusTxt)}</span>
        <span class="ds-sp"></span>
        <button type="button" class="ds-asr-btn" data-a="asr-pause"${disabled ? " disabled" : ""}>${d.phase === "paused" ? "\u7EE7\u7EED" : "\u6682\u505C"}</button>
        <button type="button" class="ds-asr-btn is-primary" data-a="asr-done"${d.phase === "finalizing" ? " disabled" : ""}>\u5B8C\u6210</button>
        <button type="button" class="ds-asr-btn is-subtle" data-a="asr-cancel"${d.phase === "finalizing" ? " disabled" : ""}>\u53D6\u6D88</button>
      </div>`;
      return;
    }
    if (!this.asrSetupOpen) {
      slot.hidden = true;
      slot.innerHTML = "";
      return;
    }
    const asr = this.host.asr?.();
    const st = asr?.state || { status: "not_downloaded", progress: 0, stage: "", error: "" };
    slot.hidden = false;
    if (st.status === "downloading") {
      const pct = Math.max(0, Math.min(100, Math.round((st.progress || 0) * 100)));
      slot.innerHTML = `<div class="ds-asr-setup">
        <div class="ds-asr-setup-row">
          <span class="ds-asr-setup-txt">${esc(st.stage || "\u6B63\u5728\u4E0B\u8F7D\u79BB\u7EBF\u8BED\u97F3\u6A21\u578B\u2026")}</span>
          <button type="button" class="ds-asr-btn is-subtle" data-a="asr-cancel-dl">\u53D6\u6D88</button>
        </div>
        <div class="ds-asr-prog"><i style="width:${pct}%"></i></div>
      </div>`;
      return;
    }
    const errHtml = st.status === "error" && st.error ? `<div class="ds-asr-err">${esc(st.error)}</div>` : "";
    slot.innerHTML = `<div class="ds-asr-setup">
      <div class="ds-asr-setup-row">
        <span class="ds-asr-setup-txt">\u9996\u6B21\u4F7F\u7528\u9700\u4E0B\u8F7D TinyASR \u79BB\u7EBF\u4E2D\u6587\u6A21\u578B\uFF08\u7EA6 40 MB\uFF0C\u4EC5\u5B58\u672C\u673A\u7F13\u5B58\u4E0D\u540C\u6B65\uFF09</span>
        <button type="button" class="ds-asr-btn is-primary" data-a="asr-download">\u7ACB\u5373\u4E0B\u8F7D</button>
        <button type="button" class="ds-asr-btn is-subtle" data-a="asr-close-setup">\u5173\u95ED</button>
      </div>
      ${errHtml}
    </div>`;
  }
  applyDictationSnapshot(d, snap, isFinal) {
    if (!d || !this.box?.isConnected) return;
    const blk = this.blocks.find((x) => x.id === d.blockId && x.type === "text") || this.blocks.find((x) => x.type === "text");
    if (!blk) return;
    const ta = this.box.querySelector(`textarea.ds-body[data-block-id="${blk.id}"]`) || this.ta;
    const currentText = ta ? ta.value : blk.text;
    const { text, changed } = d.sync.apply(snap, currentText, isFinal);
    if (!changed) return;
    blk.text = text;
    if (ta) {
      ta.value = text;
      this.ta = ta;
      this.activeBlockId = blk.id;
      this.activeCaret = text.length;
      this.autosize(ta);
      this.scrollCaretIntoView(ta, { align: "nearest", pos: text.length });
    }
    this.update();
  }
  async startDictation(asr) {
    if (this.dictation) return;
    this.ensureAsrSubscribed();
    this.box.classList.add("is-open");
    const targetBlk = this.blocks.find((x) => x.id === this.activeBlockId && x.type === "text") || this.blocks.find((x) => x.type === "text");
    if (!targetBlk) return;
    const ta = this.box.querySelector(`textarea.ds-body[data-block-id="${targetBlk.id}"]`) || this.ta;
    if (ta) targetBlk.text = ta.value;
    const sync = new InlineDictationTextSync();
    sync.begin(targetBlk.text);
    const mic = new TinyASRMicCapture();
    const pendingChunks = [];
    const d = {
      phase: "preparing",
      sessionId: 0,
      mic,
      sync,
      blockId: targetBlk.id,
      t0: 0,
      accMs: 0,
      timer: 0,
      level: 0.12,
      warn: "",
      aborted: false
    };
    this.dictation = d;
    this.asrSetupOpen = false;
    this.updateRecButton();
    this.renderAsrSlot();
    this.update();
    try {
      await mic.start({
        onChunk: (pcm) => {
          if (d.aborted || this.dictation !== d) return;
          if (d.sessionId) asr.pushAudio(d.sessionId, pcm);
          else if (pendingChunks.length < 200) pendingChunks.push(pcm);
        },
        onLevel: (lvl) => {
          if (d.aborted || this.dictation !== d) return;
          d.level = d.level * 0.55 + lvl * 0.45;
          const meter = this.q(".ds-asr-meter");
          if (meter && d.phase === "listening") {
            const bars = meter.querySelectorAll("i");
            if (bars[0]) bars[0].style.height = `${Math.round(5 + d.level * 9)}px`;
            if (bars[1]) bars[1].style.height = `${Math.round(6 + d.level * 12)}px`;
            if (bars[2]) bars[2].style.height = `${Math.round(4 + d.level * 8)}px`;
          }
        },
        onWarn: (msg) => {
          if (d.aborted || this.dictation !== d) return;
          d.warn = msg;
          this.renderAsrSlot();
        }
      });
      if (d.aborted || this.dictation !== d) {
        mic.stop();
        return;
      }
      const lang = this.host.asrLanguage?.() || "zh";
      const sessionId = await asr.startSession({
        lang,
        onSnapshot: (snap, isFinal) => {
          if (d.aborted) return;
          this.applyDictationSnapshot(d, snap, isFinal);
        },
        onError: (msg) => {
          if (this.dictation !== d) return;
          new import_obsidian.Notice(`\u79BB\u7EBF\u8BED\u97F3\u8BC6\u522B\u5F02\u5E38\uFF1A${msg}`);
          void this.stopRec(true);
        }
      });
      if (d.aborted || this.dictation !== d) {
        mic.stop();
        asr.cancelSession(sessionId);
        return;
      }
      d.sessionId = sessionId;
      d.phase = "listening";
      d.t0 = Date.now();
      for (const chunk of pendingChunks.splice(0)) asr.pushAudio(sessionId, chunk);
      d.timer = window.setInterval(() => {
        if (this.dictation !== d || d.phase !== "listening") return;
        const tStr = fmtDur(this.dictationElapsedSec());
        const rt = this.q("[data-a=rec] .ds-rt");
        if (rt) rt.textContent = tStr;
        const stEl = this.q(".ds-asr-status");
        if (stEl && !d.warn) stEl.textContent = `\u79BB\u7EBF\u542C\u5199\u4E2D \xB7 ${tStr}`;
      }, 500);
      this.updateRecButton();
      this.renderAsrSlot();
    } catch (err) {
      d.aborted = true;
      window.clearInterval(d.timer);
      mic.stop();
      if (d.sessionId) asr.cancelSession(d.sessionId);
      if (this.dictation === d) this.dictation = null;
      this.updateRecButton();
      this.renderAsrSlot();
      this.update();
      new import_obsidian.Notice(err?.message || "\u65E0\u6CD5\u542F\u52A8\u79BB\u7EBF\u8BED\u97F3\u8F6C\u6587\u5B57");
    }
  }
  toggleDictationPause() {
    const d = this.dictation;
    if (!d || d.phase === "preparing" || d.phase === "finalizing") return;
    if (d.phase === "listening") {
      if (d.t0) d.accMs += Math.max(0, Date.now() - d.t0);
      d.t0 = 0;
      d.phase = "paused";
      d.mic.setPaused(true);
    } else if (d.phase === "paused") {
      d.t0 = Date.now();
      d.phase = "listening";
      d.mic.setPaused(false);
    }
    this.updateRecButton();
    this.renderAsrSlot();
  }
  async toggleRec() {
    if (this.dictation) {
      if (this.dictation.phase === "finalizing") return;
      await this.stopRec(false);
      return;
    }
    const asr = this.host.asr?.();
    if (!asr) {
      new import_obsidian.Notice("\u79BB\u7EBF\u8BED\u97F3\u5F15\u64CE\u672A\u521D\u59CB\u5316");
      return;
    }
    this.ensureAsrSubscribed();
    const st = await asr.refreshState();
    if (st.status !== "ready") {
      this.asrSetupOpen = true;
      this.box.classList.add("is-open");
      this.renderAsrSlot();
      return;
    }
    await this.startDictation(asr);
  }
  async stopRec(discard) {
    const d = this.dictation;
    if (!d) return;
    const asr = this.host.asr?.();
    window.clearInterval(d.timer);
    d.timer = 0;
    if (d.phase === "listening" && d.t0) {
      d.accMs += Math.max(0, Date.now() - d.t0);
      d.t0 = 0;
    }
    d.mic.stop();
    if (discard || !d.sessionId) {
      d.aborted = true;
      if (d.sessionId) asr?.cancelSession(d.sessionId);
      if (this.dictation === d) this.dictation = null;
      this.updateRecButton();
      this.renderAsrSlot();
      this.update();
      return;
    }
    d.phase = "finalizing";
    this.updateRecButton();
    this.renderAsrSlot();
    try {
      await asr?.finishSession(d.sessionId);
    } catch (err) {
      new import_obsidian.Notice(`\u6574\u7406\u8BED\u97F3\u5931\u8D25\uFF1A${err?.message || err}`);
    } finally {
      if (this.dictation === d) this.dictation = null;
      if (this.box?.isConnected) {
        this.updateRecButton();
        this.renderAsrSlot();
        this.update();
      }
    }
  }
  /* ---- 状态 ---- */
  state() {
    let body = (this.hasInlineImages() ? this.serializeBlocks() : (this.ta?.value || "")).replace(/\s+$/, "");
    const lines = body.split("\n");
    const tags = [...this.tags];
    while (lines.length && isTagLine(lines[lines.length - 1])) {
      for (const t of lines.pop().match(/#[^\s#]+/g) || []) {
        const n = normTag(t);
        if (okTag(n) && !tags.includes(n)) tags.push(n);
      }
      while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    }
    body = lines.join("\n");
    const pending = normTag(this.q(".ds-taginput")?.value || "");
    if (okTag(pending) && !tags.includes(pending)) tags.push(pending);
    let sub = this.sub.trim();
    if (this.mode === "new" && this.buji && !/补记/.test(sub)) {
      sub = sub ? `\u8865\u8BB0 \xB7 ${sub}` : "\u8865\u8BB0";
    }
    return { body, sub, tags, mood: this.mood, weather: this.weather, when: this.when, buji: this.mode === "new" && !!this.buji, atts: this.atts };
  }
  editSignature() {
    const state = this.state();
    return JSON.stringify({
      body: state.body,
      sub: state.sub,
      tags: state.tags,
      mood: state.mood || "",
      weather: formatWeatherLabel(state.weather),
      atts: state.atts.map((attachment) => ({ kind: attachment.kind, ext: attachment.ext, url: attachment.url }))
    });
  }
  isDirty() {
    return this.mode === "edit" && (this.editSignature() !== this.initialEditState || !!this.dictation || !!this.rec);
  }
  exportDraft() {
    const body = (this.hasInlineImages()
      ? this.blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n\n")
      : (this.ta?.value || "")).replace(/\s+$/, "");
    const sub = this.sub.trim();
    const tags = [...this.tags];
    const mood = normalizeMood(this.mood);
    const weather = normalizeWeather(this.weather);
    if (!body && !sub && !tags.length && !mood && !weather && !this.buji && !this.when) return null;
    return { body, sub, tags, mood, weather, when: this.when ? this.when.toISOString() : null, buji: !!this.buji };
  }
  restoreDraft(draft) {
    if (!draft || typeof draft !== "object") return false;
    const body = typeof draft.body === "string" ? draft.body : "";
    const sub = typeof draft.sub === "string" ? draft.sub : "";
    const tags = Array.isArray(draft.tags) ? dedupe(draft.tags.map(normTag).filter(okTag)) : [];
    const mood = normalizeMood(draft.mood || "");
    const weather = normalizeWeather(draft.weather || null);
    const when = draft.when ? new Date(draft.when) : null;
    const validWhen = when && !isNaN(when.getTime()) ? when : null;
    const buji = !!draft.buji;
    if (!body && !sub && !tags.length && !mood && !weather && !validWhen && !buji) return false;
    this.blocks = [{ id: "b" + (++this.nextBlockUid), type: "text", text: body }];
    this.activeBlockId = this.blocks[0].id;
    this.activeCaret = body.length;
    this.sub = sub;
    this.subOpen = !!sub;
    this.tags = tags;
    this.tagsOpen = false;
    this.mood = mood;
    this.weather = weather;
    this.weatherAuto = false;
    this.when = validWhen;
    this.buji = buji;
    this.renderBlocks();
    this.renderFields();
    this.renderQuickTags();
    this.renderMetaStrip();
    this.autosize();
    this.update();
    return true;
  }
  update() {
    const now = /* @__PURE__ */ new Date();
    const st = this.state(), w = st.when || now, hour = this.host.dayStartHour();
    this.host.onChange?.(st);
    const date = logicalDate(w, hour), actualDate = ymd(w), today = ymd(now), todayLog = logicalDate(now, hour);
    const y = parseYmd(today);
    y.setDate(y.getDate() - 1);
    const yLog = parseYmd(todayLog);
    yLog.setDate(yLog.getDate() - 1);
    const late = w.getHours() < hour;
    const dayTxt = actualDate === today ? "\u4ECA\u5929" : actualDate === ymd(y) ? "\u6628\u5929" : recordDateLabel(actualDate, date);
    const bujiDayTxt = date === todayLog ? "\u4ECA\u5929" : date === ymd(yLog) ? "\u6628\u5929" : recordDateLabel(date, todayLog);
    const meta = this.q(".ds-meta");
    if (meta && this.mode === "new") {
      const txt = this.buji
        ? `\u8865\u8BB0 \xB7 ${bujiDayTxt}`
        : late ? `${recordDateLabel(actualDate, date)} ${hm(w)}` : `${dayTxt} ${hm(w)}`;
      meta.innerHTML = `<span data-icon="clock"></span><span>${esc(txt)}</span><span data-icon="chevron-down"></span>`;
      meta.querySelectorAll("[data-icon]").forEach((el) => icon(el, el.dataset.icon));
      meta.classList.toggle("is-late", late || this.buji);
    }
    const wc = this.q(".ds-wc");
    if (wc) {
      const cnt = countDiaryChars(st.body);
      wc.textContent = cnt > 0 ? `${cnt} \u5B57` : "";
      wc.hidden = cnt <= 0;
    }
    const bujiBtn = this.q(".ds-buji-toggle");
    if (bujiBtn) {
      bujiBtn.classList.toggle("is-on", this.buji);
      bujiBtn.textContent = this.buji ? "\u2713 \u6807\u8BB0\u4E3A\u8865\u8BB0" : "\u6807\u8BB0\u4E3A\u8865\u8BB0";
    }
    this.box.classList.toggle("is-late", !this.buji && late);
    const hint = this.q(".ds-hint");
    if (hint) {
      if (this.buji) {
        const stampTxt = today === date ? hm(now) : `${recordDateLabel(today, date)} ${hm(now)}`;
        hint.textContent = `\u5F52\u5165 ${recordDateLabel(date, todayLog)}\uFF0C\u6807\u9898\u8BB0\u5F55\u8865\u8BB0\u65F6\u95F4 ${stampTxt}`;
      } else {
        hint.textContent = late ? `\u51CC\u6668 ${hour} \u70B9\u524D\uFF0C\u8BB0\u5230 ${+date.slice(5, 7)}\u6708${+date.slice(8)}\u65E5` : "";
      }
    }
    const send = this.q(".ds-send");
    if (send) send.disabled = this.busy || !st.body.trim() && !st.tags.length && !st.sub && !st.atts.length;
    const pv = this.q(".ds-preview");
    if (pv && !pv.hidden) {
      const p = this.host.previewFor(st);
      if (!p) {
        pv.innerHTML = '<div class="ds-pv-h">\u65E0\u6CD5\u9884\u89C8</div>';
        return;
      }
      const mark = p.mark.split("\n");
      const lines = p.text.split(/\r\n|\n|\r/);
      let hit = -1;
      for (let i = 0; i <= lines.length - mark.length && hit < 0; i++) if (mark.every((m, j) => lines[i + j] === m)) hit = i;
      pv.innerHTML = `<div class="ds-pv-h">\u5C06\u5199\u5165 <b>${esc(p.path)}</b>${p.created ? "\uFF08\u65B0\u5EFA\u6587\u4EF6\uFF09" : this.mode === "new" ? "\uFF08\u672B\u5C3E\u8FFD\u52A0\uFF09" : "\uFF08\u53EA\u6539\u8FD9\u4E00\u6761\uFF09"}${st.atts.length ? `\uFF0C\u53E6\u5B58 ${st.atts.length} \u4E2A\u9644\u4EF6\u5230\u9644\u4EF6\u6587\u4EF6\u5939` : ""}</div><pre>${lines.map((l, i) => `<span class="ds-ln${l && hit >= 0 && i >= hit && i < hit + mark.length ? " is-add" : ""}">${esc(l)}</span>`).join("\n")}</pre>`;
      const pre = pv.querySelector("pre"), a = pre.querySelector(".is-add");
      if (a) pre.scrollTop = Math.max(0, a.offsetTop - 24);
    }
  }
  async send() {
    if (this.busy || this.dictation || this.rec) {
      if (this.dictation || this.rec) new import_obsidian.Notice("\u8BF7\u5148\u70B9\u51FB\u300C\u5B8C\u6210\u300D\u7ED3\u675F\u8BED\u97F3\u8F93\u5165");
      return;
    }
    const st = this.state();
    if (!st.body.trim() && !st.tags.length && !st.sub && !st.atts.length) {
      this.ta?.focus();
      return;
    }
    this.busy = true;
    this.update();
    try {
      await this.host.submit(st);
      if (this.mode === "new") {
        this.tags = [];
        this.atts.forEach((a) => URL.revokeObjectURL(a.url));
        this.atts = [];
        this.blocks = [{ id: "b" + (++this.nextBlockUid), type: "text", text: "" }];
        this.activeBlockId = this.blocks[0].id;
        this.activeCaret = 0;
        this.sub = "";
        this.mood = "";
        this.weather = null;
        this.weatherAuto = false;
        this.weatherResults = [];
        this.moodOpen = this.weatherOpen = false;
        this.when = null;
        this.buji = false;
        this.subOpen = this.tagsOpen = false;
        this.renderBlocks();
        this.renderAtts();
        this.renderFields();
        this.renderQuickTags();
        this.renderMetaStrip();
        this.renderMoodPop();
        this.renderWeatherPop();
        this.autosize();
        const pv = this.q(".ds-preview");
        if (pv) pv.hidden = true;
        const tp = this.q(".ds-timepop");
        if (tp) tp.hidden = true;
        this.q("[data-a=pv]")?.classList.remove("is-active");
        this.box.classList.remove("is-open");
      }
      return true;
    } catch (e) {
      new import_obsidian.Notice("\u5199\u5165\u5931\u8D25\uFF1A" + (e.message || e));
      return false;
    } finally {
      this.busy = false;
      if (this.box.isConnected) this.update();
    }
  }
};

// src/lightbox.ts
var import_obsidian2 = require("obsidian");
var Lightbox = class {
  constructor(parent, openOriginal, onToggle = null, photoActions = null) {
    this.openOriginal = openOriginal;
    this.onToggle = onToggle;
    this.photoActions = photoActions;
    __publicField(this, "el");
    __publicField(this, "img");
    __publicField(this, "items", []);
    __publicField(this, "i", 0);
    __publicField(this, "scale", 1);
    __publicField(this, "tx", 0);
    __publicField(this, "ty", 0);
    __publicField(this, "touch", null);
    __publicField(this, "lastTap", 0);
    __publicField(this, "onKey", (e) => {
      if (this.el.hidden) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        this.close();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.go(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.go(1);
      }
    });
    this.el = document.createElement("div");
    this.el.className = "ds-lb";
    this.el.hidden = true;
    this.el.setAttribute("role", "dialog");
    this.el.setAttribute("aria-modal", "true");
    this.el.setAttribute("aria-label", "\u67E5\u770B\u56FE\u7247");
    this.el.innerHTML = `<div class="ds-lb-stage"><img class="ds-lb-img" alt=""></div>
      <div class="ds-lb-top"><span class="ds-lb-count"></span><span class="ds-sp"></span>
        <button type="button" class="ds-lb-btn" data-lb="orig" aria-label="\u6253\u5F00\u539F\u56FE\u6587\u4EF6" title="\u6253\u5F00\u539F\u56FE\u6587\u4EF6" data-icon="external-link"></button>
        <button type="button" class="ds-lb-btn" data-lb="close" aria-label="\u5173\u95ED" title="\u5173\u95ED\uFF08Esc\uFF09" data-icon="x"></button></div>
      <button type="button" class="ds-lb-btn ds-lb-nav ds-lb-prev" data-lb="prev" aria-label="\u4E0A\u4E00\u5F20" data-icon="chevron-left"></button>
      <button type="button" class="ds-lb-btn ds-lb-nav ds-lb-next" data-lb="next" aria-label="\u4E0B\u4E00\u5F20" data-icon="chevron-right"></button>
      <div class="ds-lb-foot" hidden></div>`;
    this.el.querySelectorAll("[data-icon]").forEach((b) => (0, import_obsidian2.setIcon)(b, b.dataset.icon));
    this.img = this.el.querySelector(".ds-lb-img");
    parent.appendChild(this.el);
    this.el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lb]");
      if (b) {
        e.stopPropagation();
        const a = b.dataset.lb;
        const it = this.items[this.i];
        if (a === "close") this.close();
        if (a === "prev") this.go(-1);
        if (a === "next") this.go(1);
        if (a === "orig") {
          this.close();
          if (it) this.openOriginal(it.path);
        }
        if (a === "feat" && it && this.photoActions?.toggleFeatured) {
          void Promise.resolve(this.photoActions.toggleFeatured(it)).then(() => this.renderFoot());
        }
        if (a === "cover" && it && this.photoActions?.toggleDayCover) {
          void Promise.resolve(this.photoActions.toggleDayCover(it)).then(() => this.renderFoot());
        }
        if (a === "godate" && it?.date && this.photoActions?.goToDate) {
          this.close();
          this.photoActions.goToDate(it.date);
        }
        return;
      }
      if (e.target === this.img) {
        const now = Date.now();
        if (now - this.lastTap < 300) {
          this.zoom(this.scale > 1 ? 1 : 2.5);
          this.lastTap = 0;
        } else this.lastTap = now;
        return;
      }
      if (this.scale === 1) this.close();
    });
    this.el.addEventListener("wheel", (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        this.zoom(this.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15));
      }
    }, { passive: false });
    this.el.addEventListener("touchstart", (e) => this.ts(e), { passive: false });
    this.el.addEventListener("touchmove", (e) => this.tm(e), { passive: false });
    this.el.addEventListener("touchend", (e) => this.te(e));
    document.addEventListener("keydown", this.onKey, true);
  }
  destroy() {
    document.removeEventListener("keydown", this.onKey, true);
    this.el.remove();
  }
  get isOpen() {
    return !this.el.hidden;
  }
  open(items, i) {
    if (!items.length) return;
    this.items = items;
    this.i = Math.max(0, Math.min(i, items.length - 1));
    this.el.hidden = false;
    this.el.classList.toggle("is-single", items.length === 1);
    this.show();
    this.onToggle?.(true);
  }
  close() {
    this.el.hidden = true;
    this.img.removeAttribute("src");
    this.zoom(1);
    this.onToggle?.(false);
  }
  go(d) {
    if (this.items.length < 2) return;
    this.i = (this.i + d + this.items.length) % this.items.length;
    this.show();
  }
  show() {
    this.zoom(1);
    this.img.src = this.items[this.i].url;
    this.img.alt = this.items[this.i].path.split("/").pop() || "";
    this.el.querySelector(".ds-lb-count").textContent = this.items.length > 1 ? `${this.i + 1} / ${this.items.length}` : "";
    this.renderFoot();
  }
  renderFoot() {
    const foot = this.el.querySelector(".ds-lb-foot");
    if (!foot) return;
    const it = this.items[this.i];
    if (!it?.path || !this.photoActions) {
      foot.hidden = true;
      foot.innerHTML = "";
      return;
    }
    const st = this.photoActions.getState?.(it) || { featured: false, isDayCover: false };
    foot.hidden = false;
    foot.innerHTML = `<button type="button" class="ds-lb-pill${st.featured ? " is-on" : ""}" data-lb="feat">${st.featured ? "\u2605 \u5DF2\u7CBE\u9009" : "\u2606 \u7CBE\u9009"}</button>${it.date ? `<button type="button" class="ds-lb-pill${st.isDayCover ? " is-on" : ""}" data-lb="cover">${st.isDayCover ? "\u5DF2\u662F\u5F53\u65E5\u5C01\u9762" : "\u8BBE\u4E3A\u5F53\u65E5\u5C01\u9762"}</button><button type="button" class="ds-lb-pill" data-lb="godate">${esc(it.date)}</button>` : ""}`;
  }
  zoom(s) {
    this.scale = Math.max(1, Math.min(5, s));
    if (this.scale === 1) {
      this.tx = 0;
      this.ty = 0;
    }
    this.apply();
  }
  apply() {
    this.img.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.scale})`;
    this.el.classList.toggle("is-zoomed", this.scale > 1);
  }
  /* ---- 触摸：单指左右滑切换（未缩放时）/ 拖动（已缩放时）；双指缩放 ---- */
  dist(e) {
    const [a, b] = [e.touches[0], e.touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  ts(e) {
    const t = e.touches[0];
    this.touch = { x: t.clientX, y: t.clientY, t: Date.now(), px: t.clientX, py: t.clientY, tx0: this.tx, ty0: this.ty };
    if (e.touches.length === 2) {
      this.touch.d0 = this.dist(e);
      this.touch.s0 = this.scale;
      e.preventDefault();
    }
  }
  tm(e) {
    if (!this.touch) return;
    if (e.touches.length === 2 && this.touch.d0) {
      e.preventDefault();
      this.scale = Math.max(1, Math.min(5, this.touch.s0 * this.dist(e) / this.touch.d0));
      this.apply();
      return;
    }
    const t = e.touches[0];
    if (this.scale > 1) {
      e.preventDefault();
      this.tx = this.touch.tx0 + t.clientX - this.touch.x;
      this.ty = this.touch.ty0 + t.clientY - this.touch.y;
      this.apply();
    } else {
      e.preventDefault();
      this.img.style.transform = `translateX(${t.clientX - this.touch.x}px)`;
    }
  }
  te(e) {
    if (!this.touch) return;
    const t = e.changedTouches[0], dx = t.clientX - this.touch.x, dy = t.clientY - this.touch.y;
    const pinch = !!this.touch.d0;
    this.touch = e.touches.length ? this.touch : null;
    if (pinch || this.scale > 1) {
      if (this.scale <= 1.02) this.zoom(1);
      return;
    }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) this.go(dx < 0 ? 1 : -1);
    else {
      this.apply();
      if (Math.abs(dy) > 90) this.close();
    }
  }
};

// src/view.ts
var PALETTES = [
  ["auto", "\u8DDF\u968F Obsidian \u4E3B\u9898\u8272\uFF08\u9ED8\u8BA4\uFF09"],
  ["mono", "\u6781\u7B80\u66DC\u77F3\u9ED1"],
  ["blue", "\u6674\u7A7A\u94B4\u84DD"],
  ["green", "\u6668\u96FE\u62B9\u8336"],
  ["violet", "\u4E01\u9999\u66AE\u7D2B"],
  ["coral", "\u6696\u674F\u9676\u6A59"]
];
function extractCardImages(html) {
  const imgs = [];
  const re = /<figure class="ds-img"><img\b[^>]*\bsrc="([^"]+)"[^>]*\bdata-path="([^"]*)"[^>]*><\/figure>/g;
  let m;
  while ((m = re.exec(html))) imgs.push({ url: m[1], path: m[2] });
  return imgs;
}
function buildAtlasSummary(days, todayYmd, weeks = 18) {
  const list = Array.isArray(days) ? days : [];
  const sections = list.flatMap((d) => d.sections || []);
  const totalChars = sections.reduce((sum, s) => sum + countDiaryChars(s.content || s.text), 0);
  const moodMap = /* @__PURE__ */ new Map();
  const tagMap = /* @__PURE__ */ new Map();
  const ymMap = /* @__PURE__ */ new Map();
  const byDateCount = /* @__PURE__ */ new Map();
  for (const d of list) {
    const cnt = (d.sections || []).length;
    if (!cnt) continue;
    byDateCount.set(d.date, cnt);
    const ym = d.date.slice(0, 7);
    const cur = ymMap.get(ym) || { ym, year: ym.slice(0, 4), month: +ym.slice(5, 7), count: 0, days: 0 };
    cur.count += cnt;
    cur.days += 1;
    ymMap.set(ym, cur);
  }
  for (const s of sections) {
    if (s.mood) moodMap.set(s.mood, (moodMap.get(s.mood) || 0) + 1);
    for (const t of s.allTags || s.tags || []) tagMap.set(t, (tagMap.get(t) || 0) + 1);
  }
  const moodCounts = [...moodMap.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const tagCounts = [...tagMap.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const yearMap = /* @__PURE__ */ new Map();
  for (const item of [...ymMap.values()].sort((a, b) => b.ym.localeCompare(a.ym))) {
    const arr = yearMap.get(item.year) || [];
    arr.push(item);
    yearMap.set(item.year, arr);
  }
  const yearMonths = [...yearMap.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([year, months]) => ({ year, months }));
  const counts = [...byDateCount.values()].sort((a, b) => a - b);
  const q1 = counts[Math.floor((counts.length - 1) * 0.33)] || 1;
  const q2 = counts[Math.floor((counts.length - 1) * 0.72)] || 2;
  const levelOf = (n) => n <= 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : 3;
  const anchorStr = [todayYmd, list[0]?.date || todayYmd].filter(Boolean).sort().pop() || todayYmd;
  const end = parseYmd(anchorStr);
  const start = new Date(end);
  start.setDate(end.getDate() - end.getDay() - 7 * (weeks - 1));
  const last = new Date(end);
  last.setDate(end.getDate() + (6 - end.getDay()));
  const heatmap = [];
  for (let d = new Date(start); d <= last; d.setDate(d.getDate() + 1)) {
    const k = ymd(d);
    const n = byDateCount.get(k) || 0;
    heatmap.push({ date: k, count: n, level: levelOf(n), isToday: k === todayYmd });
  }
  return {
    dayCount: byDateCount.size,
    entryCount: sections.length,
    totalChars,
    moodKindCount: moodCounts.length,
    moodCounts,
    tagCounts,
    yearMonths,
    heatmap,
    weeks
  };
}
function findThrowbackEntries(days, todayYmd) {
  const list = Array.isArray(days) ? days : [];
  if (!todayYmd || !/^\d{4}-\d{2}-\d{2}$/.test(todayYmd)) return [];
  const todayDt = parseYmd(todayYmd);
  const curYear = +todayYmd.slice(0, 4);
  const curMd = todayYmd.slice(5);
  const byDate = new Map(list.map((d) => [d.date, d]));
  const out = [];
  const seenDates = /* @__PURE__ */ new Set();
  for (const d of list) {
    if (!d.sections?.length || d.date === todayYmd) continue;
    if (d.date.slice(5) === curMd && d.date.slice(0, 4) !== todayYmd.slice(0, 4)) {
      const diffY = curYear - +d.date.slice(0, 4);
      if (diffY > 0) {
        seenDates.add(d.date);
        out.push({ label: `\u90A3\u5E74\u4ECA\u65E5 \xB7 ${diffY} \u5E74\u524D`, date: d.date, section: d.sections[0] });
      }
    }
  }
  for (const [offsetDays, label] of [[30, "30 \u5929\u524D"], [90, "90 \u5929\u524D"], [180, "\u534A\u5E74\u524D"]]) {
    const dt = new Date(todayDt.getTime());
    dt.setDate(dt.getDate() - offsetDays);
    const k = ymd(dt);
    if (seenDates.has(k)) continue;
    const hit = byDate.get(k);
    if (hit?.sections?.length) {
      seenDates.add(k);
      out.push({ label, date: k, section: hit.sections[0] });
    }
  }
  return out;
}
function pickRandomEntry(sections, excludeKey = null, rng = Math.random) {
  const list = Array.isArray(sections) ? sections : [];
  if (!list.length) return null;
  const pool = list.length > 1 && excludeKey
    ? list.filter((s) => `${s.path}#${s.idx}` !== excludeKey)
    : list;
  const active = pool.length ? pool : list;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * active.length);
  return active[idx] || active[0];
}
function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
function shiftYmd(ymdStr, deltaDays) {
  const dt = parseYmd(ymdStr);
  dt.setDate(dt.getDate() + deltaDays);
  return ymd(dt);
}
function daysBetweenYmd(fromYmd, toYmd) {
  const a = parseYmd(fromYmd).getTime();
  const b = parseYmd(toYmd).getTime();
  return Math.round((b - a) / 864e5);
}
function collectGalleryPhotos(days, resolveFn, featuredMap = {}, dayCoversMap = {}) {
  const out = [];
  const seen = /* @__PURE__ */ new Set();
  for (const d of Array.isArray(days) ? days : []) {
    for (const s of d.sections || []) {
      const sectionKey = `${s.path}#${s.idx}`;
      for (const emb of s.embeds || []) {
        if (!IMG_EXT.test(emb)) continue;
        const r = resolveFn?.(emb, s.path);
        if (!r?.path || seen.has(r.path)) continue;
        seen.add(r.path);
        out.push({
          path: r.path,
          url: r.url || "",
          date: d.date,
          time: s.time || "",
          sub: s.sub || "",
          mood: s.mood || "",
          sectionKey,
          featured: !!featuredMap[r.path],
          isDayCover: dayCoversMap[d.date] === r.path
        });
      }
    }
  }
  return out;
}
var TRACK_STATUSES = [
  ["active", "\u8FDB\u884C\u4E2D"],
  ["paused", "\u5DF2\u6682\u505C"],
  ["done", "\u5DF2\u7ED3\u675F"]
];
function makeTrackLink(s) {
  if (!s) return null;
  return {
    date: s.date || "",
    path: s.path || "",
    hdr: s.hdr || "",
    occ: Number(s.occ) || 0,
    snippet: sectionCopyText(s).replace(/\s+/g, " ").trim().slice(0, 88),
    linkedAt: Date.now()
  };
}
function sameTrackLink(a, b) {
  return !!a && !!b && a.path === b.path && (a.hdr || "") === (b.hdr || "") && (Number(a.occ) || 0) === (Number(b.occ) || 0);
}
function createTrackObj({ title, nextStep = "", reviewDate = "", initialSection = null } = {}) {
  const cleanTitle = String(title || "").trim().slice(0, 60);
  if (!cleanTitle) return null;
  const now = Date.now();
  const link = initialSection ? makeTrackLink(initialSection) : null;
  return {
    id: uid("trk"),
    title: cleanTitle,
    nextStep: String(nextStep || "").trim().slice(0, 120),
    status: "active",
    reviewDate: /^\d{4}-\d{2}-\d{2}$/.test(String(reviewDate || "").trim()) ? String(reviewDate).trim() : "",
    createdAt: now,
    updatedAt: now,
    links: link ? [link] : []
  };
}
function resolveTrackLink(link, daysMap) {
  if (!link || !daysMap) return null;
  const day = daysMap.get(link.path);
  if (!day?.sections?.length) return null;
  return day.sections.find((s) => (s.hdr || "") === (link.hdr || "") && (Number(s.occ) || 0) === (Number(link.occ) || 0))
    || day.sections.find((s) => (s.hdr || "") === (link.hdr || ""))
    || null;
}
function isTrackDueReview(track, todayYmd) {
  return !!track && track.status === "active" && !!track.reviewDate && /^\d{4}-\d{2}-\d{2}$/.test(track.reviewDate) && track.reviewDate <= todayYmd;
}
function createCapsuleObj({ title = "", body = "", mood = "", weather = null, tags = [], unlockDate = "", createdDate = "", sourceKey = "" } = {}) {
  const cleanBody = String(body || "").trim();
  const cleanTitle = String(title || "").trim().slice(0, 60);
  if (!cleanBody && !cleanTitle) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(unlockDate || "").trim())) return null;
  return {
    id: uid("cap"),
    title: cleanTitle || "\u7ED9\u672A\u6765\u7684\u4E00\u5C01\u4FE1",
    body: cleanBody,
    mood: normalizeMood(mood),
    weather: normalizeWeather(weather),
    tags: dedupe((Array.isArray(tags) ? tags : []).map(normTag).filter(okTag)),
    createdAt: Date.now(),
    createdDate: /^\d{4}-\d{2}-\d{2}$/.test(createdDate) ? createdDate : ymd(/* @__PURE__ */ new Date()),
    unlockDate: String(unlockDate).trim(),
    openedAt: null,
    replyDate: "",
    replyKey: "",
    sourceKey: String(sourceKey || "")
  };
}
function capsuleState(cap, todayYmd) {
  if (!cap) return { status: "sealed", daysLeft: 0 };
  if (cap.openedAt) return { status: "opened", daysLeft: 0 };
  const daysLeft = daysBetweenYmd(todayYmd, cap.unlockDate);
  if (daysLeft <= 0) return { status: "due", daysLeft: 0 };
  return { status: "sealed", daysLeft };
}
function countHubReminders(tracks, capsules, todayYmd) {
  const dueCapsules = (Array.isArray(capsules) ? capsules : []).filter((c) => capsuleState(c, todayYmd).status === "due").length;
  const dueTracks = (Array.isArray(tracks) ? tracks : []).filter((t) => isTrackDueReview(t, todayYmd)).length;
  return { dueCapsules, dueTracks, total: dueCapsules + dueTracks };
}
var SHARE_THEMES = {
  paper: { label: "\u7D20\u7EB8", bg: "#F4F2EC", card: "#FFFFFF", ink: "#1C1B18", muted: "#68645C", faint: "#9D988E", accent: "#C85A32", line: "#EAE6DD", chipBg: "#F3EFE7" },
  warm: { label: "\u6696\u7B3A", bg: "#EFE6D8", card: "#FCF8F0", ink: "#2A2017", muted: "#756554", faint: "#A59481", accent: "#B5582E", line: "#E6DAC8", chipBg: "#F3E9D9" },
  night: { label: "\u66AE\u591C", bg: "#121316", card: "#1C1E23", ink: "#ECEAE4", muted: "#A3A098", faint: "#6E6C66", accent: "#E07A5F", line: "#2B2E36", chipBg: "#252830" }
};
function wrapCanvasText(measureWidth, text, maxWidth) {
  const out = [];
  const paragraphs = String(text || "").replace(/\r\n|\r/g, "\n").split("\n");
  for (const para of paragraphs) {
    if (!para.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const ch of Array.from(para)) {
      const next = line + ch;
      if (line && measureWidth(next) > maxWidth) {
        out.push(line);
        line = ch === " " ? "" : ch;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
  }
  return out;
}
function loadCanvasImage(url) {
  return new Promise((resolve) => {
    if (!url || typeof Image === "undefined") {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}
async function renderShareCardToCanvas(canvas, { date, sections, resolveImg }, opts = {}) {
  const theme = SHARE_THEMES[opts.theme] || SHARE_THEMES.paper;
  const showPhotos = opts.showPhotos !== false;
  const showMeta = opts.showMeta !== false;
  const showTags = opts.showTags !== false;
  const showDateFooter = opts.showDateFooter !== false;
  const W = 780;
  const outerPad = 36;
  const cardPadX = 42;
  const cardPadY = 44;
  const contentW = W - outerPad * 2 - cardPadX * 2;
  const dpr = 2;
  const ctx = canvas.getContext("2d");
  const fontSans = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  const fontMono = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';
  const measure = (font) => (t) => {
    ctx.font = font;
    return ctx.measureText(t).width;
  };
  const bodyFont = `400 22px ${fontSans}`;
  const subFont = `600 26px ${fontSans}`;
  const metaFont = `500 17px ${fontSans}`;
  const tagFont = `500 16px ${fontSans}`;
  const prepared = [];
  for (const s of sections || []) {
    const cleanSub = s.buji ? (s.sub || "").replace(/^\u8865\u8BB0\s*[·|｜:\uFF1A-]?\s*/, "").trim() : (s.sub || "").trim();
    const cleanBody = (s.content || "").replace(EMBED_RE, "").replace(/\n{3,}/g, "\n\n").trim();
    const subLines = cleanSub ? wrapCanvasText(measure(subFont), cleanSub, contentW) : [];
    const bodyLines = cleanBody ? wrapCanvasText(measure(bodyFont), cleanBody, contentW) : [];
    const imgs = [];
    if (showPhotos) {
      for (const emb of (s.embeds || []).filter((e) => IMG_EXT.test(e)).slice(0, 4)) {
        const resolved = resolveImg?.(emb, s.path);
        const loaded = resolved?.url ? await loadCanvasImage(resolved.url) : null;
        if (loaded && loaded.naturalWidth > 0 && loaded.naturalHeight > 0) imgs.push(loaded);
      }
    }
    const metaParts = [];
    if (s.time) metaParts.push(sectionTimeLabel(s));
    if (showMeta && s.mood) metaParts.push(s.mood);
    const wl = showMeta ? formatWeatherLabel(s.weather) : "";
    if (wl) metaParts.push(wl);
    const tags = showTags ? (s.allTags || s.tags || []).slice(0, 8) : [];
    prepared.push({ s, subLines, bodyLines, imgs, metaLine: metaParts.join("  \xB7  "), tags });
  }
  const dt = parseYmd(date);
  const headDate = `${dt.getFullYear()}\u5E74${dt.getMonth() + 1}\u6708${dt.getDate()}\u65E5`;
  const headWd = `\u661F\u671F${"\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[dt.getDay()]}`;
  let y = outerPad + cardPadY + 62;
  for (let i = 0; i < prepared.length; i++) {
    const p = prepared[i];
    if (i > 0) y += 34;
    if (p.metaLine) y += 30;
    if (p.subLines.length) y += p.subLines.length * 36 + 10;
    for (const ln of p.bodyLines) y += ln === "" ? 16 : 36;
    if (p.imgs.length) {
      y += 14;
      for (const im of p.imgs) {
        const ratio = Math.min(1.25, Math.max(0.42, im.naturalHeight / im.naturalWidth));
        y += Math.round(contentW * ratio) + 14;
      }
    }
    if (p.tags.length) y += 38;
  }
  if (showDateFooter) y += 54;
  const totalH = Math.max(360, Math.min(8200, y + cardPadY + outerPad));
  canvas.width = W * dpr;
  canvas.height = totalH * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, totalH);
  const r = 24, cx = outerPad, cy = outerPad, cw = W - outerPad * 2, ch = totalH - outerPad * 2;
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, r);
  ctx.fillStyle = theme.card;
  ctx.fill();
  ctx.strokeStyle = theme.line;
  ctx.lineWidth = 1;
  ctx.stroke();
  let curY = cy + cardPadY;
  ctx.fillStyle = theme.ink;
  ctx.font = `700 30px ${fontSans}`;
  ctx.fillText(headDate, cx + cardPadX, curY + 26);
  ctx.fillStyle = theme.faint;
  ctx.font = `500 18px ${fontSans}`;
  ctx.fillText(headWd, cx + cardPadX + ctx.measureText(headDate).width + 14, curY + 25);
  curY += 46;
  ctx.strokeStyle = theme.line;
  ctx.beginPath();
  ctx.moveTo(cx + cardPadX, curY);
  ctx.lineTo(cx + cw - cardPadX, curY);
  ctx.stroke();
  curY += 24;
  for (let i = 0; i < prepared.length; i++) {
    const p = prepared[i];
    if (i > 0) {
      curY += 12;
      ctx.strokeStyle = theme.line;
      ctx.beginPath();
      ctx.moveTo(cx + cardPadX, curY);
      ctx.lineTo(cx + cw - cardPadX, curY);
      ctx.stroke();
      curY += 22;
    }
    if (p.metaLine) {
      ctx.fillStyle = theme.faint;
      ctx.font = metaFont;
      ctx.fillText(p.metaLine, cx + cardPadX, curY + 16);
      curY += 30;
    }
    if (p.subLines.length) {
      ctx.fillStyle = theme.ink;
      ctx.font = subFont;
      for (const ln of p.subLines) {
        ctx.fillText(ln, cx + cardPadX, curY + 24);
        curY += 36;
      }
      curY += 10;
    }
    ctx.fillStyle = theme.ink;
    ctx.font = bodyFont;
    for (const ln of p.bodyLines) {
      if (ln === "") {
        curY += 16;
      } else {
        ctx.fillText(ln, cx + cardPadX, curY + 22);
        curY += 36;
      }
    }
    if (p.imgs.length) {
      curY += 14;
      for (const im of p.imgs) {
        const ratio = Math.min(1.25, Math.max(0.42, im.naturalHeight / im.naturalWidth));
        const ih = Math.round(contentW * ratio);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cx + cardPadX, curY, contentW, ih, 14);
        ctx.clip();
        const scale = Math.max(contentW / im.naturalWidth, ih / im.naturalHeight);
        const dw = im.naturalWidth * scale, dh = im.naturalHeight * scale;
        ctx.drawImage(im, cx + cardPadX + (contentW - dw) / 2, curY + (ih - dh) / 2, dw, dh);
        ctx.restore();
        curY += ih + 14;
      }
    }
    if (p.tags.length) {
      curY += 8;
      ctx.font = tagFont;
      let tx = cx + cardPadX;
      for (const t of p.tags) {
        const label = "#" + t;
        const tw = ctx.measureText(label).width + 18;
        if (tx + tw > cx + cw - cardPadX) break;
        ctx.fillStyle = theme.chipBg;
        ctx.beginPath();
        ctx.roundRect(tx, curY, tw, 28, 999);
        ctx.fill();
        ctx.fillStyle = theme.muted;
        ctx.fillText(label, tx + 9, curY + 19);
        tx += tw + 8;
      }
      curY += 34;
    }
  }
  if (showDateFooter) {
    curY = cy + ch - cardPadY + 6;
    ctx.strokeStyle = theme.line;
    ctx.beginPath();
    ctx.moveTo(cx + cardPadX, curY - 26);
    ctx.lineTo(cx + cw - cardPadX, curY - 26);
    ctx.stroke();
    ctx.fillStyle = theme.faint;
    ctx.font = `500 14px ${fontMono}`;
    ctx.fillText(`DIARY STREAM \xB7 ${date}`, cx + cardPadX, curY);
  }
  return { width: W, height: totalH };
}
var CLAMP_PX = 166;
var VIEW_TYPE = "diary-stream-view";
var BaseModal = import_obsidian3.Modal || null;
var DiarySheetModal = BaseModal ? class extends BaseModal {
  constructor(app, view, sheetEl, opts = {}) {
    super(app);
    this.view = view;
    this.sheetEl = sheetEl;
    this.opts = opts;
    this.placeholder = null;
    this.onContainerClick = (e) => {
      if (e.target === this.containerEl || e.target === this.modalEl || e.target.classList?.contains("modal-bg")) {
        if (this.opts.onEscape?.() === false) return;
        this.close();
        return;
      }
      void this.view.onClick(e);
    };
  }
  onOpen() {
    const { containerEl, modalEl, contentEl } = this;
    if (!containerEl || !modalEl || !contentEl) return;
    containerEl.classList.add("ds-root", "ds-scope", "ds-sheet-modal-wrap");
    if (this.opts.modalClass) containerEl.classList.add(this.opts.modalClass);
    if (this.view.root?.classList.contains("is-narrow")) containerEl.classList.add("is-narrow");
    if (this.view.root?.classList.contains("is-compact")) containerEl.classList.add("is-compact");
    const pal = this.view.settings?.palette || "auto";
    containerEl.classList.add("ds-pal-" + pal);
    if (this.view.settings?.readingSerif) containerEl.classList.add("ds-serif");
    modalEl.classList.add("ds-sheet-modal");
    contentEl.classList.add("ds-sheet-modal-content");
    const hideNativeChrome = () => {
      for (const ch of Array.from(modalEl.children || [])) {
        if (ch !== contentEl) {
          ch.hidden = true;
          ch.style?.setProperty?.("display", "none", "important");
        }
      }
      for (const ch of Array.from(containerEl.children || [])) {
        if (ch !== modalEl && !ch.classList?.contains("modal-bg")) {
          ch.hidden = true;
          ch.style?.setProperty?.("display", "none", "important");
        }
      }
      containerEl.querySelectorAll?.(".modal-close-button")?.forEach((btn) => {
        btn.hidden = true;
        btn.style?.setProperty?.("display", "none", "important");
      });
    };
    hideNativeChrome();
    this.view.syncKbObservers?.(true);
    this.view.syncViewport?.(containerEl);
    if (this.sheetEl && this.sheetEl.parentNode) {
      this.placeholder = this.sheetEl.ownerDocument.createComment("ds-sheet-placeholder");
      this.sheetEl.parentNode.insertBefore(this.placeholder, this.sheetEl);
      contentEl.appendChild(this.sheetEl);
    }
    containerEl.addEventListener("click", this.onContainerClick);
    this.scope?.register([], "Escape", () => {
      if (this.opts.onEscape?.() === false) return false;
      this.close();
      return false;
    });
    const win = containerEl.ownerDocument.defaultView;
    win.requestAnimationFrame(() => {
      hideNativeChrome();
      this.sheetEl?.classList.add("is-open");
      this.opts.onShown?.();
    });
  }
  onClose() {
    this.containerEl?.removeEventListener("click", this.onContainerClick);
    if (this.sheetEl) {
      const ae = this.sheetEl.ownerDocument?.activeElement;
      if (ae && this.sheetEl.contains(ae)) ae.blur?.();
      this.sheetEl.classList.remove("is-open", "is-dragging", "is-input-focused");
      this.sheetEl.style.transform = "";
    }
    if (this.placeholder?.parentNode && this.sheetEl) {
      this.placeholder.parentNode.insertBefore(this.sheetEl, this.placeholder);
      this.placeholder.remove();
    }
    this.placeholder = null;
    this.view.nativeKbH = 0;
    this.view.syncKbObservers?.(false);
    this.opts.onClosed?.();
  }
} : null;
var DiaryStreamView = class extends import_obsidian3.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    __publicField(this, "plugin");
    __publicField(this, "root");
    __publicField(this, "composer", null);
    __publicField(this, "editComposer", null);
    __publicField(this, "S", { q: "", filter: "", tag: null, mood: null, date: null, month: null, editing: null, menu: null, confirm: null, limit: 30, showCal: false, sheet: null, searchOpen: false });
    __publicField(this, "pending", false);
    __publicField(this, "off", null);
    __publicField(this, "ro", null);
    __publicField(this, "vvHandler", null);
    __publicField(this, "onWinResize", null);
    __publicField(this, "onTitleClick", null);
    __publicField(this, "onSheetKeydown", null);
    __publicField(this, "sheetModal", null);
    __publicField(this, "overlayScope", null);
    __publicField(this, "baseViewportH", 0);
    __publicField(this, "baseLeafH", 0);
    __publicField(this, "nativeKbH", 0);
    __publicField(this, "lastViewportW", 0);
    __publicField(this, "focusOutTimer", 0);
    __publicField(this, "kbCheckTimers", []);
    __publicField(this, "kbEventHandler", null);
    __publicField(this, "kbMo", null);
    __publicField(this, "kbMoRaf", 0);
    __publicField(this, "toastTimer", 0);
    __publicField(this, "lightbox", null);
    __publicField(this, "toTopBtn", null);
    __publicField(this, "searchOutsideTimer", 0);
    __publicField(this, "searchAnimations", []);
    __publicField(this, "searchMotionId", 0);
    __publicField(this, "searchModal", null);
    __publicField(this, "searchModalClosing", false);
    __publicField(this, "searchSelected", null);
    __publicField(this, "searchResults", []);
    __publicField(this, "searchSnapshot", null);
    __publicField(this, "editExitDialog", null);
    __publicField(this, "editExitBusy", false);
    __publicField(this, "visibleMonth", null);
    __publicField(this, "calPreviewDate", null);
    __publicField(this, "lastScrollTop", 0);
    __publicField(this, "fabIdleTimer", 0);
    __publicField(this, "draftSaveTimer", 0);
    __publicField(this, "hasMoreDays", false);
    __publicField(this, "lastWriteKbInset", -1);
    __publicField(this, "lastBlocksH", 0);
    __publicField(this, "pendingCaretAlign", null);
    __publicField(this, "atlasRandomKey", null);
    __publicField(this, "hubTab", "atlas");
    __publicField(this, "galleryOnlyFeatured", false);
    __publicField(this, "activeTrackId", null);
    __publicField(this, "trackStatusFilter", "active");
    __publicField(this, "trackNewOpen", false);
    __publicField(this, "trackLinkOpen", false);
    __publicField(this, "trackLinkQuery", "");
    __publicField(this, "trackDeleteConfirmId", null);
    __publicField(this, "capsuleNewOpen", false);
    __publicField(this, "capsuleEarlyConfirmId", null);
    __publicField(this, "capsuleDeleteConfirmId", null);
    __publicField(this, "pendingTrackId", null);
    __publicField(this, "pendingCapsuleId", null);
    __publicField(this, "pendingLinkEntryKey", null);
    __publicField(this, "shareState", null);
    __publicField(this, "readerKey", null);
    __publicField(this, "readerEchoOpen", false);
    __publicField(this, "semanticMode", false);
    __publicField(this, "semanticBusy", false);
    __publicField(this, "semanticQuery", "");
    __publicField(this, "semanticHitKeys", null);
    __publicField(this, "aiQaBusy", false);
    __publicField(this, "aiQaInput", "");
    __publicField(this, "aiReviewBusy", false);
    __publicField(this, "aiReviewRange", "30d");
    __publicField(this, "aiReviewTopic", "");
    __publicField(this, "aiUnsub", null);
    __publicField(this, "onSearchOutside", (e) => {
      if (!this.S.searchOpen || this.searchModal?.open || this.S.editing || this.S.confirm || this.isSearchInteraction(e.target)) return;
      const win = this.root.ownerDocument.defaultView;
      win.clearTimeout(this.searchOutsideTimer);
      this.searchOutsideTimer = win.setTimeout(() => {
        this.searchOutsideTimer = 0;
        if (this.S.searchOpen && !this.S.editing && !this.S.confirm) this.toggleSearch(false, false);
      }, 0);
    });
    __publicField(this, "onScroll", () => {
      const sc = this.contentEl;
      if (!sc || !this.root) return;
      const top = Math.max(0, sc.scrollTop);
      const dy = top - this.lastScrollTop;
      this.lastScrollTop = top;
      this.root.toggleClass("is-stuck", top > 4);
      this.toTopBtn?.toggleClass("is-shown", top > sc.clientHeight * 0.9);
      this.syncVisibleMonth();
      this.syncFabScroll(top, dy);
      this.maybeLoadMore();
    });
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE;
  }
  getDisplayText() {
    return "\u65E5\u8BB0\u6D41";
  }
  getIcon() {
    return "book-open";
  }
  get store() {
    return this.plugin.store;
  }
  get settings() {
    return this.plugin.data.settings;
  }
  q(sel) {
    return this.root?.querySelector(sel) || this.sheetModal?.containerEl?.querySelector(sel) || null;
  }
  applyPalette() {
    if (!this.root) return;
    const pal = this.settings.palette || "auto";
    const serif = !!this.settings.readingSerif;
    const rSize = Math.max(13, Math.min(20, Number(this.settings.readingFontSize) || 15));
    const rLh = Math.max(1.4, Math.min(2.2, Number(this.settings.readingLineHeight) || 1.8));
    for (const host of [this.root, this.sheetModal?.containerEl]) {
      if (!host?.classList) continue;
      for (const [key] of PALETTES) host.classList.remove("ds-pal-" + key);
      host.classList.add("ds-pal-" + pal);
      if (serif) host.classList.add("ds-serif");
      else host.classList.remove("ds-serif");
      host.style?.setProperty("--ds-read-size", `${rSize}px`);
      host.style?.setProperty("--ds-read-lh", String(rLh));
    }
  }
  readKeyboardMetrics(doc, win) {
    const num = (v) => {
      const n = parseFloat(v || "0");
      return Number.isFinite(n) && n > 0 ? n : 0;
    };
    const csBody = win.getComputedStyle?.(doc.body);
    const csRoot = doc.documentElement ? win.getComputedStyle?.(doc.documentElement) : null;
    const probe = this.root?.querySelector?.(".ds-kb-probe");
    const csProbe = probe ? win.getComputedStyle?.(probe) : null;
    const obsKbH = Math.max(
      num(csProbe?.paddingTop),
      num(csBody?.getPropertyValue?.("--keyboard-height")),
      num(csRoot?.getPropertyValue?.("--keyboard-height"))
    );
    const obsSafeB = Math.max(
      num(csProbe?.paddingRight),
      num(csBody?.getPropertyValue?.("--safe-area-inset-bottom")),
      num(csRoot?.getPropertyValue?.("--safe-area-inset-bottom"))
    );
    const envKbH = num(csProbe?.paddingBottom);
    const envSafeB = num(csProbe?.paddingLeft);
    const bodyPadB = num(csBody?.paddingBottom);
    return { obsKbH, obsSafeB, envKbH, envSafeB, bodyPadB };
  }
  syncKbObservers(active) {
    const doc = this.root?.ownerDocument;
    const win = doc?.defaultView;
    if (this.kbMo) {
      this.kbMo.disconnect();
      this.kbMo = null;
    }
    if (this.kbMoRaf && win?.cancelAnimationFrame) {
      win.cancelAnimationFrame(this.kbMoRaf);
      this.kbMoRaf = 0;
    }
    if (!active || !doc || !win || typeof win.MutationObserver !== "function") return;
    const mo = new win.MutationObserver(() => {
      if (this.kbMoRaf) return;
      this.kbMoRaf = win.requestAnimationFrame(() => {
        this.kbMoRaf = 0;
        this.syncViewport();
      });
    });
    const targets = [doc.body, doc.documentElement, doc.querySelector?.(".app-container")].filter(Boolean);
    for (const t of targets) {
      mo.observe(t, { attributes: true, attributeFilter: ["style", "class"] });
    }
    this.kbMo = mo;
  }
  syncViewport(extraTarget = null) {
    const doc = this.root?.ownerDocument;
    const win = doc?.defaultView;
    if (!doc || !win) return;
    const vv = win.visualViewport;
    const winW = win.innerWidth || 0;
    const winH = win.innerHeight || 0;
    const vvH = vv?.height || winH;
    const vvTop = vv?.offsetTop || 0;
    const vvBottom = vv ? vvTop + vvH : winH;
    if (winW && Math.abs(winW - this.lastViewportW) > 40) {
      this.lastViewportW = winW;
      this.baseViewportH = 0;
      this.baseLeafH = 0;
    }
    this.baseViewportH = Math.max(this.baseViewportH, winH, vvH);
    const { obsKbH, obsSafeB, envKbH, envSafeB, bodyPadB } = this.readKeyboardMetrics(doc, win);
    const isMobile = !!doc.body?.classList?.contains("is-mobile");
    const modalHost = this.sheetModal?.containerEl || (extraTarget?.classList?.contains?.("ds-sheet-modal-wrap") ? extraTarget : null);
    const mr = modalHost?.getBoundingClientRect?.();
    const refH = mr && mr.height > 120 ? mr.height : winH;
    const refBottom = mr && mr.bottom > 120 ? mr.bottom : winH;
    const layoutShrink = Math.max(0, this.baseViewportH - refH);
    const vvOverlap = Math.max(0, refBottom - vvBottom);
    const rawKbVar = Math.max(obsKbH, envKbH, bodyPadB > 100 ? bodyPadB : 0);
    const safeKbVar = obsSafeB > 100 ? obsSafeB : 0;
    let varInset = 0;
    if (layoutShrink > 100) {
      const netKb = Math.max(rawKbVar, safeKbVar > envSafeB ? safeKbVar - envSafeB : safeKbVar);
      varInset = Math.max(0, netKb - layoutShrink);
    } else {
      varInset = Math.max(rawKbVar, safeKbVar);
    }
    let leafKbInset = 0;
    if (isMobile) {
      const leafEl = this.containerEl?.closest?.(".workspace-leaf") || this.containerEl;
      const lr = leafEl?.getBoundingClientRect?.();
      if (lr && lr.height > 120) {
        this.baseLeafH = Math.max(this.baseLeafH, lr.height);
        const leafShrink = Math.max(0, this.baseLeafH - lr.height);
        if (leafShrink > 100 && refBottom > lr.bottom + 4) {
          leafKbInset = Math.round(refBottom - lr.bottom);
        }
      }
    }
    const primaryOccluded = Math.max(vvOverlap, varInset, leafKbInset);
    const fallbackNative = layoutShrink <= 100 && primaryOccluded <= 0 && this.nativeKbH > 80 ? this.nativeKbH : 0;
    const kbOccluded = Math.round(Math.max(primaryOccluded, fallbackNative));
    const kbOpen = layoutShrink > 100
      || kbOccluded > 100
      || !!doc.body?.classList?.contains("is-keyboard-open")
      || bodyPadB > 120;
    const candidates = [
      winH,
      vvH,
      kbOccluded > 0 && refH > kbOccluded + 120 ? refH - kbOccluded : 0,
      bodyPadB > 100 ? winH - bodyPadB : 0
    ].filter((n) => n > 120);
    const visH = candidates.length ? Math.round(Math.min(...candidates)) : 0;
    const safeBottomClosed = Math.max(envSafeB, obsSafeB < 100 ? obsSafeB : 0);
    const writeKbInset = kbOpen ? kbOccluded : Math.round(safeBottomClosed);
    let navBottom = 0;
    if (isMobile && !kbOpen) {
      const nav = doc.querySelector(".mobile-navbar");
      const nr = nav?.getBoundingClientRect?.();
      if (nr && nr.height > 0 && visH > 0 && nr.top < visH) {
        navBottom = Math.max(0, Math.ceil(visH - nr.top) + 4);
      } else {
        navBottom = 78;
      }
    }
    for (const host of [this.root, this.sheetModal?.containerEl, extraTarget]) {
      if (!host?.style) continue;
      if (visH > 0) host.style.setProperty("--ds-vvh", `${visH}px`);
      host.style.setProperty("--ds-nav-bottom", `${navBottom}px`);
      host.style.setProperty("--ds-write-kb-inset", `${writeKbInset}px`);
      host.classList?.toggle("is-kb-open", kbOpen);
      if (host.classList?.contains("ds-sheet-modal-wrap")) {
        const hmr = host.getBoundingClientRect?.();
        const kbLift = kbOpen && hmr && hmr.bottom > 120
          ? Math.round(Math.max(
            visH > 0 && hmr.bottom > visH + 4 ? hmr.bottom - visH : 0,
            kbOccluded
          ))
          : 0;
        host.style.setProperty("--ds-kb-lift", `${kbLift}px`);
      }
    }
    if (this.S.sheet === "write" || this.S.sheet === "edit") {
      const activeComp = this.S.sheet === "edit" ? this.editComposer : this.composer;
      const wrap = activeComp?.q?.(".ds-blocks");
      const blocksH = wrap?.clientHeight || 0;
      const insetChanged = this.lastWriteKbInset >= 0 && this.lastWriteKbInset !== writeKbInset;
      const blocksShrank = this.lastBlocksH > 0 && blocksH > 0 && this.lastBlocksH - blocksH > 20;
      const ae = doc.activeElement;
      const focusedTa = ae && wrap?.contains?.(ae) && ae.matches?.("textarea.ds-body") ? ae : null;
      if (focusedTa && (insetChanged || blocksShrank || (this.pendingCaretAlign && kbOpen))) {
        const align = this.pendingCaretAlign || "center";
        if (kbOpen || blocksShrank) this.pendingCaretAlign = null;
        win.requestAnimationFrame?.(() => {
          activeComp?.scrollCaretIntoView?.(focusedTa, { align });
        });
      }
      this.lastWriteKbInset = writeKbInset;
      if (blocksH > 0) this.lastBlocksH = blocksH;
    } else {
      this.lastWriteKbInset = -1;
      this.lastBlocksH = 0;
      this.pendingCaretAlign = null;
    }
  }
  scheduleKbChecks() {
    const win = this.root?.ownerDocument?.defaultView;
    if (!win) return;
    this.kbCheckTimers.forEach((id) => win.clearTimeout(id));
    this.kbCheckTimers = [60, 180, 360, 560].map((ms) => win.setTimeout(() => this.syncViewport(), ms));
  }
  handleBackAction() {
    if (this.lightbox?.isOpen) {
      this.lightbox.close();
      return true;
    }
    if (this.S.confirm) {
      this.S.confirm = null;
      this.renderConfirm();
      if (this.pending) this.renderAll();
      this.syncOverlayScope();
      return true;
    }
    if (this.S.menu) {
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
      return true;
    }
    if (this.S.sheet) {
      if (this.S.sheet === "write" && this.composer?.dismissTools()) return true;
      this.setSheet(null);
      return true;
    }
    if (this.S.editing) {
      this.requestEditExit("edit");
      return true;
    }
    if (this.S.searchOpen && !this.searchModal?.open) {
      this.toggleSearch(false);
      return true;
    }
    return false;
  }
  syncOverlayScope() {
    const needs = !this.sheetModal && !!(this.S.menu || this.S.confirm || (this.S.searchOpen && !this.searchModal?.open) || this.lightbox?.isOpen || this.S.editing);
    if (needs && !this.overlayScope && import_obsidian3.Scope && this.app?.keymap) {
      const scope = new import_obsidian3.Scope(this.app.scope);
      scope.register([], "Escape", () => this.handleBackAction() ? false : void 0);
      this.overlayScope = scope;
      this.app.keymap.pushScope(scope);
    } else if (!needs && this.overlayScope) {
      this.app?.keymap?.popScope(this.overlayScope);
      this.overlayScope = null;
    }
  }
  syncFabScroll(top, dy) {
    const fab = this.root?.querySelector(".ds-fab");
    const win = this.root?.ownerDocument?.defaultView;
    if (!fab) return;
    if (fab.classList?.contains?.("ds-write-trigger")) {
      fab.classList.remove("is-reading");
      return;
    }
    if (win) win.clearTimeout(this.fabIdleTimer);
    if (top <= 24 || dy < -6) {
      fab.classList.remove("is-reading");
      return;
    }
    if (dy > 10 && top > 40) {
      fab.classList.add("is-reading");
    }
    if (fab.classList.contains("is-reading") && win) {
      this.fabIdleTimer = win.setTimeout(() => {
        this.fabIdleTimer = 0;
        fab.classList.remove("is-reading");
      }, 900);
    }
  }
  maybeLoadMore() {
    if (!this.hasMoreDays || this.searchModal?.open || this.S.menu || (this.S.editing && this.S.sheet !== "edit")) return;
    const sc = this.contentEl;
    if (!sc || !sc.clientHeight || !sc.scrollHeight) return;
    if (sc.scrollHeight - (sc.scrollTop + sc.clientHeight) <= 360) {
      this.S.limit += 30;
      this.renderStream();
    }
  }
  draftKey() {
    const name = this.app?.vault?.getName?.() || "default";
    return `ds-draft:${name}`;
  }
  syncDraftIndicator() {
    const fab = this.root?.querySelector(".ds-fab");
    if (!fab) return;
    fab.classList.toggle("has-draft", !!(this.composer && !this.composer.empty()));
  }
  saveDraft() {
    const win = this.root?.ownerDocument?.defaultView;
    const ls = win?.localStorage;
    if (!ls || !this.composer) return;
    try {
      const draft = this.composer.exportDraft();
      if (draft) ls.setItem(this.draftKey(), JSON.stringify(draft));
      else ls.removeItem(this.draftKey());
    } catch {
    }
  }
  scheduleDraftSave() {
    const win = this.root?.ownerDocument?.defaultView;
    if (!win) {
      this.saveDraft();
      return;
    }
    win.clearTimeout(this.draftSaveTimer);
    this.draftSaveTimer = win.setTimeout(() => {
      this.draftSaveTimer = 0;
      this.saveDraft();
    }, 250);
  }
  clearDraft() {
    const win = this.root?.ownerDocument?.defaultView;
    if (win) win.clearTimeout(this.draftSaveTimer);
    this.draftSaveTimer = 0;
    try {
      win?.localStorage?.removeItem(this.draftKey());
    } catch {
    }
    this.syncDraftIndicator();
  }
  loadDraft() {
    const win = this.root?.ownerDocument?.defaultView;
    const ls = win?.localStorage;
    if (!ls || !this.composer) return false;
    try {
      const raw = ls.getItem(this.draftKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      const ok = this.composer.restoreDraft(parsed);
      this.syncDraftIndicator();
      return ok;
    } catch {
      return false;
    }
  }
  isMobileEditMode() {
    return !!((this.root?.classList?.contains("is-narrow") || this.root?.ownerDocument?.body?.classList?.contains("is-mobile")) && !this.searchModal?.open);
  }
  mountEditComposer(host, s, { sheet = false, inline = false } = {}) {
    this.editComposer?.destroy();
    this.editComposer = new Composer(host, {
      onChange: (state) => {
        if (!this.searchModal?.open) return;
        const card = host.closest(".ds-inline-edit");
        if (!card) return;
        card.querySelector(".ds-chead").innerHTML = `${s.time ? `<span class="ds-t">${esc(sectionTimeLabel(s))}</span>` : ""}`;
        let subEl = card.querySelector("h3.ds-sub");
        if (state.sub) {
          if (!subEl) {
            subEl = card.ownerDocument.createElement("h3");
            subEl.className = "ds-sub";
            card.querySelector(".ds-chead").after(subEl);
          }
          subEl.textContent = state.sub;
        } else subEl?.remove();
        const tags = dedupe([...state.tags, ...scanTags(state.body)]);
        const list = card.querySelector(".ds-tags");
        list.innerHTML = tags.map((tag) => `<span class="ds-tag">#${esc(tag)}</span>`).join("");
        list.hidden = !tags.length;
      },
      tagCounts: () => this.tagCounts(),
      dayStartHour: () => this.settings.dayStartHour,
      asr: () => this.plugin?.asr,
      asrLanguage: () => this.settings?.asrLanguage || "zh",
      weatherService: () => this.plugin?.weather,
      weatherConfig: () => ({ autoFetch: !!this.settings?.weatherAutoFetch, locationMode: this.settings?.weatherLocationMode || "city" }),
      previewFor: (st) => {
        const text = this.store.texts.get(s.path);
        if (text == null) return null;
        try {
          const body = resolveInlineImages(st.body, st.atts, (a, i) => `${this.store.attFolder}/${a.kind === "img" ? "IMG" : "\u5F55\u97F3"}_\u2026${i ? "_" + i : ""}.${a.ext}`);
          const out = planEdit(text, refOf(s), { sub: st.sub, body, tags: st.tags, mood: st.mood, weather: st.weather }, this.settings.dayStartHour, this.store.ownedFor(s.path));
          return { path: s.path, created: false, text: out, mark: sectionLines({ time: s.time, timeDate: s.timeDate, sub: st.sub || (s.time ? "" : s.sub), body, tags: st.tags, mood: st.mood, weather: st.weather }, !s.hdr).join("\n") };
        } catch {
          return null;
        }
      },
      submit: async (st) => {
        await this.store.edit(s, { sub: st.sub, body: st.body, tags: st.tags, mood: st.mood, weather: st.weather }, st.atts);
        this.S.editing = null;
        if (this.S.sheet === "edit") {
          this.editComposer?.destroy();
          this.editComposer = null;
          this.setSheet(null);
        }
        this.renderAll();
        this.toast("\u5DF2\u4FDD\u5B58");
      },
      cancel: () => {
        this.requestEditExit("edit");
      }
    }, "edit", { body: s.content, sub: s.sub, tags: s.tagLine, mood: s.mood || "", weather: s.weather || null, timeLabel: `${sectionTimeLabel(s) || "\u65E0\u65F6\u95F4"} \xB7 ${this.fmtDate(s.date)}`, hasHeader: !!s.hdr, inline, sheet });
  }
  setSheet(next) {
    const prev = this.S.sheet;
    if (prev === next) return;
    if (this.sheetModal) {
      const oldModal = this.sheetModal;
      this.sheetModal = null;
      oldModal.close();
    }
    this.S.sheet = next;
    this.S.showCal = next === "cal";
    this.root?.toggleClass?.("show-cal", next === "cal");
    this.root?.toggleClass?.("has-sheet", !!next);
    this.root?.querySelector(".ds-fab")?.classList.toggle("is-hidden", !!next);
    if (!next) {
      if (prev === "write" && this.composer?.isDictating?.()) void this.composer.stopRec(true);
      this.q(".ds-cal-preview")?.querySelectorAll?.("audio")?.forEach((a) => a.pause());
      this.root?.querySelector(".ds-backdrop")?.classList.remove("is-open");
      [".ds-write-sheet", ".ds-edit-sheet", ".ds-side", ".ds-atlas-sheet", ".ds-share-sheet", ".ds-reader-sheet"].forEach((sel) => {
        const el = this.q(sel);
        el?.classList.remove("is-open", "is-dragging", "is-input-focused");
        if (el) el.style.transform = "";
      });
      this.syncOverlayScope();
      return;
    }
    if (next === "write") {
      this.composer?.renderQuickTags();
      this.renderWriteContextBanner();
      void this.composer?.autoFetchWeatherIfEnabled?.();
    }
    if (next === "cal") {
      const allDays = this.store ? this.days() : [];
      const hasDay = (dt) => !!dt && allDays.some((d) => d.date === dt && (d.sections || []).length > 0);
      if (hasDay(this.S.date)) {
        this.calPreviewDate = this.S.date;
        this.S.month = this.S.date.slice(0, 7);
      } else if (!hasDay(this.calPreviewDate) || (this.S.month && !this.calPreviewDate.startsWith(this.S.month))) {
        this.calPreviewDate = this.pickCalPreviewDate(this.S.month) || this.pickCalPreviewDate();
      }
      if (this.store) this.renderMonth();
      this.renderCalPreview();
    }
    if (next === "atlas") {
      this.renderHub();
    }
    if (next === "share") {
      void this.renderShareSheet();
    }
    if (next === "reader") {
      this.renderReaderSheet();
    }
    if (next === "edit") {
      const s = this.S.editing ? this.section(this.S.editing) : null;
      const editHost = this.q(".ds-edit-composer");
      if (!s || !editHost) {
        this.S.editing = null;
        this.S.sheet = null;
        this.root?.toggleClass?.("has-sheet", false);
        this.root?.querySelector(".ds-fab")?.classList.remove("is-hidden");
        return;
      }
      this.mountEditComposer(editHost, s, { sheet: true, inline: false });
    }
    const sheetSel = next === "write" ? ".ds-write-sheet" : next === "edit" ? ".ds-edit-sheet" : next === "cal" ? ".ds-side" : next === "atlas" ? ".ds-atlas-sheet" : next === "share" ? ".ds-share-sheet" : next === "reader" ? ".ds-reader-sheet" : "";
    const sheetEl = sheetSel ? this.q(sheetSel) : null;
    const isFullWrite = next === "write" || next === "edit";
    const onShown = () => {
      if (next === "cal") {
        this.root?.ownerDocument?.defaultView?.requestAnimationFrame(() => this.renderHeat());
      }
      if (isFullWrite) {
        const activeComp = next === "edit" ? this.editComposer : this.composer;
        this.pendingCaretAlign = "end";
        this.syncViewport();
        this.root?.ownerDocument?.defaultView?.setTimeout(() => {
          if (this.S.sheet !== next) return;
          activeComp?.autosize();
          const ta = activeComp?.ta;
          if (ta) {
            ta.focus({ preventScroll: true });
            const end = ta.value.length;
            ta.setSelectionRange?.(end, end);
            activeComp?.scrollCaretIntoView?.(ta, { align: "end", pos: end });
          }
          this.scheduleKbChecks();
        }, 220);
      }
    };
    if (DiarySheetModal && this.app && sheetEl) {
      const modal = new DiarySheetModal(this.app, this, sheetEl, {
        modalClass: isFullWrite ? "is-write-modal" : "is-bottom-modal",
        onEscape: () => {
          if (next === "cal" && this.S.menu) {
            this.S.menu = null;
            this.renderStream();
            this.syncOverlayScope();
            return false;
          }
          if (next === "write" && this.composer?.dismissTools()) return false;
          if (next === "edit") {
            if (this.editComposer?.dismissTools()) return false;
            if (this.editComposer?.isDirty()) {
              this.requestEditExit("edit");
              return false;
            }
          }
          return true;
        },
        onShown,
        onClosed: () => {
          if (this.sheetModal !== modal) return;
          this.sheetModal = null;
          const wasEdit = this.S.sheet === "edit";
          const wasCal = this.S.sheet === "cal";
          if (wasCal) {
            this.q(".ds-cal-preview")?.querySelectorAll?.("audio")?.forEach((a) => a.pause());
            if (this.S.menu) this.S.menu = null;
          }
          this.S.sheet = null;
          this.S.showCal = false;
          this.root?.toggleClass?.("show-cal", false);
          this.root?.toggleClass?.("has-sheet", false);
          this.root?.querySelector(".ds-fab")?.classList.remove("is-hidden");
          if (wasEdit) {
            this.editComposer?.destroy();
            this.editComposer = null;
            this.S.editing = null;
          }
          this.syncOverlayScope();
        }
      });
      this.sheetModal = modal;
      this.syncOverlayScope();
      modal.open();
    } else {
      this.root?.querySelector(".ds-backdrop")?.classList.add("is-open");
      [".ds-write-sheet", ".ds-edit-sheet", ".ds-side", ".ds-atlas-sheet", ".ds-share-sheet", ".ds-reader-sheet"].forEach((sel) => {
        this.root?.querySelector(sel)?.classList.toggle("is-open", sel === sheetSel);
      });
      onShown();
      this.syncOverlayScope();
    }
  }
  bindSheetDrag(sheet) {
    if (!sheet) return;
    let startY = 0, dy = 0, dragging = false;
    sheet.addEventListener("pointerdown", (e) => {
      if (!sheet.classList.contains("is-open")) return;
      if (!e.target.closest(".ds-sheet-handle,.ds-sheet-head,.ds-sheet-write-head") || e.target.closest("button,input")) return;
      dragging = true;
      startY = e.clientY;
      dy = 0;
      sheet.classList.add("is-dragging");
      sheet.setPointerCapture?.(e.pointerId);
    });
    sheet.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.clientY - startY);
      sheet.style.transform = dy ? `translateY(${dy}px)` : "";
    });
    const finish = () => {
      if (!dragging) return;
      dragging = false;
      sheet.classList.remove("is-dragging");
      sheet.style.transform = "";
      if (dy > 80) {
        if (sheet.classList.contains("ds-edit-sheet") && this.editComposer?.isDirty()) this.requestEditExit("edit");
        else this.setSheet(null);
      }
    };
    sheet.addEventListener("pointerup", finish);
    sheet.addEventListener("pointercancel", finish);
  }
  async onOpen() {
    const c = this.contentEl;
    c.empty();
    c.addClass("ds-view");
    this.root = c.createDiv({ cls: "ds-root ds-scope" });
    this.applyPalette();
    this.root.innerHTML = `
      <div class="ds-wrap">
        <div class="ds-mhead">
          <button type="button" class="ds-calbtn ds-month-trigger" data-act="togglecal"><span class="ds-month-title"></span><span class="ds-month-sub"></span><span class="ds-month-chev" data-icon="chevron-down"></span></button>
          <div class="ds-head-actions">
            <div class="ds-search-slot"><div class="ds-searchbox"><button type="button" class="ds-searchbtn" data-act="togglesearch" aria-expanded="false"><span data-icon="search"></span><span class="ds-sr-only">\u641C\u7D22\u65E5\u8BB0</span></button><div class="ds-searchfield" aria-hidden="true"><label class="ds-search-label"><span class="ds-sr-only">\u641C\u7D22\u5185\u5BB9\u3001\u526F\u6807\u9898\u6216\u6807\u7B7E</span><input type="search" class="ds-q" placeholder="\u641C\u7D22\u65E5\u8BB0\u2026" enterkeyhint="search" disabled></label><button type="button" class="ds-searchclear" data-act="clearsearch" disabled hidden><span data-icon="x"></span><span class="ds-sr-only">\u6E05\u7A7A\u641C\u7D22</span></button></div></div></div>
            <button type="button" class="ds-icon-btn ds-atlas-trigger" data-act="toggleatlas"><span data-icon="compass"></span><span class="ds-sr-only">\u5E74\u9274\u4E0E\u56DE\u987E</span></button>
            <button type="button" class="ds-fab ds-write-trigger" data-act="openwrite"><span data-icon="pen-line"></span><span class="ds-write-lbl">\u5199\u65E5\u8BB0</span></button>
          </div>
        </div>
        <aside class="ds-side ds-sheet-mobile">
          <div class="ds-sheet-handle ds-only-narrow"></div>
          <div class="ds-sheet-head ds-only-narrow"><span class="ds-sheet-title">\u65E5\u5386</span><button type="button" class="ds-sheet-close" data-act="closesheet"><span data-icon="x"></span><span class="ds-sr-only">\u5173\u95ED</span></button></div>
          <div class="ds-side-body">
            <div class="ds-box ds-heatbox"><div class="ds-stats"></div><div class="ds-heat"></div></div>
            <div class="ds-box ds-calbox"><div class="ds-mcal"></div></div>
            <div class="ds-cal-preview ds-only-narrow"></div>
            <div class="ds-box ds-only-wide"><h5>\u7B5B\u9009</h5><div class="ds-chips ds-filterlist"></div></div>
            <div class="ds-box ds-only-wide ds-moodbox" hidden><h5>\u5FC3\u60C5</h5><div class="ds-chips ds-moodlist"></div></div>
            <div class="ds-box ds-only-wide"><h5>\u6807\u7B7E</h5><div class="ds-taglist"></div></div>
          </div>
        </aside>
        <main class="ds-main">
          <div class="ds-entry"><div class="ds-search-dock" hidden></div></div>
          <div class="ds-anchor"></div>
          <div class="ds-sticky"><div class="ds-filterbar" hidden></div></div>
          <div class="ds-stream-home"><div class="ds-stream"></div></div>
        </main>
      </div>
      <div class="ds-backdrop" data-act="closesheet"></div>
      <section class="ds-sheet ds-write-sheet" role="dialog" aria-modal="true" aria-label="\u5199\u65E5\u8BB0">
        <div class="ds-sheet-handle"></div>
        <div class="ds-write-ctx" hidden></div>
        <div class="ds-composer"></div>
      </section>
      <section class="ds-sheet ds-edit-sheet" role="dialog" aria-modal="true">
        <div class="ds-sheet-handle"></div>
        <div class="ds-edit-composer"></div>
      </section>
      <section class="ds-sheet ds-atlas-sheet" role="dialog" aria-modal="true">
        <div class="ds-sheet-handle"></div>
        <div class="ds-sheet-head"><span class="ds-sheet-title">\u65F6\u5149\u6863\u6848</span><button type="button" class="ds-sheet-close" data-act="closesheet"><span data-icon="x"></span><span class="ds-sr-only">\u5173\u95ED</span></button></div>
        <div class="ds-hub-tabs"></div>
        <div class="ds-sheet-body ds-atlas-body"></div>
      </section>
      <section class="ds-sheet ds-share-sheet" role="dialog" aria-modal="true">
        <div class="ds-sheet-handle"></div>
        <div class="ds-sheet-head"><span class="ds-sheet-title">\u751F\u6210\u5206\u4EAB\u957F\u56FE</span><button type="button" class="ds-sheet-close" data-act="closesheet"><span data-icon="x"></span><span class="ds-sr-only">\u5173\u95ED</span></button></div>
        <div class="ds-sheet-body ds-share-body"></div>
      </section>
      <section class="ds-sheet ds-reader-sheet" role="dialog" aria-modal="true">
        <div class="ds-sheet-handle"></div>
        <div class="ds-reader-head"></div>
        <div class="ds-sheet-body ds-reader-body"></div>
      </section>
      <div class="ds-toast" hidden></div>
      <div class="ds-confirm" hidden></div>
      <div class="ds-kb-probe" aria-hidden="true"></div>`;
    this.icons(this.root);
    this.containerEl.addClass("ds-leaf");
    this.toTopBtn = this.containerEl.createEl("button", { cls: "ds-totop", attr: { type: "button" } });
    (0, import_obsidian3.setIcon)(this.toTopBtn, "arrow-up");
    this.toTopBtn.createSpan({ cls: "ds-sr-only", text: "\u56DE\u5230\u9876\u90E8" });
    this.toTopBtn.addEventListener("click", () => {
      this.contentEl.scrollTo({ top: 0, behavior: "smooth" });
    });
    const headerTitle = this.containerEl.querySelector(".view-header-title");
    if (headerTitle) {
      this.onTitleClick = () => {
        if (this.contentEl.scrollTop > 0) this.contentEl.scrollTo({ top: 0, behavior: "smooth" });
      };
      headerTitle.addEventListener("click", this.onTitleClick);
    }
    this.contentEl.addEventListener("scroll", this.onScroll, { passive: true });
    this.lightbox = new Lightbox(this.containerEl, (path) => {
      const f = this.store.fileAt(path);
      if (f) void this.app.workspace.getLeaf("tab").openFile(f);
    }, () => this.syncOverlayScope(), {
      getState: (it) => ({
        featured: !!this.plugin?.data?.featuredPhotos?.[it.path],
        isDayCover: !!(it.date && this.plugin?.data?.dayCovers?.[it.date] === it.path)
      }),
      toggleFeatured: async (it) => {
        if (!it?.path || !this.plugin?.data) return;
        const map = this.plugin.data.featuredPhotos || (this.plugin.data.featuredPhotos = {});
        if (map[it.path]) delete map[it.path];
        else map[it.path] = true;
        await this.plugin.saveAll();
        if (this.S.sheet === "atlas" && this.hubTab === "gallery") this.renderGalleryTab();
        this.toast(map[it.path] ? "\u5DF2\u52A0\u5165\u7CBE\u9009\u7167\u7247" : "\u5DF2\u53D6\u6D88\u7CBE\u9009");
      },
      toggleDayCover: async (it) => {
        if (!it?.path || !it?.date || !this.plugin?.data) return;
        const map = this.plugin.data.dayCovers || (this.plugin.data.dayCovers = {});
        if (map[it.date] === it.path) {
          delete map[it.date];
          this.toast("\u5DF2\u53D6\u6D88\u5F53\u65E5\u5C01\u9762");
        } else {
          map[it.date] = it.path;
          this.toast(`\u5DF2\u8BBE\u4E3A ${it.date} \u5F53\u65E5\u5C01\u9762`);
        }
        await this.plugin.saveAll();
        this.renderStream();
        if (this.S.sheet === "atlas" && this.hubTab === "gallery") this.renderGalleryTab();
      },
      goToDate: (date) => {
        this.S.date = date;
        this.S.limit = 30;
        if (this.S.sheet) this.setSheet(null);
        this.renderAll();
        this.toTop();
      }
    });
    this.composer = new Composer(this.root.querySelector(".ds-composer"), {
      onChange: () => {
        this.syncDraftIndicator();
        this.scheduleDraftSave();
      },
      tagCounts: () => this.tagCounts(),
      dayStartHour: () => this.settings.dayStartHour,
      asr: () => this.plugin?.asr,
      asrLanguage: () => this.settings?.asrLanguage || "zh",
      weatherService: () => this.plugin?.weather,
      weatherConfig: () => ({ autoFetch: !!this.settings?.weatherAutoFetch, locationMode: this.settings?.weatherLocationMode || "city" }),
      previewFor: (st) => this.previewNew(st),
      close: () => {
        if (this.composer?.isDictating?.()) void this.composer.stopRec(true);
        this.saveDraft();
        this.syncDraftIndicator();
        this.setSheet(null);
      },
      submit: async (st) => {
        const now = /* @__PURE__ */ new Date();
        const wasBuji = !!st.buji;
        const r = await this.store.append(st.when || now, { sub: st.sub, body: st.body, tags: st.tags, mood: st.mood, weather: st.weather }, st.atts, wasBuji ? now : null);
        const dayObj = this.store.days.get(r.path);
        const newSec = dayObj?.sections?.[dayObj.sections.length - 1] || null;
        if (this.pendingTrackId && newSec && this.plugin?.data?.tracks) {
          const tr = this.plugin.data.tracks.find((x) => x.id === this.pendingTrackId);
          if (tr) {
            const lk = makeTrackLink(newSec);
            if (lk && !(tr.links || []).some((x) => sameTrackLink(x, lk))) {
              tr.links = tr.links || [];
              tr.links.push(lk);
              tr.updatedAt = Date.now();
              await this.plugin.saveAll();
            }
          }
          this.pendingTrackId = null;
        }
        if (this.pendingCapsuleId && this.plugin?.data?.capsules) {
          const cap = this.plugin.data.capsules.find((x) => x.id === this.pendingCapsuleId);
          if (cap) {
            cap.replyDate = r.date;
            cap.replyKey = newSec ? `${newSec.path}#${newSec.idx}` : "";
            await this.plugin.saveAll();
          }
          this.pendingCapsuleId = null;
        }
        this.renderWriteContextBanner();
        if (newSec && this.settings.autoEmbedNewEntries && this.settings.geminiApiKey && this.plugin?.ai) {
          void this.plugin.ai.syncVectors([newSec], this.plugin.data.aiExcluded || {}, this.aiConfig()).catch(() => {});
        }
        this.clearDraft();
        this.S.date = null;
        this.S.filter = "";
        this.S.tag = null;
        this.S.mood = null;
        this.S.q = "";
        this.root.querySelector(".ds-q").value = "";
        this.setSheet(null);
        this.renderAll();
        this.toast(`${wasBuji ? "\u5DF2\u8865\u8BB0\u5230" : "\u5DF2\u5199\u5165"} ${r.path}${r.created ? "\uFF08\u65B0\u5EFA\uFF09" : ""}`);
        this.flash(r.path);
      }
    }, "new");
    this.loadDraft();
    [".ds-write-sheet", ".ds-edit-sheet"].forEach((sel) => {
      const sheet = this.root.querySelector(sel);
      if (!sheet) return;
      sheet.addEventListener("focusin", (e) => {
        if (!e.target?.matches?.("textarea,input")) return;
        const win = this.root?.ownerDocument?.defaultView;
        win?.clearTimeout(this.focusOutTimer);
        sheet.classList.add("is-input-focused");
        if (e.target.matches("textarea.ds-body") && !this.pendingCaretAlign) {
          this.pendingCaretAlign = "center";
        }
        this.syncViewport();
        this.scheduleKbChecks();
        if (e.target.matches("textarea.ds-body") && win) {
          const ta = e.target;
          const activeComp = sheet.classList.contains("ds-edit-sheet") ? this.editComposer : this.composer;
          win.setTimeout(() => {
            if (this.root?.ownerDocument?.activeElement === ta) {
              activeComp?.scrollCaretIntoView?.(ta, { align: this.pendingCaretAlign || "center" });
            }
          }, 260);
        }
      });
      sheet.addEventListener("focusout", () => {
        const win = this.root?.ownerDocument?.defaultView;
        win?.clearTimeout(this.focusOutTimer);
        this.focusOutTimer = win ? win.setTimeout(() => {
          const ae = this.root?.ownerDocument?.activeElement;
          if (!ae || !sheet.contains(ae) || !ae.matches?.("textarea,input")) {
            sheet.classList.remove("is-input-focused");
            this.nativeKbH = 0;
            this.syncViewport();
            this.scheduleKbChecks();
          }
        }, 140) : 0;
      });
    });
    [".ds-write-sheet", ".ds-edit-sheet", ".ds-side"].forEach((sel) => this.bindSheetDrag(this.root.querySelector(sel)));
    const q = this.root.querySelector(".ds-q");
    q.addEventListener("input", () => {
      this.S.q = q.value;
      this.S.limit = 30;
      this.renderStream();
    });
    q.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !e.isComposing) {
        e.preventDefault();
        e.stopPropagation();
        if (this.S.confirm) {
          this.S.confirm = null;
          this.renderConfirm();
          this.syncOverlayScope();
          return;
        }
        this.toggleSearch(false);
      }
    });
    this.onSheetKeydown = (e) => {
      if (e.key === "Escape" && !e.isComposing && !this.sheetModal && this.S.sheet && !this.S.editing && !this.S.confirm) {
        if (this.S.sheet === "write" && this.composer?.dismissTools()) return;
        e.preventDefault();
        this.setSheet(null);
      }
    };
    this.root.ownerDocument.addEventListener("keydown", this.onSheetKeydown);
    const win = this.root.ownerDocument.defaultView;
    const vv = win?.visualViewport;
    this.vvHandler = () => this.syncViewport();
    if (vv) {
      vv.addEventListener("resize", this.vvHandler);
      vv.addEventListener("scroll", this.vvHandler);
    }
    this.onWinResize = () => this.syncViewport();
    win?.addEventListener("resize", this.onWinResize);
    this.kbEventHandler = (e) => {
      if (e?.type === "keyboardWillHide" || e?.type === "keyboardDidHide") {
        this.nativeKbH = 0;
      } else if (typeof e?.keyboardHeight === "number" && e.keyboardHeight > 0) {
        const winH = win?.innerHeight || 0;
        const dpr = win?.devicePixelRatio || 1;
        let h = e.keyboardHeight;
        if (winH > 0 && h > winH * 0.65 && dpr > 1.25) h = h / dpr;
        if (h > 80 && (!winH || h < winH * 0.75)) this.nativeKbH = Math.round(h);
      }
      this.syncViewport();
      this.scheduleKbChecks();
    };
    ["keyboardWillShow", "keyboardDidShow", "keyboardWillHide", "keyboardDidHide"].forEach((ev) => win?.addEventListener(ev, this.kbEventHandler));
    this.syncViewport();
    this.root.addEventListener("click", (e) => this.onClick(e));
    this.root.ownerDocument.addEventListener("click", this.onSearchOutside, true);
    const updateWidth = () => {
      const narrow = this.root.clientWidth < 760;
      this.root.toggleClass("is-narrow", narrow);
      this.root.toggleClass("is-compact", this.root.clientWidth < 480);
      this.containerEl.toggleClass("is-narrow", narrow);
      if (this.sheetModal?.containerEl) {
        this.sheetModal.containerEl.classList.toggle("is-narrow", narrow);
        this.sheetModal.containerEl.classList.toggle("is-compact", this.root.clientWidth < 480);
      }
      if (!narrow && this.S.sheet === "cal") this.setSheet(null);
      const heat = this.q(".ds-heat");
      if (heat?.clientWidth && heat.dataset.weeks !== String(this.heatWeeks())) this.renderHeat();
      this.syncViewport();
    };
    this.ro = new ResizeObserver(updateWidth);
    this.ro.observe(this.root);
    if (this.containerEl) this.ro.observe(this.containerEl);
    this.ro.observe(this.root.querySelector(".ds-heat"));
    updateWidth();
    this.off = this.store.onChange(() => {
      if (this.S.editing || this.S.confirm) {
        this.pending = true;
        return;
      }
      this.renderAll();
    });
    if (!this.store.loaded) await this.store.loadAll();
    this.renderAll();
  }
  async onClose() {
    this.saveDraft();
    const win = this.root?.ownerDocument?.defaultView;
    win?.clearTimeout(this.focusOutTimer);
    win?.clearTimeout(this.fabIdleTimer);
    win?.clearTimeout(this.draftSaveTimer);
    this.kbCheckTimers.forEach((id) => win?.clearTimeout(id));
    this.kbCheckTimers = [];
    if (this.sheetModal) {
      const m = this.sheetModal;
      this.sheetModal = null;
      m.close();
    }
    if (this.overlayScope) {
      this.app?.keymap?.popScope(this.overlayScope);
      this.overlayScope = null;
    }
    this.editExitDialog?.close();
    this.editExitDialog?.remove();
    this.root?.querySelectorAll("audio").forEach((audio) => audio.pause());
    this.searchMotionId++;
    this.searchAnimations.forEach((animation) => animation.cancel());
    this.searchModal?.close();
    this.searchModal?.remove();
    if (this.onSheetKeydown) this.root.ownerDocument.removeEventListener("keydown", this.onSheetKeydown);
    const vv = win?.visualViewport;
    if (vv && this.vvHandler) {
      vv.removeEventListener("resize", this.vvHandler);
      vv.removeEventListener("scroll", this.vvHandler);
    }
    if (win && this.onWinResize) win.removeEventListener("resize", this.onWinResize);
    if (win && this.kbEventHandler) {
      ["keyboardWillShow", "keyboardDidShow", "keyboardWillHide", "keyboardDidHide"].forEach((ev) => win.removeEventListener(ev, this.kbEventHandler));
    }
    this.syncKbObservers(false);
    if (this.onTitleClick) this.containerEl?.querySelector(".view-header-title")?.removeEventListener("click", this.onTitleClick);
    this.root.ownerDocument.removeEventListener("click", this.onSearchOutside, true);
    win?.clearTimeout(this.searchOutsideTimer);
    this.contentEl.removeEventListener("scroll", this.onScroll);
    this.toTopBtn?.remove();
    this.lightbox?.destroy();
    this.off?.();
    this.aiUnsub?.();
    this.aiUnsub = null;
    this.ro?.disconnect();
    this.composer?.destroy();
    this.editComposer?.destroy();
    this.root?.querySelectorAll("audio").forEach((a) => a.pause());
  }
  icons(el) {
    el.querySelectorAll("[data-icon]").forEach((x) => {
      const n = x.dataset.icon;
      if (!x.querySelector("svg") || x.classList.contains("ds-vplay")) (0, import_obsidian3.setIcon)(x, n);
    });
  }
  /* ---------------- 数据 ---------------- */
  isSearchInteraction(target) {
    return [".ds-main", ".ds-side", ".ds-calbtn", ".ds-atlas-trigger", ".ds-atlas-sheet", ".ds-share-sheet", ".ds-reader-sheet", ".ds-write-sheet", ".ds-edit-sheet", ".ds-fab", ".ds-confirm", ".ds-toast"].some((selector) => this.root.querySelector(selector)?.contains(target)) || !!this.sheetModal?.containerEl?.contains(target) || !!this.searchModal?.contains(target) || !!this.lightbox?.el.contains(target);
  }
  toggleSearch(open, restoreFocus = true) {
    if (!open && this.S.editing) {
      this.requestEditExit("search");
      return;
    }
    if (!open && this.S.confirm) return;
    if (open && this.S.sheet) this.setSheet(null);
    if (this.searchModal?.open || open && !this.root.classList.contains("is-narrow")) {
      this.toggleDesktopSearch(open, restoreFocus);
      return;
    }
    if (open === this.S.searchOpen) return;
    this.root.ownerDocument.defaultView.clearTimeout(this.searchOutsideTimer);
    this.searchOutsideTimer = 0;
    const box = this.root.querySelector(".ds-searchbox");
    const entry = this.root.querySelector(".ds-entry");
    const dock = this.root.querySelector(".ds-search-dock");
    const slot = this.root.querySelector(".ds-search-slot");
    const input = this.root.querySelector(".ds-q");
    const button = this.root.querySelector(".ds-searchbtn");
    const win = this.root.ownerDocument.defaultView;
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.searchAnimations.forEach((animation) => animation.cancel());
    this.searchAnimations = [];
    const motionId = ++this.searchMotionId;
    this.S.searchOpen = open;
    if (open) {
      const from = box.getBoundingClientRect();
      const fromHeight = entry.getBoundingClientRect().height;
      button.disabled = true;
      this.root.toggleClass("is-search-open", true);
      box.classList.add("is-open");
      dock.hidden = false;
      dock.appendChild(box);
      entry.style.height = "";
      input.disabled = false;
      this.root.querySelector(".ds-searchclear").disabled = false;
      this.root.querySelector(".ds-searchfield").setAttribute("aria-hidden", "false");
      button.setAttribute("aria-expanded", "true");
      button.classList.add("is-on");
      input.focus({ preventScroll: true });
      if (!reduced) {
        const to = box.getBoundingClientRect();
        const toHeight = entry.getBoundingClientRect().height;
        const options = { duration: 260, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
        entry.style.height = `${toHeight}px`;
        const surface = box.animate([
          { transform: `translate(${from.left - to.left}px,${from.top - to.top}px)`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: "999px" },
          { transform: "translate(0,0)", width: `${to.width}px`, height: `${to.height}px`, borderRadius: "999px" }
        ], options);
        const layout = entry.animate([{ height: `${fromHeight}px` }, { height: `${toHeight}px` }], options);
        this.searchAnimations = [surface, layout];
        layout.onfinish = () => {
          if (motionId !== this.searchMotionId) return;
          entry.style.height = "";
          this.searchAnimations = [];
        };
      }
      this.syncOverlayScope();
      return;
    }
    // 收起搜索：先在原位淡出并收起高度，完成后再把 36x36 搜索壳归位到顶栏，彻底避免挤压「11月 2026」闪动
    const fromHeight = entry.getBoundingClientRect().height;
    input.disabled = true;
    this.root.querySelector(".ds-searchclear").disabled = true;
    this.root.querySelector(".ds-searchfield").setAttribute("aria-hidden", "true");
    button.setAttribute("aria-expanded", "false");
    button.classList.remove("is-on");
    if (this.S.q) {
      this.S.q = "";
      this.S.limit = 30;
      input.value = "";
      this.renderStream();
    }
    const finishClose = () => {
      if (motionId !== this.searchMotionId) return;
      box.classList.remove("is-open");
      dock.hidden = true;
      slot.appendChild(box);
      this.root.toggleClass("is-search-open", false);
      entry.style.height = "";
      button.disabled = false;
      this.searchAnimations = [];
      if (restoreFocus) button.focus({ preventScroll: true });
    };
    if (reduced || fromHeight <= 0) {
      finishClose();
    } else {
      const options = { duration: 180, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
      entry.style.height = `${fromHeight}px`;
      const fade = box.animate([
        { opacity: 1, transform: "translateY(0)" },
        { opacity: 0, transform: "translateY(-4px)" }
      ], options);
      const collapse = entry.animate([{ height: `${fromHeight}px` }, { height: "0px" }], options);
      this.searchAnimations = [fade, collapse];
      collapse.onfinish = finishClose;
    }
    this.syncOverlayScope();
  }
  toggleDesktopSearch(open, restoreFocus = true) {
    if (this.searchModalClosing || open === this.S.searchOpen) return;
    const doc = this.root.ownerDocument, win = doc.defaultView;
    const box = this.root.querySelector(".ds-searchbox"), input = this.root.querySelector(".ds-q"), button = this.root.querySelector(".ds-searchbtn");
    const stream = this.root.querySelector(".ds-stream");
    const reduced = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    win.clearTimeout(this.searchOutsideTimer);
    this.searchOutsideTimer = 0;
    if (open) {
      this.S.searchOpen = true;
      this.searchSelected = null;
      const modal = doc.createElement("dialog");
      modal.className = "ds-search-modal";
      const labelId = `ds-search-${Math.random().toString(36).slice(2)}`;
      modal.setAttribute("aria-labelledby", labelId);
      modal.innerHTML = `<header class="ds-modal-head"><h2 class="ds-sr-only" id="${labelId}">\u641C\u7D22\u65E5\u8BB0</h2><div class="ds-modal-input"></div><button type="button" class="ds-modal-dismiss" data-act="closesearch">Esc<span class="ds-sr-only"> \u5173\u95ED\u641C\u7D22</span></button></header><div class="ds-modal-body"><div class="ds-modal-results" role="listbox" aria-labelledby="${labelId}"></div><section class="ds-modal-preview"></section></div><footer class="ds-modal-foot"><span class="ds-modal-count" aria-live="polite"></span><span>\u2191 \u2193 \u9009\u62E9\u65E5\u8BB0</span></footer>`;
      this.searchModal = modal;
      this.searchSnapshot = stream.cloneNode(true);
      this.searchSnapshot.className = "ds-search-snapshot";
      this.searchSnapshot.inert = true;
      stream.parentElement.insertBefore(this.searchSnapshot, stream);
      this.root.appendChild(modal);
      [".ds-confirm", ".ds-toast"].forEach((selector) => modal.appendChild(this.root.querySelector(selector)));
      if (this.lightbox) modal.appendChild(this.lightbox.el);
      modal.querySelector(".ds-modal-input").appendChild(box);
      modal.querySelector(".ds-modal-preview").appendChild(stream);
      this.root.classList.add("is-search-modal");
      box.classList.add("is-open");
      button.disabled = true;
      button.setAttribute("aria-expanded", "true");
      input.disabled = false;
      this.root.querySelector(".ds-searchclear").disabled = false;
      this.root.querySelector(".ds-searchfield").setAttribute("aria-hidden", "false");
      modal.addEventListener("cancel", (event) => {
        if (event.target !== modal) return;
        event.preventDefault();
        if (this.S.confirm) {
          this.S.confirm = null;
          this.renderConfirm();
          return;
        }
        if (this.S.editing) {
          if (this.editComposer?.dismissTools()) this.editComposer.ta.focus({ preventScroll: true });
          else this.requestEditExit("edit");
          return;
        }
        this.toggleSearch(false);
      });
      modal.addEventListener("click", (event) => {
        if (event.target !== modal) return;
        const r = modal.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) this.toggleSearch(false);
      });
      modal.addEventListener("keydown", (event) => {
        if (event.isComposing || event.target !== input || !["ArrowDown", "ArrowUp"].includes(event.key) || !this.searchResults.length || this.S.editing) return;
        event.preventDefault();
        const current = this.searchResults.findIndex((section) => `${section.path}#${section.idx}` === this.searchSelected);
        const next = current < 0 ? event.key === "ArrowDown" ? 0 : this.searchResults.length - 1 : (current + (event.key === "ArrowDown" ? 1 : -1) + this.searchResults.length) % this.searchResults.length;
        const section = this.searchResults[next];
        this.searchSelected = `${section.path}#${section.idx}`;
        this.renderStream();
        modal.querySelector(".ds-result.is-on")?.scrollIntoView({ block: "nearest" });
      });
      modal.showModal();
      this.renderStream();
      input.focus({ preventScroll: true });
      if (!reduced) this.searchAnimations = [modal.animate([{ opacity: 0, transform: "translateY(10px) scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 220, easing: "cubic-bezier(.22,.68,.18,1)" })];
      return;
    }
    const modal = this.searchModal;
    if (!modal) return;
    this.searchModalClosing = true;
    input.disabled = true;
    const finish = () => {
      modal.close();
      this.S.searchOpen = false;
      this.S.q = "";
      input.value = "";
      this.searchModal = null;
      this.searchModalClosing = false;
      this.searchSelected = null;
      this.searchResults = [];
      this.searchSnapshot?.remove();
      this.searchSnapshot = null;
      this.root.querySelector(".ds-search-slot").appendChild(box);
      this.root.querySelector(".ds-stream-home").appendChild(stream);
      [".ds-confirm", ".ds-toast"].forEach((selector) => this.root.appendChild(modal.querySelector(selector)));
      if (this.lightbox) this.containerEl.appendChild(this.lightbox.el);
      modal.remove();
      this.root.classList.remove("is-search-modal");
      box.classList.remove("is-open");
      button.disabled = false;
      button.setAttribute("aria-expanded", "false");
      this.root.querySelector(".ds-searchfield").setAttribute("aria-hidden", "true");
      this.searchAnimations = [];
      this.renderAll();
      if (restoreFocus) button.focus({ preventScroll: true });
    };
    this.searchAnimations.forEach((animation) => animation.cancel());
    if (reduced) finish();
    else {
      const animation = modal.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(5px) scale(.99)" }], { duration: 140, easing: "ease-out" });
      this.searchAnimations = [animation];
      animation.onfinish = finish;
    }
  }
  renderDesktopResults(days) {
    this.searchResults = days.flatMap((day) => day.sections);
    if (!this.searchResults.some((section) => `${section.path}#${section.idx}` === this.searchSelected)) {
      const first = this.S.q.trim() ? this.searchResults[0] : null;
      this.searchSelected = first ? `${first.path}#${first.idx}` : null;
    }
    const label = (text) => highlight(`>${esc(text)}<`, this.S.q).slice(1, -1);
    this.searchModal.querySelector(".ds-modal-results").innerHTML = days.length ? days.map((day) => `<div class="ds-results-day">${this.dayLabel(day.date)}</div>${day.sections.map((section) => {
      const key = `${section.path}#${section.idx}`, text = section.text.replace(/\s+/g, " ").trim(), title = section.sub || text.slice(0, 30) || "\u65E5\u8BB0", excerpt = section.sub ? text.slice(0, 110) : text.slice(30, 125);
      return `<button type="button" class="ds-result${key === this.searchSelected ? " is-on" : ""}" role="option" aria-selected="${key === this.searchSelected}" data-resultkey="${esc(key)}"><span class="ds-result-title">${label(title)}</span><time>${esc(sectionTimeLabel(section))}</time>${excerpt ? `<span class="ds-result-excerpt">${label(excerpt)}</span>` : ""}</button>`;
    }).join("")}`).join("") : '<div class="ds-results-empty">\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u65E5\u8BB0<br><span>\u6362\u4E2A\u5173\u952E\u8BCD\u8BD5\u8BD5</span></div>';
    this.searchModal.querySelector(".ds-modal-count").textContent = `${this.searchResults.length} \u6761\u65E5\u8BB0`;
    return this.searchResults.find((section) => `${section.path}#${section.idx}` === this.searchSelected) || null;
  }
  endEditing() {
    this.S.editing = null;
    if (this.S.sheet === "edit") {
      this.editComposer?.destroy();
      this.editComposer = null;
      this.setSheet(null);
    }
    if (this.pending) this.renderAll();
    else this.renderStream();
    this.syncOverlayScope();
  }
  requestEditExit(intent = "edit") {
    const editor = this.editComposer;
    if (!this.S.editing || !editor || editor.busy || this.editExitDialog?.open) return;
    const complete = () => {
      if (intent === "search") this.toggleSearch(false);
      else {
        const card = this.root.querySelector(".ds-stream .ds-card");
        if (card) { card.tabIndex = -1; card.focus({ preventScroll: true }); }
      }
    };
    if (!editor.isDirty()) {
      this.endEditing();
      complete();
      return;
    }
    const doc = this.root.ownerDocument, previousFocus = doc.activeElement;
    const dialog = doc.createElement("dialog");
    dialog.className = "ds-edit-exit";
    const titleId = `ds-edit-exit-${Math.random().toString(36).slice(2)}`;
    dialog.setAttribute("aria-labelledby", titleId);
    dialog.innerHTML = `<h3 id="${titleId}">\u8981\u4FDD\u5B58\u8FD9\u6B21\u4FEE\u6539\u5417\uFF1F</h3><p>\u8FD9\u6761\u65E5\u8BB0\u6709\u5C1A\u672A\u4FDD\u5B58\u7684\u4FEE\u6539\u3002</p><p class="ds-edit-exit-error" role="alert" hidden></p><div class="ds-edit-exit-actions"><button type="button" data-edit-choice="continue">\u7EE7\u7EED\u7F16\u8F91</button><button type="button" data-edit-choice="discard">\u653E\u5F03\u4FEE\u6539</button><button type="button" data-edit-choice="save">\u4FDD\u5B58\u66F4\u6539</button></div>`;
    (this.sheetModal?.containerEl || this.searchModal || this.root).appendChild(dialog);
    this.editExitDialog = dialog;
    const close = (refocus) => {
      dialog.close();
      dialog.remove();
      this.editExitDialog = null;
      this.editExitBusy = false;
      if (refocus) (previousFocus?.isConnected ? previousFocus : editor.ta).focus({ preventScroll: true });
    };
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (!this.editExitBusy) close(true);
    });
    dialog.addEventListener("click", async (event) => {
      const choice = event.target.closest("[data-edit-choice]")?.dataset.editChoice;
      if (!choice || this.editExitBusy) return;
      event.stopPropagation();
      if (choice === "continue") { close(true); return; }
      if (choice === "discard") { close(false); this.endEditing(); complete(); return; }
      this.editExitBusy = true;
      dialog.querySelectorAll("button").forEach((button) => button.disabled = true);
      const saved = await editor.send();
      if (saved) { close(false); complete(); }
      else {
        this.editExitBusy = false;
        dialog.querySelectorAll("button").forEach((button) => button.disabled = false);
        const error = dialog.querySelector(".ds-edit-exit-error");
        error.textContent = "\u4FDD\u5B58\u6CA1\u6709\u6210\u529F\uFF0C\u4FEE\u6539\u4ECD\u7136\u4FDD\u7559\u3002\u4F60\u53EF\u4EE5\u91CD\u8BD5\u6216\u7EE7\u7EED\u7F16\u8F91\u3002";
        error.hidden = false;
      }
    });
    dialog.showModal();
    dialog.querySelector('[data-edit-choice="continue"]').focus();
    if (!doc.defaultView.matchMedia("(prefers-reduced-motion: reduce)").matches) dialog.animate([{ opacity: 0, transform: "translateY(5px) scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 160, easing: "ease-out" });
  }
  days() {
    return this.store.list();
  }
  allSections() {
    return this.days().flatMap((d) => d.sections);
  }
  tagCounts() {
    const c = {};
    this.allSections().forEach((s) => (s.allTags || s.tags).forEach((t) => c[t] = (c[t] || 0) + 1));
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  moodCounts() {
    const c = {};
    this.allSections().forEach((s) => {
      if (s.mood) c[s.mood] = (c[s.mood] || 0) + 1;
    });
    return Object.entries(c).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }
  filters() {
    const months = [...new Set(this.days().map((d) => d.date.slice(0, 7)))];
    const nowY = String((/* @__PURE__ */ new Date()).getFullYear());
    return [
      { key: "", label: "\u5168\u90E8", fn: () => true },
      ...months.slice(0, 6).map((m) => ({ key: "m:" + m, label: m.startsWith(nowY) ? `${+m.slice(5)}\u6708` : `${m.slice(2, 4)}\u5E74${+m.slice(5)}\u6708`, fn: (s) => s.date.startsWith(m) })),
      { key: "f:img", label: "\u6709\u56FE\u7247", fn: (s) => s.hasImg },
      { key: "f:voice", label: "\u6709\u8BED\u97F3", fn: (s) => s.hasVoice },
      { key: "f:buji", label: "\u8865\u8BB0", fn: (s) => s.buji }
    ];
  }
  fdef(k2) {
    const found = this.filters().find((f) => f.key === k2);
    if (found) return found;
    if (typeof k2 === "string" && /^m:\d{4}-\d{2}$/.test(k2)) {
      const ym = k2.slice(2);
      const nowY = String((/* @__PURE__ */ new Date()).getFullYear());
      const label = ym.startsWith(nowY) ? `${+ym.slice(5)}\u6708` : `${ym.slice(0, 4)}\u5E74${+ym.slice(5)}\u6708`;
      return { key: k2, label, fn: (s) => s.date.startsWith(ym) };
    }
    return this.filters()[0];
  }
  aiConfig() {
    return {
      apiKey: this.settings?.geminiApiKey || "",
      baseUrl: this.settings?.geminiBaseUrl || "https://generativelanguage.googleapis.com",
      qaModel: this.settings?.qaModel || "gemini-3.5-flash-lite",
      reviewModel: this.settings?.reviewModel || "gemini-4-hydrogen"
    };
  }
  async runSemanticSearch() {
    const q = this.S.q.trim();
    if (!q || !this.semanticMode || !this.plugin?.ai) {
      this.semanticHitKeys = null;
      this.semanticQuery = "";
      this.renderStream();
      return;
    }
    this.semanticBusy = true;
    this.semanticQuery = q;
    this.renderStream();
    try {
      const hits = await this.plugin.ai.hybridSearch(q, this.allSections(), this.plugin.data.aiExcluded || {}, this.aiConfig(), { limit: 40 });
      if (this.S.q.trim() !== q) return;
      this.semanticHitKeys = new Map(hits.map((h) => [h.key, h]));
    } catch (err) {
      this.semanticHitKeys = null;
      this.toast(`\u8BED\u4E49\u641C\u7D22\u5931\u8D25\uFF1A${err?.message || err}`);
    } finally {
      this.semanticBusy = false;
      this.renderStream();
    }
  }
  visibleDays() {
    const q = this.S.q.trim().toLowerCase(), pass = this.fdef(this.S.filter).fn;
    const nf = this.settings.newestFirst;
    const useSem = this.semanticMode && q && this.semanticQuery.toLowerCase() === q && this.semanticHitKeys;
    const ds = this.days().filter((d) => !this.S.date || d.date === this.S.date).map((d) => ({ ...d, sections: d.sections.filter((s) => pass(s) && (!this.S.tag || (s.allTags || s.tags).includes(this.S.tag)) && (!this.S.mood || s.mood === this.S.mood) && (!q || (useSem ? this.semanticHitKeys.has(entryVectorKey(s)) : `${s.sub} ${s.mood || ""} ${formatWeatherLabel(s.weather)} ${s.text} ${(s.allTags || s.tags).map((t) => "#" + t).join(" ")}`.toLowerCase().includes(q)))) })).filter((d) => d.sections.length);
    for (const d of ds) if (nf) d.sections = [...d.sections].reverse();
    return nf ? ds : ds.reverse();
  }
  section(key) {
    const i = key.lastIndexOf("#");
    const d = this.store.days.get(key.slice(0, i));
    return d?.sections[+key.slice(i + 1)] || null;
  }
  previewNew(st) {
    const now = /* @__PURE__ */ new Date();
    const w = st.when || now;
    const date = logicalDate(w, this.settings.dayStartHour);
    const path = this.store.pathFor(date);
    const existing = this.store.texts.get(path) ?? null;
    const body = resolveInlineImages(st.body, st.atts, (a, i) => `${this.store.attFolder}/${a.kind === "img" ? "IMG" : "\u5F55\u97F3"}_\u2026${i ? "_" + i : ""}.${a.ext}`);
    const entry = { ...entryTime(w, this.settings.dayStartHour, st.buji ? now : null), sub: st.sub, body, tags: st.tags, mood: st.mood, weather: st.weather };
    return { path, created: existing == null, text: planAppend(existing, date, entry, this.settings.sourceValue, this.settings.dayStartHour, this.store.ownedFor(path)), mark: sectionLines(entry).join("\n") };
  }
  /* ---------------- 渲染 ---------------- */
  renderAll() {
    this.pending = false;
    this.renderStats();
    this.renderChips();
    this.renderHeat();
    this.renderMonth();
    this.renderStream();
    this.syncHubReminderDot();
    if (this.S.sheet === "atlas") this.renderHub();
    this.composer?.renderQuickTags();
  }
  openHub(tab = "atlas") {
    this.hubTab = tab;
    if (this.S.sheet === "atlas") this.renderHub();
    else this.setSheet("atlas");
  }
  syncHubReminderDot() {
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const rem = countHubReminders(this.plugin?.data?.tracks, this.plugin?.data?.capsules, todayLog);
    this.root?.querySelector(".ds-atlas-trigger")?.classList.toggle("has-dot", rem.total > 0);
  }
  renderHub(forceShuffle = false) {
    const tabsEl = this.q(".ds-hub-tabs");
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const rem = countHubReminders(this.plugin?.data?.tracks, this.plugin?.data?.capsules, todayLog);
    if (tabsEl) {
      const defs = [
        ["atlas", "\u5E74\u9274", 0],
        ["gallery", "\u753B\u67B6", 0],
        ["tracks", "\u7EBF\u7D22", rem.dueTracks],
        ["capsules", "\u80F6\u56CA", rem.dueCapsules],
        ["ai", "AI", 0]
      ];
      tabsEl.innerHTML = defs.map(([id, label, badge]) => `<button type="button" class="ds-hub-tab${this.hubTab === id ? " is-on" : ""}" data-hubtab="${id}">${esc(label)}${badge > 0 ? `<span class="ds-hub-badge">${badge}</span>` : ""}</button>`).join("");
    }
    if (this.hubTab === "gallery") this.renderGalleryTab();
    else if (this.hubTab === "tracks") this.renderTracksTab();
    else if (this.hubTab === "capsules") this.renderCapsulesTab();
    else if (this.hubTab === "ai") this.renderAiTab();
    else this.renderAtlas(forceShuffle);
  }
  renderAiTab() {
    const body = this.q(".ds-atlas-body");
    if (!body) return;
    if (!this.aiUnsub && this.plugin?.ai) {
      this.aiUnsub = this.plugin.ai.subscribe(() => {
        if (this.S.sheet === "atlas" && this.hubTab === "ai") this.renderAiTab();
      });
    }
    const ai = this.plugin?.ai;
    const cfg = this.aiConfig();
    const hasKey = !!cfg.apiKey.trim();
    const stats = ai ? ai.statsFor(this.allSections(), this.plugin?.data?.aiExcluded || {}) : { eligible: 0, indexed: 0, pending: 0, excluded: 0, indexing: false, progress: { done: 0, total: 0 } };
    const fmtUsage = (u, model) => {
      if (!u) return model ? esc(model) : "";
      const cost = u.estimatedCostUsd > 0 ? ` \xB7 \u7EA6 $${u.estimatedCostUsd.toFixed(4)}` : "";
      return `${esc(model || "")} \xB7 ${u.totalTokens.toLocaleString()} tokens${cost}`;
    };
    const renderCits = (cits) => (cits || []).length ? `<div class="ds-ai-cits">${cits.map((c) => `<button type="button" class="ds-ai-cit" data-date="${esc(c.date)}"><b>${esc(c.date)}${c.time ? " " + esc(c.time) : ""}</b><span>\u201C${esc(c.quote)}\u201D</span></button>`).join("")}</div>` : "";
    const qaList = this.plugin?.data?.qaHistory || [];
    const latestQa = qaList[0] || null;
    const revList = this.plugin?.data?.aiReviews || [];
    const latestRev = revList[0] || null;
    const indexHtml = `<div class="ds-rand-card ds-ai-idxcard">
      <div class="ds-tb-meta">
        <b>\u8BED\u4E49\u5411\u91CF\u5E95\u5EA7</b>
        <span class="ds-sp"></span>
        <span>\u5DF2\u7D22\u5F15 ${stats.indexed} / ${stats.eligible} \u7BC7${stats.excluded ? ` \xB7 \u5DF2\u6392\u9664 ${stats.excluded} \u7BC7` : ""}</span>
      </div>
      ${!hasKey ? '<div class="ds-muted">\u8BF7\u5148\u5728\u300C\u8BBE\u7F6E \u2192 \u65E5\u8BB0\u6D41 \u2192 Gemini AI \u4E0E\u8BED\u4E49\u5411\u91CF\u300D\u4E2D\u586B\u5199 Gemini API Key\u3002\u5411\u91CF\u4EC5\u7F13\u5B58\u5728\u672C\u673A IndexedDB\uFF0C\u4E0D\u540C\u6B65\u7B14\u8BB0\u5E93\u3002</div>' : `<div class="ds-rand-foot">
        ${stats.indexing ? `<span class="ds-atlas-sub">\u7D22\u5F15\u4E2D ${stats.progress.done}/${stats.progress.total}\u2026</span><button type="button" class="ds-asr-btn is-subtle" data-act="ai-idx-cancel">\u53D6\u6D88</button>` : `<button type="button" class="ds-asr-btn is-primary" data-act="ai-idx-sync"${!stats.pending ? " disabled" : ""}>${stats.pending ? `\u8865\u9F50\u7D22\u5F15 (${stats.pending})` : "\u7D22\u5F15\u5DF2\u5B8C\u6574"}</button>`}
      </div>`}
    </div>`;
    const qaHtml = `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>\u6709\u636E\u53EF\u67E5\u7684\u65E5\u8BB0\u63D0\u95EE</h5><span class="ds-atlas-sub">${esc(cfg.qaModel)}</span></div>
      <div class="ds-w-search">
        <input type="text" class="ds-mood-inp ds-ai-qainp" placeholder="\u5411\u4F60\u7684\u5168\u5E93\u65E5\u8BB0\u63D0\u95EE\uFF08\u5982\uFF1A\u6211\u6700\u8FD1\u4E3A\u4EC0\u4E48\u5BB9\u6613\u7126\u8651\uFF1F\uFF09" value="${esc(this.aiQaInput)}">
        <button type="button" class="ds-asr-btn is-primary" data-act="ai-ask"${!hasKey || this.aiQaBusy ? " disabled" : ""}>${this.aiQaBusy ? "\u68C0\u7D22\u4E2D\u2026" : "\u63D0\u95EE"}</button>
      </div>
      ${latestQa ? `<div class="ds-rand-card ds-ai-anscard">
        <div class="ds-tb-meta"><b>${esc(latestQa.question)}</b><span class="ds-sp"></span>${!latestQa.sufficient ? '<span class="ds-tb-badge">\u8BC1\u636E\u4E0D\u8DB3</span>' : ""}</div>
        <div class="ds-tb-text ds-cap-body">${esc(latestQa.answer)}</div>
        ${latestQa.insufficiencyNote ? `<div class="ds-muted">${esc(latestQa.insufficiencyNote)}</div>` : ""}
        ${renderCits(latestQa.citations)}
        <div class="ds-ai-usage">\u53EC\u56DE ${latestQa.retrievedCount} \u7BC7 \xB7 ${fmtUsage(latestQa.usage, latestQa.modelUsed)}</div>
      </div>` : ""}
    </div>`;
    const revSec = (title, items) => items?.length ? `<div class="ds-ai-rsec"><h6>${esc(title)}</h6>${items.map((it) => `<div class="ds-ai-ritem"><b>${esc(it.title)}</b><p>${esc(it.summary)}</p>${renderCits(it.citations)}</div>`).join("")}</div>` : "";
    const revHtml = `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>AI \u5468\u671F\u4E0E\u8DE8\u671F\u56DE\u987E</h5><span class="ds-atlas-sub">${esc(cfg.reviewModel)}</span></div>
      <div class="ds-chips">${AI_REVIEW_RANGES.map(([k, lb]) => `<button type="button" class="ds-chip${this.aiReviewRange === k ? " is-on" : ""}" data-airevrange="${k}">${esc(lb)}</button>`).join("")}</div>
      <div class="ds-w-search">
        <input type="text" class="ds-mood-inp ds-ai-revtopic" placeholder="\u53EF\u9009\u805A\u7126\u4E3B\u9898\uFF08\u7559\u7A7A\u5219\u5168\u91CF\u68B3\u7406\uFF09" value="${esc(this.aiReviewTopic)}">
        <button type="button" class="ds-asr-btn is-primary" data-act="ai-review"${!hasKey || this.aiReviewBusy ? " disabled" : ""}>${this.aiReviewBusy ? "\u751F\u6210\u4E2D\u2026" : "\u751F\u6210\u56DE\u987E"}</button>
      </div>
      ${latestRev ? `<div class="ds-rand-card ds-ai-revcard">
        <div class="ds-tb-meta"><span class="ds-tb-badge">${esc(latestRev.rangeLabel)}${latestRev.focusTopic ? " \xB7 " + esc(latestRev.focusTopic) : ""}</span><span>\u57FA\u4E8E ${latestRev.sampledCount}/${latestRev.entryCount} \u7BC7</span></div>
        <div class="ds-trk-name">${esc(latestRev.content?.headline || "")}</div>
        ${revSec("\u53CD\u590D\u51FA\u73B0\u7684\u4E3B\u9898", latestRev.content?.recurringThemes)}
        ${revSec("\u53CD\u590D\u51FA\u73B0\u7684\u4EBA", latestRev.content?.recurringPeople)}
        ${revSec("\u8BA1\u5212\u4E0E\u51B3\u5B9A\u6F14\u53D8", latestRev.content?.plansAndDecisions)}
        ${revSec("\u6D88\u8017\u4E0E\u677E\u5F1B\u6765\u6E90", latestRev.content?.worriesAndEnergizers)}
        ${latestRev.content?.gentleReflection ? `<div class="ds-ai-refl">${esc(latestRev.content.gentleReflection)}</div>` : ""}
        <div class="ds-ai-usage">${fmtUsage(latestRev.usage, latestRev.modelUsed)}</div>
      </div>` : ""}
    </div>`;
    body.innerHTML = `${indexHtml}${qaHtml}${revHtml}`;
    body.querySelector(".ds-ai-qainp")?.addEventListener("input", (ev) => { this.aiQaInput = ev.target.value; });
    body.querySelector(".ds-ai-qainp")?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" && !ev.isComposing && hasKey && !this.aiQaBusy) {
        ev.preventDefault();
        void this.runAiAsk();
      }
    });
    body.querySelector(".ds-ai-revtopic")?.addEventListener("input", (ev) => { this.aiReviewTopic = ev.target.value; });
  }
  async runAiAsk() {
    const q = (this.q(".ds-ai-qainp")?.value || this.aiQaInput || "").trim();
    this.aiQaInput = q;
    if (!q || this.aiQaBusy || !this.plugin?.ai) return;
    this.aiQaBusy = true;
    this.renderAiTab();
    try {
      const rec = await this.plugin.ai.askQuestion(q, this.allSections(), this.plugin.data.aiExcluded || {}, this.aiConfig());
      this.plugin.data.qaHistory = [rec, ...(this.plugin.data.qaHistory || [])].slice(0, 20);
      await this.plugin.saveAll();
    } catch (err) {
      new import_obsidian3.Notice(`\u63D0\u95EE\u5931\u8D25\uFF1A${err?.message || err}`);
    } finally {
      this.aiQaBusy = false;
      if (this.S.sheet === "atlas" && this.hubTab === "ai") this.renderAiTab();
    }
  }
  async runAiReview() {
    if (this.aiReviewBusy || !this.plugin?.ai) return;
    const topic = (this.q(".ds-ai-revtopic")?.value || this.aiReviewTopic || "").trim();
    this.aiReviewTopic = topic;
    this.aiReviewBusy = true;
    this.renderAiTab();
    try {
      const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
      const rec = await this.plugin.ai.generateCrossReview({ rangeKey: this.aiReviewRange, focusTopic: topic }, this.allSections(), this.plugin.data.aiExcluded || {}, todayLog, this.aiConfig());
      this.plugin.data.aiReviews = [rec, ...(this.plugin.data.aiReviews || [])].slice(0, 12);
      await this.plugin.saveAll();
    } catch (err) {
      new import_obsidian3.Notice(`\u751F\u6210\u56DE\u987E\u5931\u8D25\uFF1A${err?.message || err}`);
    } finally {
      this.aiReviewBusy = false;
      if (this.S.sheet === "atlas" && this.hubTab === "ai") this.renderAiTab();
    }
  }
  openReader(sectionKey) {
    if (!this.section(sectionKey)) return;
    this.readerKey = sectionKey;
    this.readerEchoOpen = false;
    this.setSheet("reader");
    const ai = this.plugin?.ai;
    if (ai && !ai.loaded) {
      void ai.ensureCache().then(() => {
        if (this.S.sheet === "reader" && this.readerKey === sectionKey) this.renderReaderSheet();
      });
    }
  }
  renderReaderSheet() {
    const head = this.q(".ds-reader-head");
    const body = this.q(".ds-reader-body");
    const s = this.readerKey ? this.section(this.readerKey) : null;
    if (!head || !body || !s) return;
    const serif = !!this.settings.readingSerif;
    const rSize = Number(this.settings.readingFontSize) || 15;
    const rLh = Number(this.settings.readingLineHeight) || 1.8;
    head.innerHTML = `<button type="button" class="ds-write-back" data-act="closesheet"><span data-icon="arrow-left"></span><span class="ds-sr-only">\u8FD4\u56DE</span></button>
      <span class="ds-reader-date">${esc(this.fmtDate(s.date))}${s.time ? " \xB7 " + esc(sectionTimeLabel(s)) : ""}</span>
      <span class="ds-sp"></span>
      <button type="button" class="ds-asr-btn${serif ? " is-primary" : ""}" data-act="reader-serif">\u886C\u7EBF</button>
      <button type="button" class="ds-asr-btn" data-act="reader-size" data-delta="-1">A-</button>
      <button type="button" class="ds-asr-btn" data-act="reader-size" data-delta="1">A+</button>
      <button type="button" class="ds-asr-btn" data-act="reader-lh">${rLh.toFixed(1)}</button>`;
    this.icons(head);
    const subClean = s.buji ? s.sub.replace(/^\u8865\u8BB0\s*[·|｜:\uFF1A-]?\s*/, "") : s.sub;
    const wText = formatWeatherLabel(s.weather);
    const metaParts = [s.mood, wText].filter(Boolean);
    const ctx = { resolve: (l) => this.store.resolve(l, s.path) };
    const rendered = renderMarkdown(s.content, ctx);
    const tags = s.allTags || s.tags || [];
    const ai = this.plugin?.ai;
    const echoes = ai?.loaded ? findSimilarOldEntries(s, this.allSections(), ai.cache, this.plugin?.data?.aiExcluded || {}, { minDaysApart: 30, limit: 2, minSim: 0.55 }) : [];
    const echoHtml = echoes.length ? `<div class="ds-echo-box">
      <button type="button" class="ds-echo-toggle" data-act="reader-echo-toggle"><span>\u65E7\u5377\u56DE\u54CD \xB7 ${echoes.length} \u7BC7\u76F8\u4F3C\u65E7\u65E5\u8BB0\uFF08\u672C\u5730\u5411\u91CF\uFF09</span><span data-icon="${this.readerEchoOpen ? "chevron-up" : "chevron-down"}"></span></button>
      ${this.readerEchoOpen ? `<div class="ds-tb-list">${echoes.map((e) => `<button type="button" class="ds-tb-card" data-readkey="${esc(`${e.section.path}#${e.section.idx}`)}">
        <div class="ds-tb-meta"><span class="ds-tb-badge">${Math.round(e.similarity * 100)}% \u76F8\u4F3C</span><span>${esc(e.section.date)}${e.section.mood ? " \xB7 " + esc(e.section.mood) : ""}</span></div>
        <div class="ds-tb-text">${esc(sectionCopyText(e.section).replace(/\s+/g, " ").slice(0, 110))}</div>
      </button>`).join("")}</div>` : ""}
    </div>` : "";
    body.innerHTML = `<article class="ds-reader-article" style="--ds-read-size:${rSize}px;--ds-read-lh:${rLh}">
      ${metaParts.length ? `<div class="ds-reader-meta">${esc(metaParts.join(" \xB7 "))}</div>` : ""}
      ${subClean ? `<h2 class="ds-reader-title">${esc(subClean)}</h2>` : ""}
      <div class="ds-body ds-reader-prose">${rendered}</div>
      ${tags.length ? `<div class="ds-tags ds-reader-tags">${tags.map((t) => `<button type="button" class="ds-tag" data-tag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>` : ""}
      ${echoHtml}
    </article>`;
    this.icons(body);
    this.wireMedia(body);
  }
  renderGalleryTab() {
    const body = this.q(".ds-atlas-body");
    if (!body) return;
    const featuredMap = this.plugin?.data?.featuredPhotos || {};
    const coversMap = this.plugin?.data?.dayCovers || {};
    const allPhotos = collectGalleryPhotos(this.days(), (l, p) => this.store.resolve(l, p), featuredMap, coversMap);
    const featCount = allPhotos.filter((p) => p.featured).length;
    const shown = this.galleryOnlyFeatured ? allPhotos.filter((p) => p.featured) : allPhotos;
    if (!allPhotos.length) {
      body.innerHTML = '<div class="ds-empty">\u65E5\u8BB0\u91CC\u8FD8\u6CA1\u6709\u7167\u7247\u3002\u5199\u65E5\u8BB0\u65F6\u63D2\u5165\u56FE\u7247\u540E\uFF0C\u8FD9\u91CC\u4F1A\u81EA\u52A8\u6C47\u603B\u6210\u7167\u7247\u753B\u67B6\u3002</div>';
      return;
    }
    body.innerHTML = `<div class="ds-gal-bar">
        <button type="button" class="ds-chip${!this.galleryOnlyFeatured ? " is-on" : ""}" data-act="gal-all">\u5168\u90E8\u7167\u7247<i>${allPhotos.length}</i></button>
        <button type="button" class="ds-chip${this.galleryOnlyFeatured ? " is-on" : ""}" data-act="gal-feat">\u7CBE\u9009\u7167\u7247<i>${featCount}</i></button>
      </div>
      ${shown.length ? `<div class="ds-gal-grid">${shown.map((p, idx) => `<button type="button" class="ds-gal-tile" data-galidx="${idx}">
        <img loading="lazy" decoding="async" alt="" src="${esc(p.url)}">
        <span class="ds-gal-date">${esc(p.date.slice(5))}</span>
        ${p.featured || p.isDayCover ? `<span class="ds-gal-flags">${p.featured ? '<span class="ds-gal-flag is-star">\u2605</span>' : ""}${p.isDayCover ? '<span class="ds-gal-flag">\u5C01\u9762</span>' : ""}</span>` : ""}
      </button>`).join("")}</div>` : '<div class="ds-empty">\u8FD8\u6CA1\u6709\u6807\u8BB0\u7CBE\u9009\u7167\u7247\uFF0C\u70B9\u5F00\u4EFB\u610F\u5927\u56FE\u53EF\u4E00\u952E\u7CBE\u9009\u6216\u8BBE\u4E3A\u5F53\u65E5\u5C01\u9762\u3002</div>'}`;
    body._galleryItems = shown;
  }
  renderTracksTab() {
    const body = this.q(".ds-atlas-body");
    if (!body) return;
    const tracks = this.plugin?.data?.tracks || [];
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const pendingSec = this.pendingLinkEntryKey ? this.section(this.pendingLinkEntryKey) : null;
    if (this.activeTrackId) {
      const tr = tracks.find((x) => x.id === this.activeTrackId);
      if (!tr) {
        this.activeTrackId = null;
      } else {
        const due = isTrackDueReview(tr, todayLog);
        const daysMap = this.store.days;
        const resolvedLinks = (tr.links || []).map((lk, idx) => ({ lk, idx, sec: resolveTrackLink(lk, daysMap) })).sort((a, b) => (b.lk.date || "").localeCompare(a.lk.date || "") || (b.lk.linkedAt || 0) - (a.lk.linkedAt || 0));
        let linkPickerHtml = "";
        if (this.trackLinkOpen) {
          const q = (this.trackLinkQuery || "").trim().toLowerCase();
          const candidates = this.allSections().filter((s) => {
            const tmp = makeTrackLink(s);
            if ((tr.links || []).some((x) => sameTrackLink(x, tmp))) return false;
            if (!q) return true;
            return `${s.date} ${s.sub} ${s.text} ${s.mood || ""}`.toLowerCase().includes(q);
          }).slice(0, 12);
          linkPickerHtml = `<div class="ds-trk-picker">
            <input type="text" class="ds-mood-inp ds-trk-pickq" placeholder="\u641C\u7D22\u5DF2\u6709\u65E5\u8BB0\u5173\u8054\u5230\u6B64\u7EBF\u7D22\u2026" value="${esc(this.trackLinkQuery)}">
            <div class="ds-trk-picklist">${candidates.length ? candidates.map((s) => `<button type="button" class="ds-w-item" data-act="track-attach" data-key="${esc(`${s.path}#${s.idx}`)}"><b>${esc(s.date)}${s.time ? " " + esc(s.time) : ""}${s.sub ? " \xB7 " + esc(s.sub) : ""}</b><span>${esc(sectionCopyText(s).replace(/\s+/g, " ").slice(0, 70))}</span></button>`).join("") : '<div class="ds-muted">\u6CA1\u6709\u53EF\u5173\u8054\u7684\u65E5\u8BB0</div>'}</div>
          </div>`;
        }
        const delConfirm = this.trackDeleteConfirmId === tr.id;
        body.innerHTML = `<div class="ds-trk-detail">
          <div class="ds-trk-nav">
            <button type="button" class="ds-asr-btn" data-act="track-back">\u2190 \u5168\u90E8\u7EBF\u7D22</button>
            <span class="ds-sp"></span>
            ${delConfirm ? `<button type="button" class="ds-asr-btn is-danger" data-act="track-del-ok" data-tid="${esc(tr.id)}">\u786E\u8BA4\u5220\u9664</button><button type="button" class="ds-asr-btn is-subtle" data-act="track-del-no">\u53D6\u6D88</button>` : `<button type="button" class="ds-asr-btn is-subtle" data-act="track-del" data-tid="${esc(tr.id)}">\u5220\u9664</button>`}
          </div>
          <div class="ds-trk-headcard">
            <div class="ds-trk-title-row"><h4>${esc(tr.title)}</h4>${due ? '<span class="ds-tb-badge">\u8BE5\u56DE\u770B\u4E86</span>' : ""}</div>
            <div class="ds-trk-statuses">${TRACK_STATUSES.map(([st, lb]) => `<button type="button" class="ds-chip${tr.status === st ? " is-on" : ""}" data-trkstatus="${st}" data-tid="${esc(tr.id)}">${esc(lb)}</button>`).join("")}</div>
            <div class="ds-trk-editgrid">
              <label class="ds-trk-lbl"><span>\u4E0B\u4E00\u6B65</span><input type="text" class="ds-mood-inp ds-trk-nextinp" maxlength="120" placeholder="\u5199\u4E0B\u4E0B\u6B21\u63A5\u7740\u505A\u7684\u4E00\u5C0F\u6B65\u2026" value="${esc(tr.nextStep || "")}"></label>
              <label class="ds-trk-lbl"><span>\u81EA\u9009\u56DE\u770B\u65E5</span><input type="date" class="ds-mood-inp ds-trk-revdate" value="${esc(tr.reviewDate || "")}"></label>
            </div>
            <div class="ds-trk-actions">
              <button type="button" class="ds-asr-btn is-primary" data-act="track-save" data-tid="${esc(tr.id)}">\u4FDD\u5B58\u66F4\u65B0</button>
              <button type="button" class="ds-asr-btn" data-act="track-snooze" data-days="7" data-tid="${esc(tr.id)}">+7 \u5929</button>
              <button type="button" class="ds-asr-btn" data-act="track-snooze" data-days="30" data-tid="${esc(tr.id)}">+30 \u5929</button>
              ${tr.reviewDate ? `<button type="button" class="ds-asr-btn is-subtle" data-act="track-clear-rev" data-tid="${esc(tr.id)}">\u6E05\u9664\u56DE\u770B</button>` : ""}
            </div>
          </div>
          <div class="ds-trk-cta">
            <button type="button" class="ds-asr-btn is-primary" data-act="track-followup" data-tid="${esc(tr.id)}">\u8BB0\u5F55\u540E\u7EED</button>
            <button type="button" class="ds-asr-btn" data-act="track-link-toggle">${this.trackLinkOpen ? "\u6536\u8D77\u5173\u8054" : "\u5173\u8054\u5DF2\u6709\u65E5\u8BB0"}</button>
          </div>
          ${linkPickerHtml}
          <div class="ds-atlas-sec">
            <div class="ds-atlas-sechd"><h5>\u53D1\u5C55\u65F6\u95F4\u7EBF</h5><span class="ds-atlas-sub">${resolvedLinks.length} \u7BC7</span></div>
            ${resolvedLinks.length ? `<div class="ds-trk-timeline">${resolvedLinks.map(({ lk, idx, sec }) => `<div class="ds-trk-node">
              <div class="ds-tb-meta"><span>${esc(lk.date)}${sec?.time ? " \xB7 " + esc(sec.time) : ""}${sec?.mood ? " \xB7 " + esc(sec.mood) : ""}</span><span class="ds-sp"></span><button type="button" class="ds-asr-btn is-subtle" data-date="${esc(lk.date)}">\u67E5\u770B\u5F53\u5929</button><button type="button" class="ds-asr-btn is-subtle" data-act="track-unlink" data-tid="${esc(tr.id)}" data-lidx="${idx}">\u89E3\u9664\u5173\u8054</button></div>
              <div class="ds-tb-text">${esc(sec ? sectionCopyText(sec).replace(/\s+/g, " ").slice(0, 120) : (lk.snippet || "\uFF08\u539F\u65E5\u8BB0\u5DF2\u79FB\u52A8\u6216\u5220\u9664\uFF09"))}</div>
            </div>`).join("")}</div>` : '<div class="ds-muted">\u8FD8\u6CA1\u6709\u5173\u8054\u65E5\u8BB0\uFF0C\u70B9\u4E0A\u65B9\u300C\u8BB0\u5F55\u540E\u7EED\u300D\u6216\u300C\u5173\u8054\u5DF2\u6709\u65E5\u8BB0\u300D\u5F00\u59CB\u4E32\u8054\u3002</div>'}
          </div>
        </div>`;
        body.querySelector(".ds-trk-pickq")?.addEventListener("input", (ev) => {
          this.trackLinkQuery = ev.target.value;
          this.renderTracksTab();
          const inp = this.q(".ds-trk-pickq");
          if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
        });
        return;
      }
    }
    const counts = { active: 0, paused: 0, done: 0 };
    tracks.forEach((t) => { counts[t.status] = (counts[t.status] || 0) + 1; });
    const filtered = tracks.filter((t) => t.status === this.trackStatusFilter).sort((a, b) => (isTrackDueReview(b, todayLog) ? 1 : 0) - (isTrackDueReview(a, todayLog) ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0));
    const pendingBanner = pendingSec ? `<div class="ds-hub-banner"><span>\u9009\u62E9\u4E00\u6761\u7EBF\u7D22\u5173\u8054\u65E5\u8BB0\uFF1A<b>${esc(pendingSec.date)}${pendingSec.sub ? " \xB7 " + esc(pendingSec.sub) : ""}</b></span><button type="button" class="ds-asr-btn is-subtle" data-act="clear-pending-link">\u53D6\u6D88</button></div>` : "";
    const newForm = this.trackNewOpen ? `<div class="ds-hub-form">
      <input type="text" class="ds-mood-inp ds-ntrk-title" maxlength="60" placeholder="\u5173\u6CE8\u4E8B\u9879\u540D\u79F0\uFF08\u5982\uFF1A\u6301\u7EED\u5B66\u82F1\u8BED / \u642C\u5BB6\u8BA1\u5212\uFF09">
      <input type="text" class="ds-mood-inp ds-ntrk-next" maxlength="120" placeholder="\u4E0B\u4E00\u6B65\uFF08\u53EF\u9009\uFF09">
      <div class="ds-hub-form-row">
        <label class="ds-trk-lbl-inline"><span>\u56DE\u770B\u65E5\u671F</span><input type="date" class="ds-mood-inp ds-ntrk-rev"></label>
        <span class="ds-sp"></span>
        <button type="button" class="ds-asr-btn is-subtle" data-act="track-new-toggle">\u53D6\u6D88</button>
        <button type="button" class="ds-asr-btn is-primary" data-act="track-create">\u521B\u5EFA${pendingSec ? "\u5E76\u5173\u8054" : ""}</button>
      </div>
    </div>` : "";
    body.innerHTML = `${pendingBanner}
      <div class="ds-gal-bar">
        ${TRACK_STATUSES.map(([st, lb]) => `<button type="button" class="ds-chip${this.trackStatusFilter === st ? " is-on" : ""}" data-trkfilter="${st}">${esc(lb)}<i>${counts[st] || 0}</i></button>`).join("")}
        <span class="ds-sp"></span>
        <button type="button" class="ds-asr-btn is-primary" data-act="track-new-toggle">+ \u65B0\u5EFA\u5173\u6CE8</button>
      </div>
      ${newForm}
      ${filtered.length ? `<div class="ds-tb-list">${filtered.map((t) => {
        const due = isTrackDueReview(t, todayLog);
        const lastDate = (t.links || []).map((x) => x.date).filter(Boolean).sort().pop() || "";
        return `<div class="ds-rand-card ds-trk-card">
          <div class="ds-tb-meta">
            <b class="ds-trk-name">${esc(t.title)}</b>
            ${due ? '<span class="ds-tb-badge">\u8BE5\u56DE\u770B\u4E86</span>' : t.reviewDate ? `<span>\u56DE\u770B ${esc(t.reviewDate)}</span>` : ""}
            <span class="ds-sp"></span>
            <span>${(t.links || []).length} \u7BC7${lastDate ? " \xB7 " + esc(lastDate) : ""}</span>
          </div>
          ${t.nextStep ? `<div class="ds-trk-next">\u4E0B\u4E00\u6B65\uFF1A${esc(t.nextStep)}</div>` : ""}
          <div class="ds-rand-foot">
            ${pendingSec ? `<button type="button" class="ds-asr-btn is-primary" data-act="track-bind-pending" data-tid="${esc(t.id)}">\u5173\u8054\u5230\u6B64\u7EBF\u7D22</button>` : `<button type="button" class="ds-asr-btn" data-act="track-followup" data-tid="${esc(t.id)}">\u8BB0\u5F55\u540E\u7EED</button><button type="button" class="ds-asr-btn is-primary" data-act="track-open" data-tid="${esc(t.id)}">\u65F6\u95F4\u7EBF</button>`}
          </div>
        </div>`;
      }).join("")}</div>` : '<div class="ds-empty">\u6682\u65E0\u8BE5\u72B6\u6001\u7684\u6301\u7EED\u5173\u6CE8\u3002\u4E00\u4EF6\u4E8B\u65AD\u5F00\u540E\uFF0C\u4ECE\u8FD9\u91CC\u968F\u65F6\u63A5\u7740\u5199\uFF0C\u4E0D\u8865\u6253\u5361\u3002</div>'}`;
  }
  renderCapsulesTab() {
    const body = this.q(".ds-atlas-body");
    if (!body) return;
    const capsules = this.plugin?.data?.capsules || [];
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const defaultUnlock = shiftYmd(todayLog, 30);
    const sourceSec = this.pendingLinkEntryKey && this.capsuleNewOpen ? this.section(this.pendingLinkEntryKey) : null;
    const newForm = this.capsuleNewOpen ? `<div class="ds-hub-form">
      <input type="text" class="ds-mood-inp ds-ncap-title" maxlength="60" placeholder="\u80F6\u56CA\u6807\u9898\uFF08\u5982\uFF1A\u7ED9\u534A\u5E74\u540E\u7684\u81EA\u5DF1\uFF09" value="${esc(sourceSec?.sub || "")}">
      <textarea class="ds-ncap-body" rows="4" placeholder="\u5199\u4E0B\u60F3\u5C01\u5B58\u7ED9\u672A\u6765\u7684\u8BDD\u2026">${esc(sourceSec ? sectionCopyText(sourceSec) : "")}</textarea>
      <div class="ds-hub-form-row">
        <label class="ds-trk-lbl-inline"><span>\u5F00\u542F\u65E5\u671F</span><input type="date" class="ds-mood-inp ds-ncap-date" value="${esc(defaultUnlock)}"></label>
        <button type="button" class="ds-asr-btn" data-cap-preset="30">+30\u5929</button>
        <button type="button" class="ds-asr-btn" data-cap-preset="90">+90\u5929</button>
        <button type="button" class="ds-asr-btn" data-cap-preset="365">+1\u5E74</button>
      </div>
      <div class="ds-hub-form-row">
        <span class="ds-sp"></span>
        <button type="button" class="ds-asr-btn is-subtle" data-act="cap-new-toggle">\u53D6\u6D88</button>
        <button type="button" class="ds-asr-btn is-primary" data-act="cap-create">\u5C01\u5B58\u80F6\u56CA</button>
      </div>
    </div>` : "";
    const decorated = capsules.map((c) => ({ c, st: capsuleState(c, todayLog) }));
    const order = { due: 0, sealed: 1, opened: 2 };
    decorated.sort((a, b) => order[a.st.status] - order[b.st.status] || a.c.unlockDate.localeCompare(b.c.unlockDate));
    const listHtml = decorated.length ? `<div class="ds-tb-list">${decorated.map(({ c, st }) => {
      const delConf = this.capsuleDeleteConfirmId === c.id;
      const earlyConf = this.capsuleEarlyConfirmId === c.id;
      if (st.status === "due") {
        return `<div class="ds-rand-card ds-cap-card is-due">
          <div class="ds-tb-meta"><span class="ds-tb-badge">\u5DF2\u5230\u671F\u53EF\u62C6\u5C01</span><span>\u5199\u4E8E ${esc(c.createdDate)} \xB7 \u7EA6\u5B9A ${esc(c.unlockDate)}</span></div>
          <div class="ds-trk-name">${esc(c.title)}</div>
          <div class="ds-rand-foot"><button type="button" class="ds-asr-btn is-primary" data-act="cap-open" data-cid="${esc(c.id)}">\u62C6\u5C01\u80F6\u56CA</button></div>
        </div>`;
      }
      if (st.status === "sealed") {
        return `<div class="ds-rand-card ds-cap-card is-sealed">
          <div class="ds-tb-meta"><span class="ds-tb-badge">\u5C01\u5B58\u4E2D \xB7 \u8FD8\u6709 ${st.daysLeft} \u5929</span><span>\u5199\u4E8E ${esc(c.createdDate)} \xB7 ${esc(c.unlockDate)} \u5F00\u542F</span></div>
          <div class="ds-trk-name">${esc(c.title)}</div>
          <div class="ds-muted">\u5185\u5BB9\u5DF2\u5C01\u5B58\uFF0C\u5230\u671F\u540E\u53EF\u62C6\u5F00\u9605\u8BFB\u5E76\u5199\u56DE\u4FE1\u3002</div>
          <div class="ds-rand-foot">
            ${earlyConf ? `<button type="button" class="ds-asr-btn is-primary" data-act="cap-open" data-cid="${esc(c.id)}">\u786E\u8BA4\u63D0\u524D\u62C6\u5C01</button><button type="button" class="ds-asr-btn is-subtle" data-act="cap-early-no">\u53D6\u6D88</button>` : `<button type="button" class="ds-asr-btn is-subtle" data-act="cap-early" data-cid="${esc(c.id)}">\u63D0\u524D\u5F00\u542F</button>`}
            ${delConf ? `<button type="button" class="ds-asr-btn is-danger" data-act="cap-del-ok" data-cid="${esc(c.id)}">\u786E\u8BA4\u5220\u9664</button>` : `<button type="button" class="ds-asr-btn is-subtle" data-act="cap-del" data-cid="${esc(c.id)}">\u5220\u9664</button>`}
          </div>
        </div>`;
      }
      return `<div class="ds-rand-card ds-cap-card is-opened">
        <div class="ds-tb-meta"><span>\u5DF2\u62C6\u5C01 \xB7 \u5199\u4E8E ${esc(c.createdDate)}${c.mood ? " \xB7 " + esc(c.mood) : ""}</span></div>
        <div class="ds-trk-name">${esc(c.title)}</div>
        <div class="ds-tb-text ds-cap-body">${esc(c.body)}</div>
        <div class="ds-rand-foot">
          ${c.replyDate ? `<button type="button" class="ds-asr-btn" data-date="${esc(c.replyDate)}">\u67E5\u770B\u56DE\u4FE1 (${esc(c.replyDate)})</button>` : `<button type="button" class="ds-asr-btn is-primary" data-act="cap-reply" data-cid="${esc(c.id)}">\u5199\u56DE\u4FE1</button>`}
          ${delConf ? `<button type="button" class="ds-asr-btn is-danger" data-act="cap-del-ok" data-cid="${esc(c.id)}">\u786E\u8BA4\u5220\u9664</button>` : `<button type="button" class="ds-asr-btn is-subtle" data-act="cap-del" data-cid="${esc(c.id)}">\u5220\u9664</button>`}
        </div>
      </div>`;
    }).join("")}</div>` : '<div class="ds-empty">\u8FD8\u6CA1\u6709\u65F6\u95F4\u80F6\u56CA\u3002\u53EF\u4EE5\u65B0\u5199\u4E00\u5C01\u5C01\u5B58\u7ED9\u672A\u6765\uFF0C\u6216\u5728\u4EFB\u610F\u65E5\u8BB0\u5361\u7247\u7684 \u22EF \u83DC\u5355\u4E2D\u5C01\u5B58\u3002</div>';
    body.innerHTML = `<div class="ds-gal-bar"><span class="ds-atlas-sub">${capsules.length} \u4E2A\u80F6\u56CA</span><span class="ds-sp"></span><button type="button" class="ds-asr-btn is-primary" data-act="cap-new-toggle">+ \u5C01\u5B58\u65B0\u80F6\u56CA</button></div>${newForm}${listHtml}`;
  }
  renderWriteContextBanner() {
    const el = this.q(".ds-write-ctx");
    if (!el) return;
    if (this.pendingTrackId) {
      const tr = (this.plugin?.data?.tracks || []).find((x) => x.id === this.pendingTrackId);
      if (tr) {
        el.hidden = false;
        el.innerHTML = `<span>\u6B63\u4E3A\u7EBF\u7D22\u300C<b>${esc(tr.title)}</b>\u300D\u8BB0\u5F55\u540E\u7EED</span><button type="button" class="ds-asr-btn is-subtle" data-act="clear-write-ctx">\u53D6\u6D88\u5173\u8054</button>`;
        return;
      }
      this.pendingTrackId = null;
    }
    if (this.pendingCapsuleId) {
      const cap = (this.plugin?.data?.capsules || []).find((x) => x.id === this.pendingCapsuleId);
      if (cap) {
        el.hidden = false;
        el.innerHTML = `<span>\u6B63\u5728\u7ED9\u65F6\u95F4\u80F6\u56CA\u300C<b>${esc(cap.title)}</b>\u300D\u5199\u56DE\u4FE1</span><button type="button" class="ds-asr-btn is-subtle" data-act="clear-write-ctx">\u53D6\u6D88</button>`;
        return;
      }
      this.pendingCapsuleId = null;
    }
    el.hidden = true;
    el.innerHTML = "";
  }
  openShareStudio(sectionKey) {
    const s = this.section(sectionKey);
    if (!s) return;
    this.shareState = {
      sectionKey,
      date: s.date,
      scope: "entry",
      theme: "paper",
      showPhotos: true,
      showMeta: true,
      showTags: true,
      showDateFooter: true
    };
    this.setSheet("share");
  }
  async renderShareSheet() {
    const body = this.q(".ds-share-body");
    const st = this.shareState;
    if (!body || !st) return;
    const sec = this.section(st.sectionKey);
    const dayObj = sec ? this.store.days.get(sec.path) : this.days().find((d) => d.date === st.date);
    const sections = st.scope === "day" && dayObj?.sections?.length ? dayObj.sections : sec ? [sec] : [];
    if (!sections.length) {
      body.innerHTML = '<div class="ds-empty">\u627E\u4E0D\u5230\u8981\u5BFC\u51FA\u7684\u65E5\u8BB0\u3002</div>';
      return;
    }
    const dayCount = dayObj?.sections?.length || 1;
    body.innerHTML = `<div class="ds-share-preview-wrap"><canvas class="ds-share-canvas"></canvas></div>
      <div class="ds-share-ctrl">
        <div class="ds-share-row">
          <span class="ds-share-lbl">\u8303\u56F4</span>
          <div class="ds-chips">
            <button type="button" class="ds-chip${st.scope === "entry" ? " is-on" : ""}" data-share-scope="entry">\u672C\u7BC7</button>
            ${dayCount > 1 ? `<button type="button" class="ds-chip${st.scope === "day" ? " is-on" : ""}" data-share-scope="day">\u6574\u5929 (${dayCount}\u7BC7)</button>` : ""}
          </div>
        </div>
        <div class="ds-share-row">
          <span class="ds-share-lbl">\u7EB8\u8D28</span>
          <div class="ds-chips">${Object.entries(SHARE_THEMES).map(([k, v]) => `<button type="button" class="ds-chip${st.theme === k ? " is-on" : ""}" data-share-theme="${k}">${esc(v.label)}</button>`).join("")}</div>
        </div>
        <div class="ds-share-row">
          <span class="ds-share-lbl">\u5143\u7D20</span>
          <div class="ds-chips">
            <button type="button" class="ds-chip${st.showPhotos ? " is-on" : ""}" data-share-opt="showPhotos">\u7167\u7247</button>
            <button type="button" class="ds-chip${st.showMeta ? " is-on" : ""}" data-share-opt="showMeta">\u5FC3\u60C5\u4E0E\u5929\u6C14</button>
            <button type="button" class="ds-chip${st.showTags ? " is-on" : ""}" data-share-opt="showTags">\u6807\u7B7E</button>
            <button type="button" class="ds-chip${st.showDateFooter ? " is-on" : ""}" data-share-opt="showDateFooter">\u65E5\u671F\u843D\u6B3E</button>
          </div>
        </div>
        <div class="ds-share-actions">
          <button type="button" class="ds-asr-btn" data-act="share-copy">\u590D\u5236\u56FE\u7247</button>
          <button type="button" class="ds-asr-btn is-primary" data-act="share-save">\u4FDD\u5B58 / \u5206\u4EAB\u957F\u56FE</button>
        </div>
      </div>`;
    const canvas = body.querySelector(".ds-share-canvas");
    if (canvas) {
      await renderShareCardToCanvas(canvas, { date: st.date, sections, resolveImg: (l, p) => this.store.resolve(l, p) }, st);
    }
  }
  async exportShareImage(mode = "save") {
    const canvas = this.q(".ds-share-canvas");
    const st = this.shareState;
    if (!canvas || !st) return;
    const blob = await new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
    if (!blob) {
      this.toast("\u5BFC\u51FA\u56FE\u7247\u5931\u8D25");
      return;
    }
    const filename = `diary-${st.date}${st.scope === "day" ? "-day" : ""}.png`;
    if (mode === "copy") {
      try {
        if (navigator.clipboard?.write && typeof ClipboardItem === "function") {
          await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
          this.toast("\u5DF2\u590D\u5236\u957F\u56FE\u5230\u526A\u8D34\u677F");
          return;
        }
      } catch {}
      this.toast("\u5F53\u524D\u8BBE\u5907\u4E0D\u652F\u6301\u76F4\u63A5\u590D\u5236\u56FE\u7247\uFF0C\u8BF7\u70B9\u4FDD\u5B58/\u5206\u4EAB");
      return;
    }
    try {
      if (typeof File === "function" && navigator.share && navigator.canShare) {
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], title: `\u65E5\u8BB0 ${st.date}` });
          return;
        }
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
    const url = URL.createObjectURL(blob);
    const a = this.root.ownerDocument.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
    this.toast(`\u5DF2\u5BFC\u51FA ${filename}`);
  }
  renderAtlas(forceShuffle = false) {
    const body = this.q(".ds-atlas-body");
    if (!body) return;
    const days = this.days();
    const all = this.allSections();
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const sum = buildAtlasSummary(days, todayLog, 18);
    if (!all.length) {
      body.innerHTML = '<div class="ds-empty">\u8FD8\u6CA1\u6709\u65E5\u8BB0\u8BB0\u5F55\uFF0C\u5199\u4E0B\u7B2C\u4E00\u7BC7\u540E\u8FD9\u91CC\u4F1A\u751F\u6210\u4F60\u7684\u5E74\u9274\u4E0E\u56DE\u987E\u3002</div>';
      return;
    }
    let randSec = !forceShuffle && this.atlasRandomKey ? this.section(this.atlasRandomKey) : null;
    if (!randSec) {
      randSec = pickRandomEntry(all, this.atlasRandomKey);
      this.atlasRandomKey = randSec ? `${randSec.path}#${randSec.idx}` : null;
    }
    const throwbacks = findThrowbackEntries(days, todayLog);
    const excerptOf = (s) => {
      const clean = sectionCopyText(s).replace(/\s+/g, " ").trim();
      return clean.length > 110 ? clean.slice(0, 110) + "\u2026" : clean || "\uFF08\u65E0\u6B63\u6587\uFF09";
    };
    const heatCells = sum.heatmap.map((c) => `<button type="button" class="ds-ahc l${c.level}${c.isToday ? " is-today" : ""}${this.S.date === c.date ? " is-sel" : ""}" ${c.count ? `data-date="${c.date}"` : "disabled"} data-hdate="${c.date}" data-hcnt="${c.count}"></button>`).join("");
    const throwbackHtml = throwbacks.length ? `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>\u90A3\u5E74\u4ECA\u65E5\u4E0E\u65F6\u95F4\u8282\u70B9</h5></div>
      <div class="ds-tb-list">${throwbacks.map((tb) => `<button type="button" class="ds-tb-card" data-date="${tb.date}">
        <div class="ds-tb-meta"><span class="ds-tb-badge">${esc(tb.label)}</span><span>${esc(tb.date)}${tb.section.mood ? ` \xB7 ${esc(tb.section.mood)}` : ""}</span></div>
        <div class="ds-tb-text">${esc(excerptOf(tb.section))}</div>
      </button>`).join("")}</div>
    </div>` : "";
    const randomHtml = randSec ? `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>\u968F\u673A\u6F2B\u6B65</h5><button type="button" class="ds-asr-btn" data-act="atlas-shuffle"><span data-icon="shuffle"></span><span>\u6362\u4E00\u7BC7</span></button></div>
      <div class="ds-rand-card">
        <div class="ds-tb-meta"><span>${esc(this.fmtDate(randSec.date))} \xB7 ${esc(randSec.date)}</span>${randSec.mood ? `<span class="ds-tb-badge">${esc(randSec.mood)}</span>` : ""}</div>
        <div class="ds-tb-text">${esc(excerptOf(randSec))}</div>
        <div class="ds-rand-foot"><button type="button" class="ds-asr-btn is-primary" data-date="${randSec.date}">\u53BB\u8FD9\u4E00\u5929</button></div>
      </div>
    </div>` : "";
    const moodTotal = sum.moodCounts.reduce((acc, [, n]) => acc + n, 0) || 1;
    const moodHtml = sum.moodCounts.length ? `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>\u5FC3\u60C5\u5149\u8C31</h5><span class="ds-atlas-sub">${sum.moodKindCount} \u79CD</span></div>
      <div class="ds-spectrum">${sum.moodCounts.slice(0, 8).map(([m, n]) => {
        const pct = Math.max(4, Math.round(n / moodTotal * 100));
        return `<button type="button" class="ds-spec-row" data-moodchip="${esc(m)}"><span class="ds-spec-name">${esc(m)}</span><span class="ds-spec-track"><i style="width:${pct}%"></i></span><span class="ds-spec-val">${n}</span></button>`;
      }).join("")}</div>
    </div>` : "";
    const tagHtml = sum.tagCounts.length ? `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>\u9AD8\u9891\u8BDD\u9898</h5><span class="ds-atlas-sub">${sum.tagCounts.length} \u4E2A</span></div>
      <div class="ds-chips">${sum.tagCounts.slice(0, 14).map(([t, n]) => `<button type="button" class="ds-chip ds-tagchip${this.S.tag === t ? " is-on" : ""}" data-tagchip="${esc(t)}">#${esc(t)}<i>${n}</i></button>`).join("")}</div>
    </div>` : "";
    const ymHtml = sum.yearMonths.length ? `<div class="ds-atlas-sec">
      <div class="ds-atlas-sechd"><h5>\u5E74\u6708\u76EE\u5F55</h5></div>
      <div class="ds-ym-groups">${sum.yearMonths.map((g) => `<div class="ds-ym-group"><div class="ds-ym-year">${esc(g.year)} \u5E74</div><div class="ds-chips">${g.months.map((m) => `<button type="button" class="ds-chip${this.S.filter === "m:" + m.ym ? " is-on" : ""}" data-chip="m:${m.ym}">${m.month}\u6708<i>${m.count}</i></button>`).join("")}</div></div>`).join("")}</div>
    </div>` : "";
    body.innerHTML = `<div class="ds-atlas-kpis">
        <div class="ds-kpi"><b>${sum.dayCount}</b><span>\u8BB0\u5F55\u5929\u6570</span></div>
        <div class="ds-kpi"><b>${sum.entryCount}</b><span>\u65E5\u8BB0\u603B\u6570</span></div>
        <div class="ds-kpi"><b>${sum.totalChars.toLocaleString()}</b><span>\u7D2F\u8BA1\u5B57\u6570</span></div>
        <div class="ds-kpi"><b>${sum.moodKindCount}</b><span>\u5FC3\u60C5\u79CD\u7C7B</span></div>
      </div>
      <div class="ds-atlas-sec">
        <div class="ds-atlas-sechd"><h5>\u8FD1 18 \u5468\u5199\u4F5C\u8109\u7EDC</h5><span class="ds-atlas-sub ds-aheat-hint">\u70B9\u6309\u6709\u8BB0\u5F55\u7684\u65E5\u671F\u76F4\u8FBE</span></div>
        <div class="ds-aheat-grid" style="--ds-aheat-weeks:${sum.weeks}">${heatCells}</div>
      </div>
      ${throwbackHtml}
      ${randomHtml}
      ${moodHtml}
      ${tagHtml}
      ${ymHtml}`;
    this.icons(body);
    const hint = body.querySelector(".ds-aheat-hint");
    body.querySelector(".ds-aheat-grid")?.addEventListener("pointerover", (ev) => {
      const cell = ev.target?.closest?.(".ds-ahc");
      if (!cell || !hint) return;
      const cnt = Number(cell.dataset.hcnt || 0);
      hint.textContent = cnt ? `${cell.dataset.hdate} \xB7 ${cnt} \u7BC7` : `${cell.dataset.hdate} \xB7 \u65E0\u8BB0\u5F55`;
    });
  }
  fmtDate(d) {
    const dt = parseYmd(d);
    return `${dt.getMonth() + 1}\u6708${dt.getDate()}\u65E5 ${WD[dt.getDay()]}`;
  }
  renderStats() {
    const all = this.allSections(), days = this.days();
    const totalChars = all.reduce((sum, s) => sum + countDiaryChars(s.content || s.text), 0);
    const st = this.q(".ds-stats");
    if (st) st.innerHTML = `<div class="ds-stats-summary"><span>\u5DF2\u5199\u4E0B <b>${days.length}</b> \u5929 \xB7 <b>${all.length}</b> \u7BC7</span><span>\u5171 <b>${totalChars.toLocaleString()}</b> \u5B57</span></div>`;
  }
  renderChips() {
    const all = this.allSections(), tc = this.tagCounts(), mc = this.moodCounts();
    const chip = (f) => `<button type="button" class="ds-chip${this.S.filter === f.key ? " is-on" : ""}" data-chip="${f.key}">${esc(f.label)}${f.key ? `<i>${all.filter(f.fn).length}</i>` : ""}</button>`;
    const mchip = ([m, n]) => `<button type="button" class="ds-chip ds-moodchip${this.S.mood === m ? " is-on" : ""}" data-moodchip="${esc(m)}">${esc(m)}<i>${n}</i></button>`;
    const tchip = ([t, n]) => `<button type="button" class="ds-chip ds-tagchip${this.S.tag === t ? " is-on" : ""}" data-tagchip="${esc(t)}">#${esc(t)}<i>${n}</i></button>`;
    const filterHtml = this.filters().map(chip).join("");
    const moodHtml = mc.map(mchip).join("");
    const tagHtml = tc.length ? tc.map(tchip).join("") : '<span class="ds-muted">\u8FD8\u6CA1\u6709\u6807\u7B7E\u3002\u5199\u65E5\u8BB0\u65F6\u70B9 # \u6DFB\u52A0\u3002</span>';
    const fl = this.q(".ds-filterlist"), tl = this.q(".ds-taglist"), ml = this.q(".ds-moodlist"), mbox = this.q(".ds-moodbox");
    if (fl) fl.innerHTML = filterHtml;
    if (tl) tl.innerHTML = tagHtml;
    if (ml) ml.innerHTML = moodHtml;
    if (mbox) mbox.hidden = !mc.length;
  }
  heatWeeks() {
    const heat = this.q(".ds-heat");
    const width = heat?.clientWidth || 0;
    if (!width) return 12;
    const cell = this.root.classList.contains("is-narrow") ? 16 : 13;
    return Math.max(8, Math.min(26, Math.floor((width + 3) / (cell + 3))));
  }
  pickCalPreviewDate(preferMonth = null) {
    const all = (this.store ? this.days() : []).filter((d) => (d.sections || []).length > 0);
    if (!all.length) return null;
    const sorted = [...all].sort((a, b) => b.date.localeCompare(a.date));
    const ym = preferMonth || this.S.month;
    if (ym) {
      const inMonth = sorted.find((d) => d.date.startsWith(ym));
      if (inMonth) return inMonth.date;
      if (preferMonth) return null;
    }
    return sorted[0].date;
  }
  renderCalPreview() {
    const el = this.q(".ds-cal-preview");
    if (!el) return;
    el.querySelectorAll?.("audio")?.forEach((a) => a.pause());
    const all = this.store ? this.days() : [];
    if (!all.length) {
      el.innerHTML = '<div class="ds-cal-empty">\u8FD8\u6CA1\u6709\u65E5\u8BB0</div>';
      return;
    }
    const sel = this.calPreviewDate;
    const day = sel ? all.find((d) => d.date === sel) : null;
    if (!day || !(day.sections || []).length) {
      const [y, m] = (this.S.month || "").split("-").map(Number);
      const hint = y && m ? `${y} \u5E74 ${m} \u6708\u8FD8\u6CA1\u6709\u65E5\u8BB0` : "\u70B9\u9009\u4E0A\u65B9\u5E26\u6570\u5B57\u7684\u65E5\u671F\u67E5\u770B\u5F53\u5929\u65E5\u8BB0";
      el.innerHTML = `<div class="ds-cal-empty">${esc(hint)}</div>`;
      return;
    }
    const dt = parseYmd(day.date);
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const isToday = day.date === todayLog;
    const wd = `\u661F\u671F${"\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[dt.getDay()]}`;
    const coverPath = this.plugin?.data?.dayCovers?.[day.date];
    const coverRes = coverPath ? this.store?.resolve?.(coverPath, day.path) : null;
    const coverHtml = coverRes?.url ? `<button type="button" class="ds-day-cover" data-cover-date="${esc(day.date)}" data-cover-path="${esc(coverRes.path)}" data-cover-url="${esc(coverRes.url)}"><img loading="lazy" decoding="async" alt="" src="${esc(coverRes.url)}"></button>` : "";
    const cardsHtml = day.sections.map((s, i) => this.card(s, i === day.sections.length - 1 ? day.dayTags || [] : [], { unclamped: true })).join("");
    el.innerHTML = `<div class="ds-cal-phead"><span class="ds-cal-pdate">${dt.getMonth() + 1}\u6708${dt.getDate()}\u65E5</span><span class="ds-cal-pwd">${wd}${isToday ? " \xB7 \u4ECA\u5929" : ""} \xB7 ${day.sections.length} \u7BC7</span><div class="ds-cal-pacts">${!isToday ? `<button type="button" class="ds-day-buji" data-bujiday="${day.date}">+ \u8865\u8BB0</button>` : ""}<button type="button" class="ds-cal-jump" data-caljump="${day.date}">\u5B9A\u4F4D\u4E3B\u5217\u8868 \u203A</button></div></div>${coverHtml}${cardsHtml}`;
    this.icons(el);
    this.wireMedia(el);
  }
  renderHeat() {
    const by = {};
    const days = this.days();
    days.forEach((d) => by[d.date] = d.size);
    const sizes = days.map((d) => d.size).sort((a, b) => a - b);
    const Q = (p) => sizes[Math.floor((sizes.length - 1) * p)] || 0;
    const lv = (n) => n === 0 ? 0 : n <= Q(0.33) ? 1 : n <= Q(0.7) ? 2 : 3;
    const today = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    const selDate = this.S?.sheet === "cal" ? (this.calPreviewDate || this.S.date) : this.S?.date;
    const end = parseYmd([today, days[0]?.date || today].sort().pop()), weeks = this.heatWeeks();
    const start = new Date(end);
    start.setDate(end.getDate() - end.getDay() - 7 * (weeks - 1));
    const last = new Date(end);
    last.setDate(end.getDate() + (6 - end.getDay()));
    let cells = "";
    for (let d = new Date(start); d <= last; d.setDate(d.getDate() + 1)) {
      const k2 = ymd(d), n = by[k2] || 0;
      cells += `<button type="button" class="ds-hc l${lv(n)}${selDate === k2 ? " is-sel" : ""}${k2 === today ? " is-today" : ""}" ${n ? `data-date="${k2}"` : "disabled"} aria-label="${k2}${n ? " \xB7 " + (n / 1024).toFixed(1) + "KB" : ""}" title="${k2}"></button>`;
    }
    const heat = this.q(".ds-heat");
    if (!heat) return;
    heat.dataset.weeks = String(weeks);
    heat.innerHTML = `<div class="ds-hgrid" style="--ds-heat-weeks:${weeks}">${cells}</div><div class="ds-hlegend"><span>\u8FD1 ${weeks} \u5468</span><span class="ds-sp"></span><span>\u5C11</span><i class="ds-hc l0"></i><i class="ds-hc l1"></i><i class="ds-hc l2"></i><i class="ds-hc l3"></i><span>\u591A</span></div>`;
  }
  setHeaderMonth(ym) {
    if (!ym || !/^\d{4}-\d{2}$/.test(ym)) return;
    const [y, m] = ym.split("-").map(Number);
    const mt = this.root?.querySelector(".ds-month-title"), ms = this.root?.querySelector(".ds-month-sub");
    if (mt && mt.textContent !== `${m}\u6708`) mt.textContent = `${m}\u6708`;
    if (ms && ms.textContent !== String(y)) ms.textContent = String(y);
    this.visibleMonth = ym;
  }
  syncVisibleMonth() {
    if (!this.root || this.searchModal?.open) return;
    const dayEls = [...(this.root.querySelectorAll?.(".ds-stream > .ds-day[data-date]") || [])];
    if (!dayEls.length) {
      if (this.S.month) this.setHeaderMonth(this.S.month);
      return;
    }
    const mhead = this.root.querySelector?.(".ds-mhead");
    const mhr = mhead?.getBoundingClientRect?.();
    const scr = this.contentEl?.getBoundingClientRect?.();
    const cutoff = mhr && mhr.height > 0 ? mhr.bottom + 12 : (scr ? scr.top + 56 : 56);
    let active = dayEls[0];
    for (const el of dayEls) {
      const r = el.getBoundingClientRect?.();
      if (!r) break;
      if (r.top <= cutoff) active = el;
      else break;
    }
    const ym = active?.dataset?.date?.slice(0, 7);
    if (ym) this.setHeaderMonth(ym);
  }
  async copyText(text) {
    const doc = this.root?.ownerDocument;
    const win = doc?.defaultView;
    try {
      if (win?.navigator?.clipboard?.writeText) {
        await win.navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
    }
    if (!doc?.body) return false;
    const ta = doc.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    ta.style.opacity = "0";
    doc.body.appendChild(ta);
    try {
      ta.focus?.({ preventScroll: true });
      ta.select();
      ta.setSelectionRange?.(0, text.length);
      return !!doc.execCommand?.("copy");
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
  renderMonth() {
    const days = this.days();
    if (!this.S.month) this.S.month = (days[0]?.date || ymd(/* @__PURE__ */ new Date())).slice(0, 7);
    const [y, m] = this.S.month.split("-").map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate();
    if (!this.visibleMonth) this.setHeaderMonth(this.S.month);
    const countByDate = /* @__PURE__ */ new Map();
    let monthTotal = 0;
    for (const d of days) {
      const c = (d.sections || []).length;
      if (c > 0) {
        countByDate.set(d.date, c);
        if (d.date.startsWith(this.S.month)) monthTotal += c;
      }
    }
    let h = `<div class="ds-mhd"><button type="button" class="clickable-icon" data-mnav="-1"><span data-icon="chevron-left"></span><span class="ds-sr-only">\u4E0A\u4E2A\u6708</span></button><b>${y} \u5E74 ${m} \u6708${monthTotal ? ` <span class="ds-mhd-cnt">${monthTotal} \u7BC7</span>` : ""}</b><button type="button" class="clickable-icon" data-mnav="1"><span data-icon="chevron-right"></span><span class="ds-sr-only">\u4E0B\u4E2A\u6708</span></button></div><div class="ds-mgrid">`;
    h += "\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D".split("").map((w) => `<span class="ds-w">${w}</span>`).join("");
    for (let i = 0; i < first.getDay(); i++) h += "<span></span>";
    const selDate = this.S?.sheet === "cal" ? (this.calPreviewDate || this.S.date) : this.S?.date;
    for (let d = 1; d <= n; d++) {
      const k2 = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const cnt = countByDate.get(k2) || 0;
      h += cnt ? `<button type="button" class="ds-md is-has${selDate === k2 ? " is-sel" : ""}" data-date="${k2}"><span>${d}</span><i class="ds-md-cnt">${cnt}</i></button>` : `<span class="ds-md">${d}</span>`;
    }
    const el = this.q(".ds-mcal");
    if (!el) return;
    el.innerHTML = h + "</div>";
    this.icons(el);
  }
  /** dayTags：当天只在属性里的标签，放在这一天最下面那张卡片里（不放在卡片外面） */
  card(s, dayTags = [], opts = {}) {
    const key = `${s.path}#${s.idx}`;
    const long = s.text.length > 150 || s.hasImg && s.text.length > 75 || s.content.split("\n").length > 8;
    const wText = formatWeatherLabel(s.weather);
    const vKey = entryVectorKey(s);
    const aiExcl = !!this.plugin?.data?.aiExcluded?.[vKey];
    const moodHtml = s.mood ? `<button type="button" class="ds-cmood${this.S.mood === s.mood ? " is-on" : ""}" data-moodchip="${esc(s.mood)}">${esc(s.mood)}</button>` : "";
    const weatherHtml = wText ? `<span class="ds-cweather">${esc(wText)}</span>` : "";
    const metaParts = [];
    if (s.time) metaParts.push(`<span class="ds-t">${esc(sectionTimeLabel(s))}</span>`);
    if (s.late && !s.buji) metaParts.push('<span class="ds-late">\u51CC\u6668</span>');
    if (s.buji) metaParts.push('<span class="ds-buji-mark">\u8865\u8BB0</span>');
    if (moodHtml) metaParts.push(moodHtml);
    if (weatherHtml) metaParts.push(weatherHtml);
    const when = metaParts.join('<span class="ds-meta-dot" aria-hidden="true">\xB7</span>');
    const exclBadge = aiExcl ? '<span class="ds-cexcl"><span data-icon="shield-off"></span><span class="ds-sr-only">\u4E0D\u53C2\u4E0E AI</span></span>' : "";
    const subClean = s.buji ? s.sub.replace(/^\u8865\u8BB0\s*[·|｜:\uFF1A-]?\s*/, "") : s.sub;
    const sub = subClean ? `<h3 class="ds-sub">${highlight(`>${esc(subClean)}<`, this.S.q).slice(1, -1)}</h3>` : "";
    const ctx = { resolve: (l) => this.store.resolve(l, s.path) };
    const extra = s.tags.filter((t) => !s.tagLine.includes(t));
    const own = [...s.tagLine, ...extra];
    const tags = [...own, ...dayTags.filter((t) => !own.includes(t))];
    if (this.S.editing === key && this.S.sheet !== "edit") {
      if (this.searchModal?.open) return `<article class="ds-card is-editing ds-inline-edit" data-key="${esc(key)}"><header class="ds-chead">${when}</header>${sub}<div class="ds-tags">${tags.map((tag) => `<span class="ds-tag">#${esc(tag)}</span>`).join("")}</div><div class="ds-edhost"></div></article>`;
      return `<article class="ds-card is-editing" data-key="${esc(key)}"><div class="ds-edhost"></div></article>`;
    }
    const showClamp = long && !this.searchModal?.open && !opts.unclamped;
    const rendered = highlight(renderMarkdown(s.content, ctx), this.S.q);
    const cardImgs = showClamp ? extractCardImages(rendered) : [];
    let stripHtml = "";
    if (cardImgs.length) {
      const shown = cardImgs.slice(0, 3);
      const extraCnt = cardImgs.length - 3;
      stripHtml = `<div class="ds-collapsed-strip cnt-${shown.length}">${shown.map((img, i) => `<button type="button" class="ds-strip-thumb" data-strip-idx="${i}"><img loading="lazy" decoding="async" alt="" src="${img.url}" data-path="${img.path}">${i === 2 && extraCnt > 0 ? `<span class="ds-strip-more">+${extraCnt}</span>` : ""}</button>`).join("")}</div>`;
    }
    const charCnt = showClamp ? countDiaryChars(s.text || s.content || "") : 0;
    const moreLabel = charCnt > 0 ? `\u7EE7\u7EED\u9605\u8BFB \xB7 ${charCnt} \u5B57` : "\u7EE7\u7EED\u9605\u8BFB";
    const hasFoot = tags.length || showClamp;
    return `<article class="ds-card${s.buji ? " is-buji" : ""}" data-key="${esc(key)}">
      <header class="ds-chead">${when}<span class="ds-badges">${s.hasVoice ? '<span data-icon="mic"></span>' : ""}${exclBadge}</span>
        <button type="button" class="ds-kebab clickable-icon" data-menu="${esc(key)}"><span data-icon="more-horizontal"></span><span class="ds-sr-only">\u66F4\u591A</span></button>
        ${this.S.menu === key ? `<div class="ds-menu" role="menu"><button type="button" data-readkey="${esc(key)}"><span data-icon="book-open"></span>\u6C89\u6D78\u9605\u8BFB</button><button type="button" data-editkey="${esc(key)}"><span data-icon="pencil"></span>\u7F16\u8F91</button><button type="button" data-copykey="${esc(key)}"><span data-icon="copy"></span>\u590D\u5236</button><div class="ds-menu-sep" role="separator"></div><button type="button" data-sharekey="${esc(key)}"><span data-icon="image"></span>\u751F\u6210\u5206\u4EAB\u957F\u56FE</button><button type="button" data-trackkey="${esc(key)}"><span data-icon="git-branch"></span>\u52A0\u5165\u6301\u7EED\u5173\u6CE8</button><button type="button" data-capkey="${esc(key)}"><span data-icon="clock"></span>\u5C01\u5B58\u4E3A\u65F6\u95F4\u80F6\u56CA</button><div class="ds-menu-sep" role="separator"></div><button type="button" data-exclkey="${esc(key)}"><span data-icon="shield-off"></span>${aiExcl ? "\u6062\u590D\u53C2\u4E0E AI" : "\u6392\u9664 AI \u5904\u7406"}</button><button type="button" data-openkey="${esc(key)}"><span data-icon="file-text"></span>\u6253\u5F00\u6E90\u6587\u4EF6</button><button type="button" data-delkey="${esc(key)}" class="mod-warning"><span data-icon="trash-2"></span>\u5220\u9664</button></div>` : ""}
      </header>
      ${sub}
      <div class="ds-body-wrap${showClamp ? " is-clamped" : ""}"${showClamp ? ` style="max-height:${CLAMP_PX}px"` : ""}><div class="ds-body">${rendered}</div></div>
      ${stripHtml}
      ${hasFoot ? `<footer class="ds-card-foot"><div class="ds-tags">${tags.map((t) => `<button type="button" class="ds-tag${own.includes(t) ? "" : " ds-dtag"}${this.S.tag === t ? " is-on" : ""}" data-tag="${esc(t)}">#${esc(t)}</button>`).join("")}</div>${showClamp ? `<button type="button" class="ds-more" aria-expanded="false" data-more-label="${esc(moreLabel)}"><span class="ds-more-lbl">${esc(moreLabel)}</span><span class="ds-more-ic" data-icon="chevron-right"></span></button>` : ""}</footer>` : ""}
    </article>`;
  }
  dayLabel(d) {
    const dt = parseYmd(d);
    return `${dt.getMonth() + 1}\u6708${dt.getDate()}\u65E5<span class="ds-wd"> \xB7 \u661F\u671F${"\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[dt.getDay()]}</span>`;
  }
  dayHeadHtml(d, todayLog) {
    const dt = parseYmd(d.date);
    const isToday = d.date === todayLog;
    const dayNum = String(dt.getDate()).padStart(2, "0");
    const wd = `\u661F\u671F${"\u65E5\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D"[dt.getDay()]}`;
    return `<div class="ds-day-head"><span class="ds-day-num">${dayNum}</span><span class="ds-wd">${wd}</span>${isToday ? '<span class="ds-today-dot">\u4ECA\u5929</span>' : ""}<div class="ds-day-right">${!isToday ? `<button type="button" class="ds-day-buji" data-bujiday="${d.date}">+ \u8865\u8BB0</button>` : ""}<span class="ds-dcount">${d.sections.length} \u7BC7</span></div></div>`;
  }
  renderStream() {
    const all = this.visibleDays(), days = all.slice(0, this.S.limit), el = this.root.querySelector(".ds-stream");
    const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
    el.querySelectorAll("audio").forEach((a) => a.pause());
    if (this.searchModal?.open) {
      const selected = this.renderDesktopResults(all);
      el.innerHTML = selected ? `<div class="ds-modal-date">${this.dayLabel(selected.date)}</div>${this.card(selected)}` : '<div class="ds-preview-empty">\u9009\u62E9\u4E00\u6761\u65E5\u8BB0\u67E5\u770B\u5168\u6587</div>';
    }
    else if (!this.store.loaded) el.innerHTML = '<div class="ds-empty">\u8BFB\u53D6\u4E2D\u2026</div>';
    else if (!this.days().length) el.innerHTML = `<div class="ds-empty">\u300C${esc(this.store.folder)}\u300D\u91CC\u8FD8\u6CA1\u6709\u65E5\u8BB0\u3002<br>\u70B9\u53F3\u4E0A\u89D2\u300C\u5199\u65E5\u8BB0\u300D\u5199\u4E0B\u7B2C\u4E00\u6761\u5427\u3002</div>`;
    else if (!all.length) el.innerHTML = '<div class="ds-empty">\u6CA1\u6709\u627E\u5230\u5339\u914D\u7684\u65E5\u8BB0</div>';
    else el.innerHTML = days.map((d) => {
      const coverPath = this.plugin?.data?.dayCovers?.[d.date];
      const coverRes = coverPath ? this.store.resolve(coverPath, d.path) : null;
      const coverHtml = coverRes?.url ? `<button type="button" class="ds-day-cover" data-cover-date="${esc(d.date)}" data-cover-path="${esc(coverRes.path)}" data-cover-url="${esc(coverRes.url)}"><img loading="lazy" decoding="async" alt="" src="${esc(coverRes.url)}"></button>` : "";
      return `<section class="ds-day" data-date="${d.date}">${this.dayHeadHtml(d, todayLog)}${coverHtml}${d.sections.map((s, i) => this.card(s, i === d.sections.length - 1 ? d.dayTags || [] : [])).join("")}</section>`;
    }).join("") + (all.length > days.length ? `<button type="button" class="ds-loadmore" data-act="more">\u52A0\u8F7D\u66F4\u65E9\u7684\u65E5\u8BB0\uFF08\u8FD8\u6709 ${all.length - days.length} \u5929\uFF09</button>` : "");
    this.hasMoreDays = !this.searchModal?.open && all.length > days.length;
    this.icons(el);
    this.wireMedia(el);
    this.syncVisibleMonth();
    const n = all.reduce((a, d) => a + d.sections.length, 0);
    const f = this.root.querySelector(".ds-filterbar");
    this.root.querySelector(".ds-q").disabled = !this.S.searchOpen || !!this.S.editing;
    this.root.querySelector(".ds-searchclear").disabled = !this.S.searchOpen || !!this.S.editing;
    const dismiss = this.searchModal?.querySelector(".ds-modal-dismiss");
    if (dismiss) dismiss.disabled = false;
    const searchHint = this.searchModal?.querySelector(".ds-modal-foot>span:last-child");
    if (searchHint) searchHint.textContent = this.S.editing ? "\u4FDD\u5B58\u6216\u53D6\u6D88\u7F16\u8F91\u540E\u7EE7\u7EED\u641C\u7D22" : "\u2191 \u2193 \u9009\u62E9\u65E5\u8BB0";
    const parts = [];
    if (this.S.date) parts.push(this.fmtDate(this.S.date));
    if (this.S.filter) parts.push(this.fdef(this.S.filter).label);
    if (this.S.mood) parts.push(`\u5FC3\u60C5\uFF1A${this.S.mood}`);
    if (this.S.tag) parts.push("#" + this.S.tag);
    if (this.S.q) parts.push("\u201C" + this.S.q + "\u201D");
    const navDates = this.days().map((d) => d.date).sort();
    const curDateIdx = this.S.date ? navDates.indexOf(this.S.date) : -1;
    const prevDate = curDateIdx > 0 ? navDates[curDateIdx - 1] : null;
    const nextDate = curDateIdx >= 0 && curDateIdx < navDates.length - 1 ? navDates[curDateIdx + 1] : null;
    const jumpHtml = this.S.date ? `<span class="ds-jump-nav"><button type="button" class="ds-jump-btn" data-jumpdate="${esc(prevDate || "")}"${prevDate ? "" : " disabled"}>\u2039 \u524D\u4E00\u5929</button><button type="button" class="ds-jump-btn" data-jumpdate="${esc(nextDate || "")}"${nextDate ? "" : " disabled"}>\u540E\u4E00\u5929 \u203A</button></span>` : "";
    const semBtnHtml = this.S.q.trim() && this.settings?.geminiApiKey ? `<button type="button" class="ds-jump-btn${this.semanticMode ? " is-on" : ""}" data-act="toggle-semantic">${this.semanticBusy ? "\u8BED\u4E49\u68C0\u7D22\u4E2D\u2026" : this.semanticMode ? "\u8BED\u4E49\u6DF7\u5408 \u2713" : "\u5207\u8BED\u4E49\u6DF7\u5408"}</button>` : "";
    f.hidden = !parts.length;
    this.root.toggleClass("has-filters", !!parts.length);
    this.root.querySelector(".ds-searchclear").hidden = !this.S.q;
    f.innerHTML = parts.length ? `<div class="ds-filter-pills">${parts.map((p) => `<span class="ds-active-pill">${esc(p)}</span>`).join("")}</div>${jumpHtml}${semBtnHtml}<span class="ds-active-count">${n} \u7BC7</span><button type="button" data-act="clear">\u6E05\u9664</button>` : "";
    if (this.S.sheet !== "edit") {
      this.editComposer?.destroy();
      this.editComposer = null;
      const host = el.querySelector(".ds-edhost");
      if (host && this.S.editing) {
        const s = this.section(this.S.editing);
        if (!s) {
          this.S.editing = null;
          return;
        }
        this.mountEditComposer(host, s, { sheet: false, inline: !!this.searchModal?.open });
        const ta = host.querySelector("textarea");
        if (ta) {
          ta.focus({ preventScroll: !!this.searchModal?.open });
          const caret = this.searchModal?.open ? 0 : ta.value.length;
          ta.setSelectionRange(caret, caret);
        }
      }
    }
    if (this.S.sheet === "cal") this.renderCalPreview();
  }
  wireMedia(el) {
    el.querySelectorAll(".ds-voice").forEach((v) => {
      const au = v.querySelector("audio"), btn = v.querySelector(".ds-vplay"), dur = v.querySelector(".ds-vdur"), bar = v.querySelector(".ds-vbar i");
      const fmt = (s) => isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "--:--";
      au.addEventListener("loadedmetadata", () => {
        dur.textContent = fmt(au.duration);
      });
      au.addEventListener("timeupdate", () => {
        if (au.duration) bar.style.width = `${au.currentTime / au.duration * 100}%`;
        dur.textContent = fmt(au.paused ? au.duration : au.currentTime);
      });
      au.addEventListener("ended", () => {
        (0, import_obsidian3.setIcon)(btn, "play");
        v.removeClass("is-playing");
        bar.style.width = "0";
        dur.textContent = fmt(au.duration);
      });
      au.addEventListener("error", () => {
        dur.textContent = "\u65E0\u6CD5\u64AD\u653E";
      });
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (au.paused) {
          this.root.querySelectorAll(".ds-voice audio").forEach((o) => {
            if (o !== au) o.pause();
          });
          void au.play();
          (0, import_obsidian3.setIcon)(btn, "pause");
          v.addClass("is-playing");
        } else {
          au.pause();
          (0, import_obsidian3.setIcon)(btn, "play");
          v.removeClass("is-playing");
        }
      });
      au.addEventListener("pause", () => {
        (0, import_obsidian3.setIcon)(btn, "play");
        v.removeClass("is-playing");
      });
    });
  }
  /** 筛选变化后回到搜索框位置（不把撰写框也滚走，除非本来就在上面） */
  toTop() {
    const top = this.root.querySelector(".ds-anchor");
    const y = Math.max(0, top.offsetTop - 12);
    if (this.contentEl.scrollTop > y) this.contentEl.scrollTop = y;
  }
  toast(msg, action) {
    const t = this.root.querySelector(".ds-toast");
    t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button" data-act="toastaction">${esc(action.label)}</button>` : ""}`;
    t.hidden = false;
    t._run = action?.run;
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      t.hidden = true;
    }, action ? 8e3 : 2600);
  }
  flash(path) {
    window.setTimeout(() => {
      const d = this.store.days.get(path);
      if (!d) return;
      const key = `${path}#${d.sections.length - 1}`;
      const el = this.root.querySelector(`[data-key="${CSS.escape(key)}"]`);
      if (el) {
        el.addClass("is-flash");
        el.scrollIntoView({ block: "nearest" });
      }
    }, 30);
  }
  renderConfirm() {
    const el = this.root.querySelector(".ds-confirm");
    const s = this.S.confirm ? this.section(this.S.confirm) : null;
    if (!s) {
      el.hidden = true;
      el.innerHTML = "";
      return;
    }
    const d = this.store.days.get(s.path);
    const last = d && d.sections.length === 1;
    el.hidden = false;
    el.innerHTML = `<div class="ds-cf" role="dialog" aria-modal="true"><h4>\u5220\u9664\u8FD9\u6761\u65E5\u8BB0\uFF1F</h4>
      <p>\u5C06\u4ECE <code>${esc(s.path)}</code> \u4E2D\u5220\u9664\u300C${esc(s.hdr ? s.hdr.replace(/^##\s+/, "") : "\u8FD9\u4E00\u5929\u7684\u5185\u5BB9")}\u300D${last ? "\u3002\u8FD9\u662F\u5F53\u5929\u552F\u4E00\u4E00\u6761\uFF0C\u6574\u4E2A\u6587\u4EF6\u4F1A\u79FB\u5230 Obsidian \u7684\u56DE\u6536\u7AD9\uFF08.trash\uFF09\u3002" : "\u8FD9\u4E00\u8282\uFF0C\u5176\u4ED6\u5185\u5BB9\u4E0D\u52A8\u3002"}\u9644\u4EF6\u6587\u4EF6\u4F1A\u4FDD\u7559\u3002\u5220\u9664\u540E\u51E0\u79D2\u5185\u53EF\u4EE5\u64A4\u9500\uFF0C\u4E5F\u80FD\u5728\u63D2\u4EF6\u8BBE\u7F6E\u7684\u300C\u6700\u8FD1\u5220\u9664\u300D\u91CC\u627E\u56DE\u3002</p>
      <div class="ds-cf-btns"><button type="button" data-act="cf-cancel">\u53D6\u6D88</button><button type="button" class="mod-warning" data-act="cf-ok">\u5220\u9664</button></div></div>`;
  }
  /* ---------------- 交互 ---------------- */
  toggleCardExpand(card, forceOpen = null) {
    const wrap = card?.querySelector(".ds-body-wrap");
    const btn = card?.querySelector(".ds-more");
    const strip = card?.querySelector(".ds-collapsed-strip");
    if (!wrap) return;
    const isClamped = wrap.classList.contains("is-clamped");
    const willOpen = forceOpen === null ? isClamped : !!forceOpen;
    if (willOpen === !isClamped) return;
    const reduced = this.root?.ownerDocument?.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const lbl = btn?.querySelector(".ds-more-lbl") || btn?.querySelector(".ds-more-sr");
    if (willOpen) {
      const startH = wrap.getBoundingClientRect().height;
      if (!reduced) wrap.style.maxHeight = `${startH}px`;
      wrap.classList.remove("is-clamped");
      wrap.classList.add("is-expanded");
      if (strip) strip.hidden = true;
      if (reduced) {
        wrap.style.maxHeight = "none";
      } else {
        const endH = wrap.scrollHeight;
        window.requestAnimationFrame(() => {
          wrap.style.maxHeight = `${endH}px`;
        });
        const onEnd = (ev) => {
          if (ev.propertyName !== "max-height") return;
          wrap.style.maxHeight = "none";
          wrap.removeEventListener("transitionend", onEnd);
        };
        wrap.addEventListener("transitionend", onEnd);
      }
      btn?.classList.add("is-open");
      btn?.setAttribute("aria-expanded", "true");
      if (lbl) lbl.textContent = "\u6536\u8D77";
    } else {
      if (!reduced) {
        wrap.style.maxHeight = `${wrap.getBoundingClientRect().height}px`;
        void wrap.offsetHeight;
      }
      wrap.classList.remove("is-expanded");
      wrap.classList.add("is-clamped");
      wrap.style.maxHeight = `${CLAMP_PX}px`;
      if (strip) strip.hidden = false;
      btn?.classList.remove("is-open");
      btn?.setAttribute("aria-expanded", "false");
      if (lbl) lbl.textContent = btn?.dataset?.moreLabel || "\u7EE7\u7EED\u9605\u8BFB";
    }
  }
  async onClick(e) {
    const target = e.target;
    if (target.closest(".ds-composer") || target.closest(".ds-edit-composer") || target.closest(".ds-edhost")) return;
    if (this.S.editing) {
      if (target.closest('[data-act="closesearch"]')) this.requestEditExit("search");
      return;
    }
    const a = target.closest("a");
    if (a?.classList.contains("ds-itag")) {
      e.preventDefault();
      this.S.tag = this.S.tag === a.dataset.tag ? null : a.dataset.tag;
      if (this.S.sheet === "cal" || this.S.sheet === "atlas" || this.S.sheet === "reader") this.setSheet(null);
      this.renderAll();
      return;
    }
    if (a?.classList.contains("internal-link")) {
      e.preventDefault();
      const card = a.closest(".ds-card");
      const s = card ? this.section(card.dataset.key) : null;
      if (this.S.sheet === "cal") this.setSheet(null);
      void this.app.workspace.openLinkText(a.dataset.href, s?.path || "", true);
      return;
    }
    const stripThumb = target.closest(".ds-strip-thumb");
    if (stripThumb) {
      const card = stripThumb.closest(".ds-card");
      const sec = card ? this.section(card.dataset.key) : null;
      const imgs = card ? [...card.querySelectorAll(".ds-body .ds-img img")] : [];
      if (imgs.length) {
        const items = imgs.map((x) => ({ url: x.src, path: x.dataset.path || "", date: sec?.date || "" }));
        this.lightbox?.open(items, Math.max(0, Number(stripThumb.dataset.stripIdx) || 0));
      }
      return;
    }
    const dayCoverBtn = target.closest(".ds-day-cover");
    if (dayCoverBtn) {
      this.lightbox?.open([{ url: dayCoverBtn.dataset.coverUrl || "", path: dayCoverBtn.dataset.coverPath || "", date: dayCoverBtn.dataset.coverDate || "" }], 0);
      return;
    }
    const img = target.closest(".ds-img img");
    if (img) {
      const card = img.closest(".ds-card");
      const sec = card ? this.section(card.dataset.key) : null;
      const scope = card || img.closest(".ds-body") || this.root;
      const imgs = [...scope.querySelectorAll(".ds-img img")];
      const items = imgs.map((x) => ({ url: x.src, path: x.dataset.path || "", date: sec?.date || "" }));
      this.lightbox?.open(items, Math.max(0, imgs.indexOf(img)));
      return;
    }
    const backdrop = target.closest(".ds-backdrop");
    if (backdrop) {
      this.setSheet(null);
      return;
    }
    const t = target.closest("button");
    if (this.S.menu && !(t && (t.dataset.menu || t.closest(".ds-menu")))) {
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
    }
    if (!t) {
      const clampedWrap = target.closest(".ds-body-wrap.is-clamped");
      if (clampedWrap && !target.closest("a,button,input,audio,.ds-voice,.ds-img")) {
        const sel = this.root?.ownerDocument?.defaultView?.getSelection?.();
        if (!sel || sel.isCollapsed) this.toggleCardExpand(clampedWrap.closest(".ds-card"), true);
      }
      return;
    }
    const act = t.dataset.act;
    if (act === "openwrite") {
      if (this.composer?.empty()) this.composer.setBackdate(null);
      this.setSheet("write");
      return;
    }
    if (act === "closesheet") {
      this.setSheet(null);
      return;
    }
    if (act === "toggleatlas") {
      this.setSheet(this.S.sheet === "atlas" ? null : "atlas");
      return;
    }
    if (t.dataset.hubtab) {
      const changed = this.hubTab !== t.dataset.hubtab;
      this.hubTab = t.dataset.hubtab;
      this.activeTrackId = null;
      this.renderHub();
      if (changed) {
        const hubBody = this.q(".ds-atlas-body");
        if (hubBody) hubBody.scrollTop = 0;
      }
      return;
    }
    if (act === "atlas-shuffle") {
      this.renderHub(true);
      return;
    }
    if (act === "gal-all" || act === "gal-feat") {
      this.galleryOnlyFeatured = act === "gal-feat";
      this.renderGalleryTab();
      return;
    }
    if (t.dataset.galidx !== void 0) {
      const items = this.q(".ds-atlas-body")?._galleryItems || [];
      if (items.length) this.lightbox?.open(items, Number(t.dataset.galidx) || 0);
      return;
    }
    if (t.dataset.trkfilter) {
      this.trackStatusFilter = t.dataset.trkfilter;
      this.renderTracksTab();
      return;
    }
    if (act === "track-new-toggle") {
      this.trackNewOpen = !this.trackNewOpen;
      this.renderTracksTab();
      return;
    }
    if (act === "clear-pending-link") {
      this.pendingLinkEntryKey = null;
      this.renderTracksTab();
      return;
    }
    if (act === "clear-write-ctx") {
      this.pendingTrackId = null;
      this.pendingCapsuleId = null;
      this.renderWriteContextBanner();
      return;
    }
    if (act === "track-create") {
      const title = this.q(".ds-ntrk-title")?.value || "";
      const nextStep = this.q(".ds-ntrk-next")?.value || "";
      const reviewDate = this.q(".ds-ntrk-rev")?.value || "";
      const initialSection = this.pendingLinkEntryKey ? this.section(this.pendingLinkEntryKey) : null;
      const tr = createTrackObj({ title, nextStep, reviewDate, initialSection });
      if (!tr) {
        new import_obsidian3.Notice("\u8BF7\u586B\u5199\u5173\u6CE8\u4E8B\u9879\u540D\u79F0");
        return;
      }
      this.plugin.data.tracks.unshift(tr);
      await this.plugin.saveAll();
      this.trackNewOpen = false;
      this.pendingLinkEntryKey = null;
      this.activeTrackId = tr.id;
      this.syncHubReminderDot();
      this.renderHub();
      this.toast(`\u5DF2\u521B\u5EFA\u7EBF\u7D22\u300C${tr.title}\u300D`);
      return;
    }
    if (act === "track-bind-pending") {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      const sec = this.pendingLinkEntryKey ? this.section(this.pendingLinkEntryKey) : null;
      if (tr && sec) {
        const lk = makeTrackLink(sec);
        if (lk && !(tr.links || []).some((x) => sameTrackLink(x, lk))) {
          tr.links = tr.links || [];
          tr.links.push(lk);
          tr.updatedAt = Date.now();
          await this.plugin.saveAll();
          this.toast(`\u5DF2\u5173\u8054\u5230\u300C${tr.title}\u300D`);
        } else {
          this.toast("\u8BE5\u65E5\u8BB0\u5DF2\u5728\u6B64\u7EBF\u7D22\u4E2D");
        }
        this.pendingLinkEntryKey = null;
        this.activeTrackId = tr.id;
        this.renderHub();
      }
      return;
    }
    if (act === "track-open") {
      this.activeTrackId = t.dataset.tid || null;
      this.trackLinkOpen = false;
      this.trackDeleteConfirmId = null;
      this.renderTracksTab();
      return;
    }
    if (act === "track-back") {
      this.activeTrackId = null;
      this.trackLinkOpen = false;
      this.trackDeleteConfirmId = null;
      this.renderTracksTab();
      return;
    }
    if (t.dataset.trkstatus) {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      if (tr) {
        tr.status = t.dataset.trkstatus;
        tr.updatedAt = Date.now();
        await this.plugin.saveAll();
        this.syncHubReminderDot();
        this.renderHub();
      }
      return;
    }
    if (act === "track-save") {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      if (tr) {
        tr.nextStep = String(this.q(".ds-trk-nextinp")?.value || "").trim().slice(0, 120);
        const rv = String(this.q(".ds-trk-revdate")?.value || "").trim();
        tr.reviewDate = /^\d{4}-\d{2}-\d{2}$/.test(rv) ? rv : "";
        tr.updatedAt = Date.now();
        await this.plugin.saveAll();
        this.syncHubReminderDot();
        this.renderHub();
        this.toast("\u5DF2\u66F4\u65B0\u7EBF\u7D22");
      }
      return;
    }
    if (act === "track-snooze") {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      if (tr) {
        const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
        const base = tr.reviewDate && tr.reviewDate > todayLog ? tr.reviewDate : todayLog;
        tr.reviewDate = shiftYmd(base, Number(t.dataset.days) || 7);
        tr.updatedAt = Date.now();
        await this.plugin.saveAll();
        this.syncHubReminderDot();
        this.renderHub();
        this.toast(`\u56DE\u770B\u65E5\u5DF2\u5EF6\u540E\u81F3 ${tr.reviewDate}`);
      }
      return;
    }
    if (act === "track-clear-rev") {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      if (tr) {
        tr.reviewDate = "";
        tr.updatedAt = Date.now();
        await this.plugin.saveAll();
        this.syncHubReminderDot();
        this.renderHub();
      }
      return;
    }
    if (act === "track-followup") {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      if (tr) {
        this.pendingTrackId = tr.id;
        this.pendingCapsuleId = null;
        if (this.composer?.empty()) this.composer.setBackdate(null);
        this.setSheet("write");
      }
      return;
    }
    if (act === "track-link-toggle") {
      this.trackLinkOpen = !this.trackLinkOpen;
      this.trackLinkQuery = "";
      this.renderTracksTab();
      return;
    }
    if (act === "track-attach") {
      const tr = this.plugin.data.tracks.find((x) => x.id === this.activeTrackId);
      const sec = this.section(t.dataset.key || "");
      if (tr && sec) {
        const lk = makeTrackLink(sec);
        if (lk && !(tr.links || []).some((x) => sameTrackLink(x, lk))) {
          tr.links = tr.links || [];
          tr.links.push(lk);
          tr.updatedAt = Date.now();
          await this.plugin.saveAll();
          this.renderTracksTab();
          this.toast("\u5DF2\u5173\u8054\u65E5\u8BB0");
        }
      }
      return;
    }
    if (act === "track-unlink") {
      const tr = this.plugin.data.tracks.find((x) => x.id === t.dataset.tid);
      const idx = Number(t.dataset.lidx);
      if (tr && Array.isArray(tr.links) && idx >= 0 && idx < tr.links.length) {
        tr.links.splice(idx, 1);
        tr.updatedAt = Date.now();
        await this.plugin.saveAll();
        this.renderTracksTab();
        this.toast("\u5DF2\u89E3\u9664\u5173\u8054\uFF08\u539F\u65E5\u8BB0\u4FDD\u7559\uFF09");
      }
      return;
    }
    if (act === "track-del") {
      this.trackDeleteConfirmId = t.dataset.tid || null;
      this.renderTracksTab();
      return;
    }
    if (act === "track-del-no") {
      this.trackDeleteConfirmId = null;
      this.renderTracksTab();
      return;
    }
    if (act === "track-del-ok") {
      this.plugin.data.tracks = this.plugin.data.tracks.filter((x) => x.id !== t.dataset.tid);
      await this.plugin.saveAll();
      this.activeTrackId = null;
      this.trackDeleteConfirmId = null;
      this.syncHubReminderDot();
      this.renderHub();
      this.toast("\u5DF2\u5220\u9664\u7EBF\u7D22\uFF08\u539F\u65E5\u8BB0\u4FDD\u7559\uFF09");
      return;
    }
    if (act === "cap-new-toggle") {
      this.capsuleNewOpen = !this.capsuleNewOpen;
      if (!this.capsuleNewOpen) this.pendingLinkEntryKey = null;
      this.renderCapsulesTab();
      return;
    }
    if (t.dataset.capPreset) {
      const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
      const inp = this.q(".ds-ncap-date");
      if (inp) inp.value = shiftYmd(todayLog, Number(t.dataset.capPreset) || 30);
      return;
    }
    if (act === "cap-create") {
      const todayLog = logicalDate(/* @__PURE__ */ new Date(), this.settings.dayStartHour);
      const sourceSec = this.pendingLinkEntryKey ? this.section(this.pendingLinkEntryKey) : null;
      const cap = createCapsuleObj({
        title: this.q(".ds-ncap-title")?.value || "",
        body: this.q(".ds-ncap-body")?.value || "",
        unlockDate: this.q(".ds-ncap-date")?.value || "",
        createdDate: sourceSec?.date || todayLog,
        mood: sourceSec?.mood || "",
        weather: sourceSec?.weather || null,
        tags: sourceSec?.tags || [],
        sourceKey: this.pendingLinkEntryKey || ""
      });
      if (!cap) {
        new import_obsidian3.Notice("\u8BF7\u586B\u5199\u80F6\u56CA\u5185\u5BB9\u5E76\u9009\u62E9\u5F00\u542F\u65E5\u671F");
        return;
      }
      this.plugin.data.capsules.unshift(cap);
      await this.plugin.saveAll();
      this.capsuleNewOpen = false;
      this.pendingLinkEntryKey = null;
      this.syncHubReminderDot();
      this.renderHub();
      this.toast(`\u5DF2\u5C01\u5B58\u65F6\u95F4\u80F6\u56CA\uFF0C\u5C06\u4E8E ${cap.unlockDate} \u5F00\u542F`);
      return;
    }
    if (act === "cap-early") {
      this.capsuleEarlyConfirmId = t.dataset.cid || null;
      this.renderCapsulesTab();
      return;
    }
    if (act === "cap-early-no") {
      this.capsuleEarlyConfirmId = null;
      this.renderCapsulesTab();
      return;
    }
    if (act === "cap-open") {
      const cap = this.plugin.data.capsules.find((x) => x.id === t.dataset.cid);
      if (cap) {
        cap.openedAt = Date.now();
        await this.plugin.saveAll();
        this.capsuleEarlyConfirmId = null;
        this.syncHubReminderDot();
        this.renderHub();
        this.toast("\u65F6\u95F4\u80F6\u56CA\u5DF2\u62C6\u5C01");
      }
      return;
    }
    if (act === "cap-reply") {
      const cap = this.plugin.data.capsules.find((x) => x.id === t.dataset.cid);
      if (cap && this.composer) {
        this.pendingCapsuleId = cap.id;
        this.pendingTrackId = null;
        if (this.composer.empty()) {
          this.composer.setBackdate(null);
          this.composer.sub = `\u56DE\u4FE1 \xB7 ${cap.title}`;
          this.composer.subOpen = true;
          this.composer.renderFields();
          this.composer.update();
        }
        this.setSheet("write");
      }
      return;
    }
    if (act === "cap-del") {
      this.capsuleDeleteConfirmId = t.dataset.cid || null;
      this.renderCapsulesTab();
      return;
    }
    if (act === "cap-del-ok") {
      this.plugin.data.capsules = this.plugin.data.capsules.filter((x) => x.id !== t.dataset.cid);
      await this.plugin.saveAll();
      this.capsuleDeleteConfirmId = null;
      this.syncHubReminderDot();
      this.renderHub();
      this.toast("\u5DF2\u5220\u9664\u65F6\u95F4\u80F6\u56CA");
      return;
    }
    if (t.dataset.shareScope && this.shareState) {
      this.shareState.scope = t.dataset.shareScope;
      void this.renderShareSheet();
      return;
    }
    if (t.dataset.shareTheme && this.shareState) {
      this.shareState.theme = t.dataset.shareTheme;
      void this.renderShareSheet();
      return;
    }
    if (t.dataset.shareOpt && this.shareState) {
      this.shareState[t.dataset.shareOpt] = !this.shareState[t.dataset.shareOpt];
      void this.renderShareSheet();
      return;
    }
    if (act === "share-save" || act === "share-copy") {
      void this.exportShareImage(act === "share-copy" ? "copy" : "save");
      return;
    }
    if (act === "ai-idx-sync" && this.plugin?.ai) {
      void this.plugin.ai.syncVectors(this.allSections(), this.plugin.data.aiExcluded || {}, this.aiConfig()).then((r) => {
        if (r) this.toast(`\u5411\u91CF\u7D22\u5F15\u5DF2\u66F4\u65B0\uFF08\u65B0\u589E ${r.indexedNow} \u7BC7\uFF09`);
      }).catch((err) => new import_obsidian3.Notice(`\u7D22\u5F15\u5931\u8D25\uFF1A${err?.message || err}`));
      return;
    }
    if (act === "ai-idx-cancel") {
      this.plugin?.ai?.cancelIndexing();
      return;
    }
    if (act === "ai-ask") {
      void this.runAiAsk();
      return;
    }
    if (t.dataset.airevrange) {
      this.aiReviewRange = t.dataset.airevrange;
      this.renderAiTab();
      return;
    }
    if (act === "ai-review") {
      void this.runAiReview();
      return;
    }
    if (act === "toggle-semantic") {
      this.semanticMode = !this.semanticMode;
      if (this.semanticMode) void this.runSemanticSearch();
      else {
        this.semanticHitKeys = null;
        this.renderStream();
      }
      return;
    }
    if (t.dataset.jumpdate) {
      this.S.date = t.dataset.jumpdate;
      this.S.limit = 30;
      this.renderAll();
      this.toTop();
      return;
    }
    if (act === "reader-serif") {
      this.settings.readingSerif = !this.settings.readingSerif;
      await this.plugin.saveAll();
      this.applyPalette();
      this.renderReaderSheet();
      return;
    }
    if (act === "reader-size") {
      const cur = Number(this.settings.readingFontSize) || 15;
      this.settings.readingFontSize = Math.max(13, Math.min(20, cur + (Number(t.dataset.delta) || 0)));
      await this.plugin.saveAll();
      this.applyPalette();
      this.renderReaderSheet();
      return;
    }
    if (act === "reader-lh") {
      const cur = Number(this.settings.readingLineHeight) || 1.8;
      this.settings.readingLineHeight = cur < 1.7 ? 1.8 : cur < 1.95 ? 2.0 : 1.6;
      await this.plugin.saveAll();
      this.applyPalette();
      this.renderReaderSheet();
      return;
    }
    if (act === "reader-echo-toggle") {
      this.readerEchoOpen = !this.readerEchoOpen;
      this.renderReaderSheet();
      return;
    }
    if (t.dataset.bujiday) {
      this.composer?.setBackdate(t.dataset.bujiday);
      this.setSheet("write");
      return;
    }
    if (t.dataset.resultkey) {
      this.searchSelected = t.dataset.resultkey;
      this.S.menu = null;
      this.renderStream();
      return;
    }
    if (act === "closesearch") {
      this.toggleSearch(false);
      return;
    }
    if (t.classList.contains("ds-more")) {
      this.toggleCardExpand(t.closest(".ds-card"));
      return;
    }
    if (t.dataset.menu) {
      this.S.menu = this.S.menu === t.dataset.menu ? null : t.dataset.menu;
      this.renderStream();
      this.syncOverlayScope();
      return;
    }
    if (t.dataset.copykey) {
      const s = this.section(t.dataset.copykey);
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
      if (!s) return;
      const ok = await this.copyText(sectionCopyText(s));
      this.toast(ok ? "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F" : "\u590D\u5236\u5931\u8D25");
      return;
    }
    if (t.dataset.readkey) {
      const k = t.dataset.readkey;
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
      this.openReader(k);
      return;
    }
    if (t.dataset.exclkey) {
      const s = this.section(t.dataset.exclkey);
      this.S.menu = null;
      if (s && this.plugin?.data) {
        const map = this.plugin.data.aiExcluded || (this.plugin.data.aiExcluded = {});
        const vk = entryVectorKey(s);
        if (map[vk]) {
          delete map[vk];
          this.toast("\u5DF2\u6062\u590D\u8BE5\u7BC7\u53C2\u4E0E AI \u68C0\u7D22\u4E0E\u56DE\u987E");
        } else {
          map[vk] = true;
          await this.plugin.ai?.removeExcludedVector(vk);
          this.toast("\u5DF2\u6392\u9664\u8BE5\u7BC7 AI \u5904\u7406\u5E76\u6E05\u9664\u672C\u5730\u5411\u91CF");
        }
        await this.plugin.saveAll();
      }
      this.renderStream();
      this.syncOverlayScope();
      return;
    }
    if (t.dataset.sharekey) {
      const k = t.dataset.sharekey;
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
      this.openShareStudio(k);
      return;
    }
    if (t.dataset.trackkey) {
      this.pendingLinkEntryKey = t.dataset.trackkey;
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
      this.activeTrackId = null;
      this.trackStatusFilter = "active";
      this.openHub("tracks");
      return;
    }
    if (t.dataset.capkey) {
      this.pendingLinkEntryKey = t.dataset.capkey;
      this.S.menu = null;
      this.renderStream();
      this.syncOverlayScope();
      this.capsuleNewOpen = true;
      this.openHub("capsules");
      return;
    }
    if (t.dataset.editkey) {
      this.S.menu = null;
      this.S.editing = t.dataset.editkey;
      if (this.isMobileEditMode()) {
        this.renderStream();
        this.setSheet("edit");
      } else {
        this.renderStream();
        this.syncOverlayScope();
      }
      return;
    }
    if (t.dataset.delkey) {
      this.S.menu = null;
      if (this.S.sheet === "cal") this.setSheet(null);
      this.S.confirm = t.dataset.delkey;
      this.renderStream();
      this.renderConfirm();
      this.syncOverlayScope();
      return;
    }
    if (t.dataset.openkey) {
      const s = this.section(t.dataset.openkey);
      this.S.menu = null;
      if (this.S.sheet === "cal") this.setSheet(null);
      this.renderStream();
      this.syncOverlayScope();
      const f = s && this.store.fileAt(s.path);
      if (f) await this.app.workspace.getLeaf("tab").openFile(f, { eState: { line: s.start } });
      return;
    }
    if (act === "cf-cancel") {
      this.S.confirm = null;
      this.renderConfirm();
      this.syncOverlayScope();
      if (this.pending) this.renderAll();
      return;
    }
    if (act === "cf-ok") {
      const s = this.S.confirm ? this.section(this.S.confirm) : null;
      this.S.confirm = null;
      this.renderConfirm();
      this.syncOverlayScope();
      if (!s) return;
      try {
        const r = await this.store.remove(s);
        await this.plugin.rememberDelete(r);
        this.renderAll();
        this.toast(r.trashed ? "\u5DF2\u5220\u9664\uFF08\u5F53\u5929\u6587\u4EF6\u5DF2\u79FB\u5230\u56DE\u6536\u7AD9\uFF09" : "\u5DF2\u5220\u9664\u8FD9\u4E00\u6761", { label: "\u64A4\u9500", run: () => {
          void this.store.undo(r).then(() => {
            this.renderAll();
            this.toast("\u5DF2\u64A4\u9500\u5220\u9664");
          });
        } });
      } catch (err) {
        new import_obsidian3.Notice(err.message || String(err));
        this.renderAll();
      }
      return;
    }
    if (act === "toastaction") {
      const box = this.root.querySelector(".ds-toast");
      box.hidden = true;
      box._run?.();
      return;
    }
    if (act === "clear") {
      this.S.q = "";
      this.S.filter = "";
      this.S.tag = null;
      this.S.mood = null;
      this.S.date = null;
      this.semanticMode = false;
      this.semanticHitKeys = null;
      this.root.querySelector(".ds-q").value = "";
      this.renderAll();
      this.toTop();
      return;
    }
    if (act === "more") {
      this.S.limit += 30;
      this.renderStream();
      return;
    }
    if (act === "togglecal") {
      if (this.visibleMonth && this.S.month !== this.visibleMonth) {
        this.S.month = this.visibleMonth;
        this.renderMonth();
      }
      if (this.root.classList.contains("is-narrow")) {
        this.setSheet(this.S.sheet === "cal" ? null : "cal");
      } else {
        this.root.classList.toggle("is-side-collapsed");
      }
      return;
    }
    if (act === "togglesearch") {
      this.toggleSearch(!this.S.searchOpen);
      return;
    }
    if (act === "clearsearch") {
      this.S.q = "";
      this.S.limit = 30;
      const input = this.root.querySelector(".ds-q");
      input.value = "";
      this.renderStream();
      input.focus({ preventScroll: true });
      return;
    }
    if (t.dataset.chip !== void 0) {
      this.S.filter = t.dataset.chip;
      this.S.limit = 30;
      if (this.S.sheet === "atlas") this.setSheet(null);
      this.renderAll();
      this.toTop();
      return;
    }
    if (t.dataset.moodchip !== void 0) {
      const v = t.dataset.moodchip;
      this.S.mood = this.S.mood === v ? null : v;
      this.S.limit = 30;
      if (this.S.sheet === "atlas" || this.S.sheet === "cal") this.setSheet(null);
      this.renderAll();
      this.toTop();
      return;
    }
    if (t.dataset.tagchip !== void 0 || t.dataset.tag) {
      const v = t.dataset.tagchip ?? t.dataset.tag;
      this.S.tag = this.S.tag === v ? null : v;
      this.S.limit = 30;
      if (this.S.sheet === "atlas" || this.S.sheet === "reader" || this.S.sheet === "cal") this.setSheet(null);
      this.renderAll();
      this.toTop();
      return;
    }
    if (t.dataset.caljump) {
      this.S.date = t.dataset.caljump;
      this.S.limit = 30;
      if (this.S.sheet === "cal") this.setSheet(null);
      this.renderAll();
      this.toTop();
      return;
    }
    if (t.dataset.date) {
      if (this.S.sheet === "cal") {
        this.calPreviewDate = t.dataset.date;
        const ym = t.dataset.date.slice(0, 7);
        if (ym && this.S.month !== ym) this.S.month = ym;
        this.renderMonth();
        this.renderHeat();
        this.renderCalPreview();
        return;
      }
      this.S.date = this.S.date === t.dataset.date ? null : t.dataset.date;
      this.S.limit = 30;
      if (this.S.sheet === "atlas" || this.S.sheet === "reader") this.setSheet(null);
      this.renderAll();
      this.toTop();
      return;
    }
    if (t.dataset.mnav) {
      const [y, m] = this.S.month.split("-").map(Number);
      this.S.month = ymd(new Date(y, m - 1 + Number(t.dataset.mnav), 1)).slice(0, 7);
      if (this.S.sheet === "cal") this.calPreviewDate = this.pickCalPreviewDate(this.S.month);
      this.renderMonth();
      if (this.S.sheet === "cal") {
        this.renderHeat();
        this.renderCalPreview();
      }
      return;
    }
  }
};

// src/store.ts
var import_obsidian4 = require("obsidian");
var DATE_FILE = /^\d{4}-\d{2}-\d{2}\.md$/;
var DiaryStore = class {
  constructor(app, settings, owned = memOwned()) {
    this.app = app;
    this.settings = settings;
    this.owned = owned;
    __publicField(this, "days", /* @__PURE__ */ new Map());
    __publicField(this, "texts", /* @__PURE__ */ new Map());
    __publicField(this, "listeners", /* @__PURE__ */ new Set());
    __publicField(this, "timer", null);
    __publicField(this, "loaded", false);
  }
  ownedFor(path) {
    return this.owned.get(path);
  }
  /** 写入前后对比 frontmatter tags：新增的记为「插件加的」，被去掉的从记录里删掉 */
  track(path, before, after) {
    const b = before == null ? [] : fmTagList(before), a = fmTagList(after);
    const add = a.filter((t) => !b.includes(t) && t !== DEFAULT_TAG), rm = b.filter((t) => !a.includes(t));
    if (!add.length && !rm.length) return;
    const cur = this.owned.get(path).filter((t) => !rm.includes(t));
    for (const t of add) if (!cur.includes(t)) cur.push(t);
    this.owned.set(path, cur);
  }
  get folder() {
    return (0, import_obsidian4.normalizePath)(this.settings().diaryFolder || "\u65E5\u8BB0");
  }
  get attFolder() {
    return (0, import_obsidian4.normalizePath)(this.settings().attachmentFolder || "\u9644\u4EF6");
  }
  get hour() {
    return this.settings().dayStartHour;
  }
  /** 只认 日记/ 根目录下的 YYYY-MM-DD.md（子文件夹、其他记录/ 都忽略） */
  isDiaryPath(path) {
    const f = this.folder + "/";
    return path.startsWith(f) && !path.slice(f.length).includes("/") && DATE_FILE.test(path.slice(f.length));
  }
  guard(path) {
    const p = (0, import_obsidian4.normalizePath)(path);
    if (!(p.startsWith(this.folder + "/") || p.startsWith(this.attFolder + "/"))) throw new Error(`\u62D2\u7EDD\u5199\u5165\u65E5\u8BB0/\u9644\u4EF6\u6587\u4EF6\u5939\u4EE5\u5916\u7684\u8DEF\u5F84\uFF1A${p}`);
    if (p.split("/").includes("..")) throw new Error("\u975E\u6CD5\u8DEF\u5F84");
    return p;
  }
  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  emit() {
    if (this.timer != null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => {
      this.timer = null;
      this.listeners.forEach((f) => f());
    }, 120);
  }
  async loadAll() {
    this.days.clear();
    this.texts.clear();
    const files = this.app.vault.getMarkdownFiles().filter((f) => this.isDiaryPath(f.path));
    await Promise.all(files.map((f) => this.readFile(f)));
    this.loaded = true;
    this.emit();
  }
  async readFile(f) {
    const text = await this.app.vault.cachedRead(f);
    this.texts.set(f.path, text);
    let day = parseDay(f.path, text, this.hour);
    try {
      const fm = this.app.metadataCache.getFileCache?.(f)?.frontmatter;
      if (fm) day = withFmTags(day, normFmTags(fm.tags ?? fm.tag));
    } catch {
    }
    this.days.set(f.path, day);
    const own = this.owned.get(f.path), fmNow = fmTagList(text);
    if (own.length && own.some((t) => !fmNow.includes(t)) && text) this.owned.set(f.path, own.filter((t) => fmNow.includes(t)));
  }
  /* ---- vault 事件（含其他设备同步过来的修改） ---- */
  async onFileChanged(file) {
    if (file instanceof import_obsidian4.TFile && this.isDiaryPath(file.path)) {
      await this.readFile(file);
      this.emit();
    }
  }
  onFileDeleted(file) {
    if (this.days.delete(file.path)) {
      this.texts.delete(file.path);
      this.emit();
    }
  }
  async onFileRenamed(file, oldPath) {
    const had = this.days.delete(oldPath);
    this.texts.delete(oldPath);
    const own = this.owned.get(oldPath);
    if (own.length) {
      this.owned.set(oldPath, []);
      if (file instanceof import_obsidian4.TFile) this.owned.set(file.path, own);
    }
    if (file instanceof import_obsidian4.TFile && this.isDiaryPath(file.path)) await this.readFile(file);
    if (had || this.isDiaryPath(file.path)) this.emit();
  }
  list() {
    return [...this.days.values()].sort((a, b) => b.date.localeCompare(a.date));
  }
  pathFor(date) {
    return `${this.folder}/${date}.md`;
  }
  fileAt(path) {
    const f = this.app.vault.getAbstractFileByPath(path);
    return f instanceof import_obsidian4.TFile ? f : null;
  }
  resolve(link, sourcePath) {
    const clean = link.split("|")[0].replace(/[#^].*$/, "").trim();
    const mc = this.app.metadataCache;
    const base = clean.split("/").pop() || clean;
    const f = mc.getFirstLinkpathDest(clean, sourcePath) || this.fileAt((0, import_obsidian4.normalizePath)(clean)) || (base !== clean ? mc.getFirstLinkpathDest(base, sourcePath) : null);
    return f ? { url: this.app.vault.getResourcePath(f), path: f.path } : null;
  }
  async ensureFolder(folder) {
    const parts = (0, import_obsidian4.normalizePath)(folder).split("/");
    let cur = "";
    for (const p of parts) {
      cur = cur ? `${cur}/${p}` : p;
      const ex = this.app.vault.getAbstractFileByPath(cur);
      if (!ex) {
        try {
          await this.app.vault.createFolder(cur);
        } catch (e) {
          if (!(this.app.vault.getAbstractFileByPath(cur) instanceof import_obsidian4.TFolder)) throw e;
        }
      } else if (!(ex instanceof import_obsidian4.TFolder)) throw new Error(`${cur} \u4E0D\u662F\u6587\u4EF6\u5939`);
    }
  }
  /** 附件直接存到 附件/ 根目录（不建子文件夹），文件名带时间戳；重名就加后缀，绝不覆盖已有文件。返回库内路径 */
  async saveAttachment(a, when, n) {
    const d = new Date(when.getTime());
    const stamp = `${ymd(d).replace(/-/g, "")}_${hm(d).replace(":", "")}${pad2(d.getSeconds())}`;
    const dir = this.attFolder;
    await this.ensureFolder(dir);
    const base = a.kind === "img" ? `IMG_${stamp}` : `\u5F55\u97F3_${stamp}`;
    let path = this.guard(`${dir}/${base}${n ? "_" + n : ""}.${a.ext}`), k2 = 1;
    while (this.app.vault.getAbstractFileByPath(path)) path = this.guard(`${dir}/${base}_${n}-${k2++}.${a.ext}`);
    const buf = await a.blob.arrayBuffer();
    for (; ; ) {
      try {
        await this.app.vault.createBinary(path, buf);
        return path;
      } catch (e) {
        if (!this.app.vault.getAbstractFileByPath(path) || k2 > 50) throw e;
        path = this.guard(`${dir}/${base}_${n}-${k2++}.${a.ext}`);
      }
    }
  }
  async withAttachments(input, atts, when) {
    if (!atts.length) return { ...input, body: (input.body || "").replace(INLINE_IMG_RE, "") };
    const paths = [];
    for (let i = 0; i < atts.length; i++) paths.push(await this.saveAttachment(atts[i], when, i));
    const body = resolveInlineImages(input.body, atts, (_a, i) => paths[i]);
    return { ...input, body };
  }
  /** 新写一条：按「凌晨 N 点前算前一天」找到文件；不存在就新建 */
  async append(when, input, atts = [], recordedAt = null) {
    const date = logicalDate(when, this.hour);
    const path = this.guard(this.pathFor(date));
    const entry = await this.withAttachments({ ...input, ...entryTime(when, this.hour, recordedAt) }, atts, recordedAt || when);
    const src = this.settings().sourceValue || "memos";
    let file = this.fileAt(path), created = false;
    if (!file) {
      await this.ensureFolder(this.folder);
      try {
        const out = planAppend(null, date, entry, src, this.hour);
        file = await this.app.vault.create(path, out);
        created = true;
        this.track(path, null, out);
      } catch (e) {
        file = this.fileAt(path);
        if (!file) throw e;
      }
    }
    if (!created) await this.process(file, (data) => planAppend(data, date, entry, src, this.hour, this.owned.get(path)));
    await this.readFile(this.fileAt(path));
    this.emit();
    return { path, created, date };
  }
  async edit(s, input, atts = []) {
    const file = this.fileAt(this.guard(s.path));
    if (!file) throw new Error("\u6587\u4EF6\u4E0D\u5B58\u5728\u4E86");
    const entry = await this.withAttachments(input, atts, /* @__PURE__ */ new Date());
    await this.process(file, (data) => planEdit(data, refOf(s), entry, this.hour, this.owned.get(file.path)));
    await this.readFile(file);
    this.emit();
  }
  async remove(s) {
    const file = this.fileAt(this.guard(s.path));
    if (!file) throw new Error("\u6587\u4EF6\u4E0D\u5B58\u5728\u4E86");
    const cur = await this.app.vault.read(file);
    const pre = planDelete(cur, refOf(s), this.hour, this.owned.get(file.path));
    if (pre.emptyAfter) {
      await this.app.vault.trash(file, false);
      this.onFileDeleted(file);
      return { path: file.path, before: cur, after: "", removed: pre.removed, trashed: true, header: s.hdr || "\uFF08\u65E0\u6807\u9898\u6BB5\u843D\uFF09" };
    }
    let res = null;
    await this.process(file, (data) => {
      const r = planDelete(data, refOf(s), this.hour, this.owned.get(file.path));
      res = { path: file.path, before: data, after: r.text, removed: r.removed, trashed: false, header: s.hdr || "\uFF08\u65E0\u6807\u9898\u6BB5\u843D\uFF09" };
      return r.text;
    });
    await this.readFile(file);
    this.emit();
    return res;
  }
  /** 撤销删除：文件没再被改过就原样恢复；否则把删掉的内容追加回文件末尾 */
  /** vault.process + 记录 frontmatter 标签变化 */
  async process(file, fn) {
    let before = null, after = "";
    await this.app.vault.process(file, (data) => {
      before = data;
      after = fn(data);
      return after;
    });
    if (before != null) this.track(file.path, before, after);
  }
  async undo(r) {
    const path = this.guard(r.path);
    const file = this.fileAt(path);
    if (!file) {
      await this.ensureFolder(this.folder);
      await this.app.vault.create(path, r.before);
    } else await this.process(file, (data) => data === r.after ? r.before : syncFmTags(data, restoreAppend(data, r.removed), this.hour));
    const f = this.fileAt(path);
    if (f) await this.readFile(f);
    this.emit();
  }
  async restore(path, removed) {
    path = this.guard(path);
    const file = this.fileAt(path);
    if (!file) {
      const date = (path.match(/(\d{4}-\d{2}-\d{2})/) || [])[1] || ymd(/* @__PURE__ */ new Date());
      await this.ensureFolder(this.folder);
      await this.app.vault.create(path, syncFmTags(null, newFileText(date, this.settings().sourceValue || "memos") + "\n" + removed + "\n", this.hour));
    } else await this.process(file, (data) => syncFmTags(data, restoreAppend(data, removed), this.hour));
    const f = this.fileAt(path);
    if (f) await this.readFile(f);
    this.emit();
  }
};
function restoreAppend(data, removed) {
  const eol = (data.match(/\r\n|\n|\r/) || ["\n"])[0];
  const trailing = ((data.match(/(\r\n|\n|\r)*$/) || [""])[0].match(/\r\n|\n|\r/g) || []).length;
  return data + (trailing === 0 ? eol + eol : trailing === 1 ? eol : "") + removed.replace(/\r\n|\n|\r/g, eol) + eol;
}
function memOwned() {
  const m = /* @__PURE__ */ new Map();
  return { get: (p) => m.get(p) || [], set: (p, t) => {
    m.set(p, t);
  } };
}

// src/settings.ts
var DEFAULT_SETTINGS = {
  diaryFolder: "\u65E5\u8BB0",
  attachmentFolder: "\u9644\u4EF6",
  dayStartHour: 4,
  autoOpen: true,
  newestFirst: true,
  sourceValue: "memos",
  palette: "auto",
  asrLanguage: "zh",
  weatherAutoFetch: false,
  weatherLocationMode: "city",
  geminiApiKey: "",
  geminiBaseUrl: "https://generativelanguage.googleapis.com",
  qaModel: "gemini-3.5-flash-lite",
  reviewModel: "gemini-4-hydrogen",
  autoEmbedNewEntries: false,
  readingSerif: false,
  readingFontSize: 15,
  readingLineHeight: 1.8
};

// src/main.ts
var DiaryStreamPlugin = class extends import_obsidian5.Plugin {
  constructor() {
    super(...arguments);
    __publicField(this, "data", {
      settings: { ...DEFAULT_SETTINGS },
      recentDeletes: [],
      fmOwned: {},
      featuredPhotos: {},
      dayCovers: {},
      tracks: [],
      capsules: [],
      aiExcluded: {},
      qaHistory: [],
      aiReviews: []
    });
    __publicField(this, "store");
    __publicField(this, "asr");
    __publicField(this, "weather");
    __publicField(this, "ai");
  }
  async onload() {
    const saved = await this.loadData();
    this.data = {
      settings: { ...DEFAULT_SETTINGS, ...saved?.settings || {} },
      recentDeletes: Array.isArray(saved?.recentDeletes) ? saved.recentDeletes : [],
      fmOwned: saved?.fmOwned && typeof saved.fmOwned === "object" ? saved.fmOwned : {},
      featuredPhotos: saved?.featuredPhotos && typeof saved.featuredPhotos === "object" ? saved.featuredPhotos : {},
      dayCovers: saved?.dayCovers && typeof saved.dayCovers === "object" ? saved.dayCovers : {},
      tracks: Array.isArray(saved?.tracks) ? saved.tracks : [],
      capsules: Array.isArray(saved?.capsules) ? saved.capsules : [],
      aiExcluded: saved?.aiExcluded && typeof saved.aiExcluded === "object" ? saved.aiExcluded : {},
      qaHistory: Array.isArray(saved?.qaHistory) ? saved.qaHistory : [],
      aiReviews: Array.isArray(saved?.aiReviews) ? saved.aiReviews : []
    };
    this.asr = new TinyASRManager();
    this.weather = new WeatherService();
    this.ai = new GeminiDiaryService();
    void this.asr.refreshState();
    void this.ai.ensureCache();
    this.store = new DiaryStore(this.app, () => this.data.settings, {
      get: (p) => this.data.fmOwned[p] || [],
      set: (p, t) => {
        if (t.length) this.data.fmOwned[p] = t;
        else delete this.data.fmOwned[p];
        void this.saveAll();
      }
    });
    this.registerView(VIEW_TYPE, (leaf) => new DiaryStreamView(leaf, this));
    this.addRibbonIcon("book-open", "\u6253\u5F00\u65E5\u8BB0\u6D41", () => {
      void this.activateView();
    });
    this.addCommand({ id: "open-diary-stream", name: "\u6253\u5F00\u65E5\u8BB0\u6D41", callback: () => {
      void this.activateView();
    } });
    this.addCommand({ id: "open-diary-stream-atlas", name: "\u6253\u5F00\u65E5\u8BB0\u6D41\u5E74\u9274\u4E0E\u56DE\u987E", callback: async () => {
      await this.activateView();
      const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
      leaf?.view?.openHub?.("atlas");
    } });
    this.addCommand({ id: "open-diary-stream-gallery", name: "\u6253\u5F00\u65E5\u8BB0\u6D41\u7167\u7247\u753B\u67B6", callback: async () => {
      await this.activateView();
      const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
      leaf?.view?.openHub?.("gallery");
    } });
    this.addCommand({ id: "open-diary-stream-tracks", name: "\u6253\u5F00\u65E5\u8BB0\u6D41\u6301\u7EED\u5173\u6CE8", callback: async () => {
      await this.activateView();
      const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
      leaf?.view?.openHub?.("tracks");
    } });
    this.addCommand({ id: "open-diary-stream-capsules", name: "\u6253\u5F00\u65E5\u8BB0\u6D41\u65F6\u95F4\u80F6\u56CA", callback: async () => {
      await this.activateView();
      const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
      leaf?.view?.openHub?.("capsules");
    } });
    this.addCommand({ id: "open-diary-stream-ai", name: "\u6253\u5F00\u65E5\u8BB0\u6D41 AI \u95EE\u7B54\u4E0E\u56DE\u987E", callback: async () => {
      await this.activateView();
      const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
      leaf?.view?.openHub?.("ai");
    } });
    this.addSettingTab(new DiarySettingTab(this.app, this));
    this.registerEvent(this.app.vault.on("create", (f) => {
      void this.store.onFileChanged(f);
    }));
    this.registerEvent(this.app.vault.on("modify", (f) => {
      void this.store.onFileChanged(f);
    }));
    this.registerEvent(this.app.vault.on("delete", (f) => this.store.onFileDeleted(f)));
    this.registerEvent(this.app.vault.on("rename", (f, old) => {
      void this.store.onFileRenamed(f, old);
    }));
    this.registerEvent(this.app.metadataCache.on("changed", (f) => {
      void this.store.onFileChanged(f);
    }));
    this.app.workspace.onLayoutReady(async () => {
      await this.store.loadAll();
      if (this.data.settings.autoOpen) await this.activateView();
    });
  }
  onunload() {
    this.asr?.dispose();
    this.ai?.cancelIndexing();
  }
  /** 打开（或切换到）日记流；已有就复用，没有就开在主区域，并设为当前标签页 */
  async activateView() {
    const ws = this.app.workspace;
    let leaf = ws.getLeavesOfType(VIEW_TYPE)[0] || null;
    if (!leaf) {
      const active = ws.getMostRecentLeaf?.() || null;
      leaf = active && active.view?.getViewType() === "empty" ? active : ws.getLeaf(import_obsidian5.Platform.isMobile ? false : "tab");
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    ws.setActiveLeaf(leaf, { focus: true });
    await ws.revealLeaf(leaf);
  }
  async saveAll() {
    await this.saveData(this.data);
  }
  async rememberDelete(r) {
    this.data.recentDeletes.unshift({ path: r.path, removed: r.removed, at: Date.now(), header: r.header });
    this.data.recentDeletes = this.data.recentDeletes.slice(0, 50);
    await this.saveAll();
  }
};
var DiarySettingTab = class extends import_obsidian5.PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
    __publicField(this, "asrUnsub", null);
    __publicField(this, "aiUnsub", null);
  }
  hide() {
    this.asrUnsub?.();
    this.asrUnsub = null;
    this.aiUnsub?.();
    this.aiUnsub = null;
  }
  display() {
    this.asrUnsub?.();
    this.asrUnsub = null;
    this.aiUnsub?.();
    this.aiUnsub = null;
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.data.settings;
    const save = async (reload = false) => {
      await this.plugin.saveAll();
      if (reload) await this.plugin.store.loadAll();
    };
    new import_obsidian5.Setting(containerEl).setName("\u5916\u89C2\u8272\u8C03").setDesc("\u9009\u62E9\u65E5\u8BB0\u6D41\u7684\u5916\u89C2\u8272\u8C03\u65B9\u6848\uFF0C\u6D45\u8272\u548C\u6DF1\u8272\u6A21\u5F0F\u5747\u5373\u65F6\u751F\u6548\u3002").addDropdown((d) => {
      for (const [key, label] of PALETTES) d.addOption(key, label);
      d.setValue(s.palette || "auto").onChange(async (v) => {
        s.palette = v;
        await save();
        this.plugin.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => l.view.applyPalette?.());
      });
    });
    new import_obsidian5.Setting(containerEl).setName("\u4E66\u5377\u886C\u7EBF\u5B57\u4F53").setDesc("\u5F00\u542F\u540E\u5728\u65E5\u8BB0\u6B63\u6587\u4E0E\u6C89\u6D78\u9605\u8BFB\u5668\u4E2D\u4F7F\u7528\u5B8B\u4F53\u886C\u7EBF\u6392\u7248\uFF08\u5373\u65F6\u751F\u6548\uFF09\u3002").addToggle((t) => t.setValue(!!s.readingSerif).onChange(async (v) => {
      s.readingSerif = v;
      await save();
      this.plugin.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => l.view.applyPalette?.());
    }));
    new import_obsidian5.Setting(containerEl).setName("\u65E5\u8BB0\u6587\u4EF6\u5939").setDesc("\u53EA\u8BFB\u5199\u8FD9\u4E2A\u6587\u4EF6\u5939\u6839\u76EE\u5F55\u4E0B\u7684 YYYY-MM-DD.md\uFF1B\u5B50\u6587\u4EF6\u5939\uFF08\u5982 \u5176\u4ED6\u8BB0\u5F55/\uFF09\u4E0D\u8BFB\u3002").addText((t) => t.setPlaceholder("\u65E5\u8BB0").setValue(s.diaryFolder).onChange(async (v) => {
      s.diaryFolder = v.trim() || "\u65E5\u8BB0";
      await save(true);
    }));
    new import_obsidian5.Setting(containerEl).setName("\u9644\u4EF6\u6587\u4EF6\u5939").setDesc("\u56FE\u7247\u548C\u5F55\u97F3\u76F4\u63A5\u4FDD\u5B58\u5230\u8FD9\u4E2A\u6587\u4EF6\u5939\uFF08\u4E0D\u5EFA\u5B50\u6587\u4EF6\u5939\uFF09\uFF0C\u6587\u4EF6\u540D\u5E26\u65F6\u95F4\u6233\u3001\u4E0D\u4F1A\u8986\u76D6\u5DF2\u6709\u6587\u4EF6\uFF1B\u6B63\u6587\u91CC\u7528 ![[...]] \u5D4C\u5165\u3002").addText((t) => t.setPlaceholder("\u9644\u4EF6").setValue(s.attachmentFolder).onChange(async (v) => {
      s.attachmentFolder = v.trim() || "\u9644\u4EF6";
      await save();
    }));
    new import_obsidian5.Setting(containerEl).setName("\u4E00\u5929\u4ECE\u51E0\u70B9\u5F00\u59CB").setDesc("\u8FD9\u4E2A\u949F\u70B9\u4E4B\u524D\u5199\u7684\uFF0C\u8BB0\u5230\u524D\u4E00\u5929\uFF08\u9ED8\u8BA4\u51CC\u6668 4 \u70B9\uFF09\u3002").addDropdown((d) => {
      for (let h = 0; h <= 6; h++) d.addOption(String(h), `${h}:00`);
      d.setValue(String(s.dayStartHour)).onChange(async (v) => {
        s.dayStartHour = +v;
        await save(true);
      });
    });
    new import_obsidian5.Setting(containerEl).setName("\u6253\u5F00\u5E93\u65F6\u81EA\u52A8\u663E\u793A\u65E5\u8BB0\u6D41").setDesc("\u7535\u8111\u548C\u624B\u673A\u90FD\u751F\u6548\u3002").addToggle((t) => t.setValue(s.autoOpen).onChange(async (v) => {
      s.autoOpen = v;
      await save();
    }));
    new import_obsidian5.Setting(containerEl).setName("\u6700\u65B0\u7684\u5728\u4E0A\u9762").setDesc("\u5173\u6389\u5219\u6309\u65F6\u95F4\u4ECE\u65E9\u5230\u665A\u6392\u5217\u3002").addToggle((t) => t.setValue(s.newestFirst).onChange(async (v) => {
      s.newestFirst = v;
      await save();
      this.plugin.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((l) => l.view.renderAll?.());
    }));
    new import_obsidian5.Setting(containerEl).setName("\u65B0\u5EFA\u6587\u4EF6\u7684 source").setDesc("\u65B0\u5EFA\u5F53\u5929\u6587\u4EF6\u65F6 frontmatter \u91CC source \u7684\u503C\uFF08\u9ED8\u8BA4 memos\uFF0C\u4E0E\u73B0\u6709\u65E5\u8BB0\u4E00\u81F4\uFF09\u3002").addText((t) => t.setValue(s.sourceValue).onChange(async (v) => {
      s.sourceValue = v.trim() || "memos";
      await save();
    }));
    containerEl.createEl("h3", { text: "\u672C\u5730\u79BB\u7EBF\u8BED\u97F3\u8F6C\u6587\u5B57\uFF08TinyASR\uFF09" });
    new import_obsidian5.Setting(containerEl).setName("\u8BC6\u522B\u8BED\u8A00").setDesc("\u5B8C\u5168\u5728\u672C\u673A\u79BB\u7EBF\u8FD0\u884C\uFF0C\u53EA\u8F93\u51FA\u6587\u5B57\uFF0C\u4E0D\u4FDD\u5B58\u5F55\u97F3\u6587\u4EF6\u3002").addDropdown((d) => {
      for (const [key, label] of TINYASR_LANGUAGES) d.addOption(key, label);
      d.setValue(s.asrLanguage || "zh").onChange(async (v) => {
        s.asrLanguage = v === "zh-Hant" ? "zh-Hant" : "zh";
        await save();
      });
    });
    const asrHost = containerEl.createDiv({ cls: "ds-asr-setting-host" });
    const renderAsrSetting = () => {
      asrHost.empty();
      const asr = this.plugin.asr;
      const st = asr?.state || { status: "not_downloaded", totalBytes: 0, wasmName: "", progress: 0, stage: "", error: "", loaded: false };
      let desc = "\u5C1A\u672A\u4E0B\u8F7D\uFF08\u7EA6 40 MB\uFF0C\u4EC5\u5B58\u672C\u673A IndexedDB \u7F13\u5B58\uFF0C\u4E0D\u5199\u5165\u7B14\u8BB0\u5E93\u4E5F\u4E0D\u89E6\u53D1\u540C\u6B65\uFF09\u3002";
      if (st.status === "checking") desc = "\u6B63\u5728\u68C0\u67E5\u672C\u5730\u6A21\u578B\u7F13\u5B58\u2026";
      else if (st.status === "downloading") desc = `${st.stage || "\u6B63\u5728\u4E0B\u8F7D\u2026"} (${Math.round((st.progress || 0) * 100)}%)`;
      else if (st.status === "ready") desc = `\u5DF2\u5C31\u7EEA \xB7 \u7EA6 ${formatBytesMB(st.totalBytes)}\uFF08${st.wasmName || "tinyasr.wasm"}${st.loaded ? "\uFF0C\u5F15\u64CE\u5DF2\u52A0\u8F7D" : ""}\uFF09\u3002`;
      else if (st.status === "error") desc = `\u4E0B\u8F7D\u5931\u8D25\uFF1A${st.error || "\u672A\u77E5\u9519\u8BEF"}`;
      const row = new import_obsidian5.Setting(asrHost).setName("\u79BB\u7EBF\u8BED\u97F3\u6A21\u578B").setDesc(desc);
      if (st.status === "downloading") {
        row.addButton((b) => b.setButtonText("\u53D6\u6D88\u4E0B\u8F7D").onClick(() => asr?.cancelDownload()));
      } else if (st.status === "ready") {
        if (st.loaded) {
          row.addButton((b) => b.setButtonText("\u91CA\u653E\u5185\u5B58").onClick(() => {
            asr?.unloadEngine();
            new import_obsidian5.Notice("\u5DF2\u91CA\u653E\u79BB\u7EBF\u8BED\u97F3\u5F15\u64CE\u5185\u5B58");
          }));
        }
        row.addButton((b) => b.setButtonText("\u5220\u9664\u672C\u5730\u7F13\u5B58").setWarning().onClick(async () => {
          await asr?.deleteModels();
          new import_obsidian5.Notice("\u5DF2\u5220\u9664\u79BB\u7EBF\u8BED\u97F3\u6A21\u578B\u7F13\u5B58");
        }));
      } else {
        row.addButton((b) => b.setButtonText("\u4E0B\u8F7D\u6A21\u578B\uFF08\u7EA6 40 MB\uFF09").setCta().onClick(() => {
          void asr?.downloadModels();
        }));
      }
    };
    renderAsrSetting();
    if (this.plugin.asr) {
      this.asrUnsub = this.plugin.asr.subscribe(() => renderAsrSetting());
      void this.plugin.asr.refreshState();
    }
    containerEl.createEl("h3", { text: "\u5730\u70B9\u4E0E\u5929\u6C14" });
    new import_obsidian5.Setting(containerEl).setName("\u65B0\u5199\u65E5\u8BB0\u65F6\u81EA\u52A8\u83B7\u53D6\u5929\u6C14").setDesc("\u5F00\u542F\u540E\u4F1A\u5C06\u5B9A\u4F4D\u7CBE\u5EA6\u622A\u65AD\u5230\u7EA6 1 \u516C\u91CC\u67E5\u8BE2\u57CE\u5E02\u4E0E\u5929\u6C14\uFF0C\u65E5\u8BB0\u91CC\u53EA\u4FDD\u5B58\u6587\u5B57\u4E0D\u5B58\u5750\u6807\u3002\u8865\u8BB0\u4E0D\u4F1A\u81EA\u52A8\u5E26\u5165\u5F53\u5929\u5929\u6C14\u3002").addToggle((t) => t.setValue(!!s.weatherAutoFetch).onChange(async (v) => {
      s.weatherAutoFetch = v;
      await save();
    }));
    new import_obsidian5.Setting(containerEl).setName("\u5730\u70B9\u663E\u793A\u7C92\u5EA6").setDesc("\u81EA\u52A8\u5B9A\u4F4D\u6216\u641C\u7D22\u5730\u70B9\u65F6\u4F18\u5148\u4FDD\u7559\u7684\u5730\u540D\u5C42\u7EA7\u3002").addDropdown((d) => {
      for (const [key, label] of WEATHER_LOCATION_MODES) d.addOption(key, label);
      d.setValue(s.weatherLocationMode || "city").onChange(async (v) => {
        s.weatherLocationMode = normalizeLocationMode(v);
        await save();
      });
    });
    containerEl.createEl("h3", { text: "Gemini AI \u4E0E\u8BED\u4E49\u5411\u91CF\u68C0\u7D22" });
    new import_obsidian5.Setting(containerEl).setName("Gemini API Key").setDesc("\u7528\u4E8E\u8BED\u4E49\u5411\u91CF\u7D22\u5F15\uFF08gemini-embedding-001\uFF09\u3001\u6709\u636E\u53EF\u67E5\u95EE\u7B54\u4E0E AI \u56DE\u987E\uFF1B\u4E0D\u586B\u65F6\u96F6\u5916\u53D1\u3002").addText((t) => {
      t.inputEl.type = "password";
      t.setPlaceholder("AIza...").setValue(s.geminiApiKey || "").onChange(async (v) => {
        s.geminiApiKey = v.trim();
        await save();
      });
    });
    new import_obsidian5.Setting(containerEl).setName("API \u5730\u5740\uFF08\u53EF\u9009\u4E2D\u8F6C\uFF09").setDesc("\u9ED8\u8BA4\u5B98\u65B9 https://generativelanguage.googleapis.com\uFF0C\u5982\u4F7F\u7528\u81EA\u5EFA\u53CD\u4EE3\u53EF\u5728\u6B64\u66FF\u6362\u3002").addText((t) => t.setPlaceholder("https://generativelanguage.googleapis.com").setValue(s.geminiBaseUrl || "https://generativelanguage.googleapis.com").onChange(async (v) => {
      s.geminiBaseUrl = v.trim() || "https://generativelanguage.googleapis.com";
      await save();
    }));
    new import_obsidian5.Setting(containerEl).setName("\u65E5\u8BB0\u63D0\u95EE\u6A21\u578B").setDesc("\u9ED8\u8BA4 gemini-3.5-flash-lite\uFF08\u54CD\u5E94\u5FEB\u3001\u8D39\u7528\u6781\u4F4E\uFF09\u3002").addDropdown((d) => {
      for (const [key, label] of AI_MODELS) d.addOption(key, label);
      d.setValue(s.qaModel || "gemini-3.5-flash-lite").onChange(async (v) => {
        s.qaModel = v;
        await save();
      });
    });
    new import_obsidian5.Setting(containerEl).setName("AI \u56DE\u987E\u6A21\u578B").setDesc("\u9ED8\u8BA4\u4F4E\u5E7B\u89C9 gemini-4-hydrogen\uFF0C\u6309\u9700\u624B\u52A8\u89E6\u53D1\u5468/\u6708/\u8DE8\u671F\u56DE\u987E\u3002").addDropdown((d) => {
      for (const [key, label] of AI_MODELS) d.addOption(key, label);
      d.setValue(s.reviewModel || "gemini-4-hydrogen").onChange(async (v) => {
        s.reviewModel = v;
        await save();
      });
    });
    new import_obsidian5.Setting(containerEl).setName("\u65B0\u5199\u65E5\u8BB0\u81EA\u52A8\u589E\u91CF\u5EFA\u7D22\u5F15").setDesc("\u9ED8\u8BA4\u5173\u95ED\uFF1B\u5F00\u542F\u540E\u4EC5\u5BF9\u65B0\u5199\u4E14\u672A\u6392\u9664 AI \u7684\u65E5\u8BB0\u81EA\u52A8\u751F\u6210\u672C\u5730\u5411\u91CF\uFF0C\u4E0D\u4F1A\u9759\u9ED8\u626B\u63CF\u5386\u53F2\u65E5\u8BB0\u3002").addToggle((t) => t.setValue(!!s.autoEmbedNewEntries).onChange(async (v) => {
      s.autoEmbedNewEntries = v;
      await save();
    }));
    const aiHost = containerEl.createDiv({ cls: "ds-ai-setting-host" });
    const renderAiSetting = () => {
      aiHost.empty();
      const ai = this.plugin.ai;
      const secs = this.plugin.store?.list?.().flatMap((d) => d.sections) || [];
      const st = ai ? ai.statsFor(secs, this.plugin.data.aiExcluded || {}) : { eligible: 0, indexed: 0, pending: 0, excluded: 0, indexing: false, progress: { done: 0, total: 0 } };
      const desc = st.indexing
        ? `\u6B63\u5728\u5EFA\u7ACB\u672C\u5730\u5411\u91CF\u7D22\u5F15 (${st.progress.done}/${st.progress.total})\u2026`
        : `\u5DF2\u7D22\u5F15 ${st.indexed} / ${st.eligible} \u7BC7\uFF08\u5F85\u8865\u9F50 ${st.pending} \u7BC7\uFF0C\u5DF2\u6392\u9664 AI ${st.excluded} \u7BC7\uFF09\u3002\u5411\u91CF\u4EC5\u5B58\u672C\u673A IndexedDB\u3002`;
      const row = new import_obsidian5.Setting(aiHost).setName("\u672C\u5730\u5411\u91CF\u7D22\u5F15").setDesc(desc);
      if (st.indexing) {
        row.addButton((b) => b.setButtonText("\u53D6\u6D88").onClick(() => ai?.cancelIndexing()));
      } else {
        row.addButton((b) => b.setButtonText("\u5EFA\u7ACB / \u8865\u9F50\u7D22\u5F15").setCta().onClick(() => {
          void ai?.syncVectors(secs, this.plugin.data.aiExcluded || {}, { apiKey: s.geminiApiKey, baseUrl: s.geminiBaseUrl }).then((r) => {
            if (r) new import_obsidian5.Notice(`\u5411\u91CF\u7D22\u5F15\u5B8C\u6210\uFF08\u65B0\u589E ${r.indexedNow} \u7BC7\uFF09`);
          }).catch((err) => new import_obsidian5.Notice(`\u7D22\u5F15\u5931\u8D25\uFF1A${err?.message || err}`));
        }));
        if (st.indexed > 0) {
          row.addButton((b) => b.setButtonText("\u6E05\u7A7A\u7D22\u5F15").setWarning().onClick(async () => {
            await ai?.clearVectors();
            new import_obsidian5.Notice("\u5DF2\u6E05\u7A7A\u672C\u5730\u5411\u91CF\u7D22\u5F15");
          }));
        }
      }
    };
    renderAiSetting();
    if (this.plugin.ai) {
      this.aiUnsub = this.plugin.ai.subscribe(() => renderAiSetting());
      void this.plugin.ai.ensureCache().then(() => renderAiSetting());
    }
    containerEl.createEl("h3", { text: "\u6700\u8FD1\u5220\u9664" });
    const list = this.plugin.data.recentDeletes;
    if (!list.length) containerEl.createEl("p", { text: "\u6CA1\u6709\u5220\u9664\u8BB0\u5F55\u3002", cls: "setting-item-description" });
    list.forEach((r, i) => {
      const when = new Date(r.at);
      const desc = `${r.path} \xB7 ${when.toLocaleString()}`;
      new import_obsidian5.Setting(containerEl).setName(r.header.replace(/^##\s+/, "")).setDesc(desc).addButton((b) => b.setButtonText("\u590D\u5236").onClick(async () => {
        await navigator.clipboard.writeText(r.removed);
        new import_obsidian5.Notice("\u5DF2\u590D\u5236");
      })).addButton((b) => b.setButtonText("\u6062\u590D\u5230\u539F\u6587\u4EF6\u672B\u5C3E").onClick(async () => {
        await this.plugin.store.restore(r.path, r.removed);
        list.splice(i, 1);
        await this.plugin.saveAll();
        new import_obsidian5.Notice("\u5DF2\u6062\u590D");
        this.display();
      })).addExtraButton((b) => b.setIcon("x").setTooltip("\u4ECE\u5217\u8868\u79FB\u9664").onClick(async () => {
        list.splice(i, 1);
        await this.plugin.saveAll();
        this.display();
      }));
    });
  }
};

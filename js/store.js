// Persistent local state (localStorage). No server required.
const STORAGE_KEY = 'orca_english_final_review_v1';
const VERSION = 1;

function defaults() {
  return {
    version: VERSION,
    examDate: '',
    wp: {},            // "unit1:1" -> { last, correct, wrong }
    cloze: {},         // unit1 -> { attempts, best, lastScore, solved: { "1": true } }
    readingRead: {},   // "unit1:3" -> true
    transA: {},        // "unit1:3" -> { grade, draft }
    transB: {},        // unit1 -> { grade, draft }
    writing: {},       // "w1" -> text
    listening: {},     // setId -> { best, done }
    readingPractice: {}, // setId -> { best, done }
    wrongBook: {},     // key -> { key, type, unitId, label, detail, route, ts }
    settings: { showZh: true },
  };
}

function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

function mergeDefaults(saved) {
  const base = defaults();
  if (!saved || typeof saved !== 'object') return base;
  const merged = { ...base, ...saved };
  merged.settings = { ...base.settings, ...(saved.settings || {}) };
  for (const k of ['wp', 'cloze', 'readingRead', 'transA', 'transB', 'writing', 'listening', 'readingPractice', 'wrongBook']) {
    merged[k] = (saved[k] && typeof saved[k] === 'object') ? saved[k] : {};
  }
  merged.version = VERSION;
  return merged;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults();
    return mergeDefaults(JSON.parse(raw));
  } catch (err) {
    console.warn('[store] failed to load, using defaults', err);
    return defaults();
  }
}

let state = load();

export function getState() { return state; }

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[store] failed to save', err);
  }
}

export function update(fn) {
  fn(state);
  save();
}

export function resetState() {
  state = defaults();
  save();
}

export function exportState() {
  return JSON.stringify(state, null, 2);
}

export function importState(text) {
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: '文件内容不是有效的备份数据' };
    }
    state = mergeDefaults(parsed);
    save();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: '无法解析 JSON 文件' };
  }
}

export function setExamDate(dateStr) {
  state.examDate = dateStr || '';
  save();
}

function setWrong(key, item) {
  if (item) state.wrongBook[key] = { key, ts: Date.now(), ...item };
  else delete state.wrongBook[key];
}

/* ---------- Words & phrases ---------- */
export function recordWp(unitId, q, selected, correct) {
  const id = `${unitId}:${q.n}`;
  const prev = state.wp[id] || { correct: 0, wrong: 0, last: '' };
  state.wp[id] = {
    last: correct ? 'correct' : 'wrong',
    correct: prev.correct + (correct ? 1 : 0),
    wrong: prev.wrong + (correct ? 0 : 1),
  };
  const key = `wp:${id}`;
  if (correct) {
    setWrong(key, null);
  } else {
    const ans = q.options?.length
      ? `${q.answer}. ${q.answerText}`
      : q.answerText;
    setWrong(key, {
      type: 'vocab',
      unitId,
      label: `Unit ${unitId.replace('unit', '')} · 词汇第 ${q.n} 题`,
      detail: `你的答案：${selected || '（未选）'} ｜ 正确答案：${ans}`,
      route: `#/practice/vocab?u=${unitId}&focus=${q.n}`,
    });
  }
  save();
}

/* ---------- Banked cloze ---------- */
export function recordCloze(unitId, results) {
  const prev = state.cloze[unitId] || { attempts: 0, best: 0, lastScore: 0, solved: {} };
  const solved = { ...(prev.solved || {}) };
  let score = 0;
  for (const r of results) {
    const key = `cloze:${unitId}:${r.n}`;
    if (r.correct) {
      score += 1;
      solved[r.n] = true;
      setWrong(key, null);
    } else {
      setWrong(key, {
        type: 'cloze',
        unitId,
        label: `Unit ${unitId.replace('unit', '')} · 选词填空第 ${r.n} 空`,
        detail: `你填：${r.chosen || '（空）'} ｜ 正确答案：${r.letter}. ${r.answer}`,
        route: `#/practice/cloze?u=${unitId}`,
      });
    }
  }
  state.cloze[unitId] = {
    attempts: (prev.attempts || 0) + 1,
    best: Math.max(prev.best || 0, score),
    lastScore: score,
    solved,
  };
  save();
  return score;
}

export function resetClozeAttempt(unitId) {
  // clears nothing permanent; only used for local UI reset
}

/* ---------- Reading ---------- */
export function setReadingRead(unitId, n, read) {
  const key = `${unitId}:${n}`;
  if (read) state.readingRead[key] = true;
  else delete state.readingRead[key];
  save();
}

/* ---------- Translation ---------- */
export function setTransA(unitId, n, patch) {
  const id = `${unitId}:${n}`;
  const prev = state.transA[id] || { grade: '', draft: '' };
  state.transA[id] = { ...prev, ...patch };
  const key = `trans-a:${id}`;
  if (!state.transA[id].grade || state.transA[id].grade === 'known') setWrong(key, null);
  else {
    setWrong(key, {
      type: 'trans-a', unitId,
      label: `Unit ${unitId.replace('unit', '')} · 英译中第 ${n} 段`,
      detail: `自评：${state.transA[id].grade === 'unknown' ? '不会' : '模糊'}`,
      route: `#/translation?tab=a&u=${unitId}&n=${n}`,
    });
  }
  save();
}

export function setTransB(unitId, patch) {
  const prev = state.transB[unitId] || { grade: '', draft: '' };
  state.transB[unitId] = { ...prev, ...patch };
  const key = `trans-b:${unitId}`;
  if (!state.transB[unitId].grade || state.transB[unitId].grade === 'known') setWrong(key, null);
  else {
    setWrong(key, {
      type: 'trans-b', unitId,
      label: `Unit ${unitId.replace('unit', '')} · 中译英`,
      detail: `自评：${state.transB[unitId].grade === 'unknown' ? '不会' : '模糊'}`,
      route: `#/translation?tab=b&u=${unitId}`,
    });
  }
  save();
}

/* ---------- Writing ---------- */
export function setWriting(themeId, text) {
  state.writing[themeId] = text;
  save();
}

/* ---------- Listening / Reading practice (when data exists) ---------- */
export function setListeningResult(setId, score, total) {
  state.listening[setId] = { score, total, last: new Date().toISOString() };
  save();
}

export function setReadingResult(setId, score, total) {
  state.readingPractice[setId] = { score, total, last: new Date().toISOString() };
  save();
}

/* ---------- Wrong book ---------- */
export function removeWrong(key) {
  setWrong(key, null);
  save();
}

export function clearWrongBook() {
  state.wrongBook = {};
  save();
}

/* ---------- Aggregate stats ---------- */
export function computeStats(course) {
  const units = course.units || [];
  const unitIds = units.map((u) => u.id);

  let wpTotal = 0, wpDone = 0;
  let clozeTotal = 0, clozeDone = 0;
  for (const u of units) {
    const qs = u.wordsAndPhrases?.questions || [];
    wpTotal += qs.length;
    wpDone += qs.filter((q) => state.wp[`${u.id}:${q.n}`]?.last === 'correct').length;
    const blanks = u.bankedCloze?.blanks || [];
    clozeTotal += blanks.length;
    const solved = state.cloze[u.id]?.solved || {};
    clozeDone += blanks.filter((b) => solved[b.n]).length;
  }

  let readTotal = 0, readDone = 0;
  let taTotal = 0, taKnown = 0, taGraded = 0;
  for (const u of units) {
    const ps = u.reading?.paragraphs || [];
    readTotal += ps.length;
    readDone += ps.filter((p) => state.readingRead[`${u.id}:${p.n}`]).length;
    taTotal += ps.length;
    for (const p of ps) {
      const g = state.transA[`${u.id}:${p.n}`]?.grade;
      if (g === 'known') taKnown += 1;
      if (g) taGraded += 1;
    }
  }

  const tbTotal = units.length;
  const tbKnown = unitIds.filter((id) => state.transB[id]?.grade === 'known').length;

  const themes = course.writing?.themes || [];
  const wTotal = themes.length;
  const wDone = themes.filter((t) => ((state.writing[t.id] || '').match(/[A-Za-z][A-Za-z'-]*/g) || []).length >= 60).length;

  const overallDone = wpDone + clozeDone + readDone + taKnown + tbKnown + wDone;
  const overallTotal = wpTotal + clozeTotal + readTotal + taTotal + tbTotal + wTotal;

  return {
    wp: { done: wpDone, total: wpTotal },
    cloze: { done: clozeDone, total: clozeTotal },
    reading: { done: readDone, total: readTotal },
    transA: { done: taKnown, graded: taGraded, total: taTotal },
    transB: { done: tbKnown, total: tbTotal },
    writing: { done: wDone, total: wTotal },
    overall: { done: overallDone, total: overallTotal, pct: overallTotal ? Math.round(overallDone / overallTotal * 100) : 0 },
    wrongCount: Object.keys(state.wrongBook).length,
  };
}

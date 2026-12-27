import { icon, esc, practiceTabs, toast } from '../ui.js';
import { getState, setListeningResult } from '../store.js';

const MEDIA_CACHE = 'orca-media-v2';

function norm(s) {
  return String(s ?? '').trim().toLowerCase().replace(/[-–—]/g, ' ').replace(/[.,!?;:'"()]/g, '').replace(/\s+/g, ' ').trim();
}

function parseOptions(q) {
  return (q.options || []).map((o, i) => {
    if (typeof o === 'string') {
      const m = o.match(/^([A-F])[\.、\)]\s*(.*)$/);
      return m ? { label: m[1], text: m[2] } : { label: 'ABCDEF'[i] || String(i + 1), text: o };
    }
    return { label: o.label || 'ABCDEF'[i], text: o.text || '' };
  });
}

function checkQuestion(q, value) {
  const type = q.type || 'choice';
  if (type === 'fill') {
    const blanks = (q.prompt || '').split(/_{2,}/).length - 1 || 1;
    const raw = q.answers ?? q.answer ?? [];
    const vals = Array.isArray(value) ? value : [value];
    let perBlank;
    if (!Array.isArray(raw)) perBlank = [[raw]];
    else if (raw.some((x) => Array.isArray(x))) perBlank = raw;
    else perBlank = raw.map((x) => [x]);
    for (let i = 0; i < blanks; i++) {
      const alts = (perBlank[i] ?? perBlank[0] ?? []).map(norm);
      if (!alts.includes(norm(vals[i] || ''))) return false;
    }
    return true;
  }
  if (type === 'multi') {
    const chosen = Array.isArray(value) ? [...value].sort() : [];
    const ans = Array.isArray(q.answer) ? [...q.answer].sort() : [];
    return chosen.length === ans.length && chosen.every((v, i) => v === ans[i]);
  }
  // choice
  const opts = parseOptions(q);
  const chosen = opts.find((o) => o.label === value);
  if (!chosen) return false;
  const ans = String(q.answer ?? '').trim();
  if (ans.toUpperCase() === chosen.label.toUpperCase()) return true;
  return norm(chosen.text) === norm(ans.replace(/^[A-F][\.、\)]\s*/, ''));
}

function correctTextFor(q) {
  const type = q.type || 'choice';
  if (type === 'fill') {
    const raw = q.answers ?? q.answer ?? [];
    const perBlank = Array.isArray(raw) ? raw : [raw];
    return perBlank.map((a) => Array.isArray(a) ? a.join(' / ') : a).join('　｜　');
  }
  const opts = parseOptions(q);
  if (type === 'multi') {
    const labels = Array.isArray(q.answer) ? q.answer : [q.answer];
    return labels.map((l) => {
      const o = opts.find((x) => x.label === l);
      return o ? `${o.label}. ${o.text}` : l;
    }).join('；');
  }
  const ans = String(q.answer ?? '');
  const o = opts.find((x) => x.label === ans) || opts.find((x) => norm(x.text) === norm(ans.replace(/^[A-F][\.、\)]\s*/, '')));
  return o ? `${o.label}. ${o.text}` : ans;
}

function setScore(set) {
  const st = getState().listening?.[set.id];
  return st ? { score: st.score, total: st.total } : null;
}

function headingOf(set) {
  return set.heading || (set.title || '').split(' · ').slice(1).join(' · ') || '';
}

/* ---------------- offline media cache ---------------- */
function fullUrl(url) {
  try { return new URL(url, location.href).href; } catch (_) { return url; }
}

async function isCached(url) {
  if (!('caches' in window)) return false;
  try { return !!(await caches.match(fullUrl(url))); } catch (_) { return false; }
}

async function cacheOne(url) {
  const key = fullUrl(url);
  const cache = await caches.open(MEDIA_CACHE);
  if (await cache.match(key)) return true;
  const res = await fetch(key);
  if (!res || !res.ok) throw new Error(`HTTP ${res ? res.status : 'error'}`);
  await cache.put(key, res);
  return true;
}

function totalMediaSize(sets) {
  // Shows a rough hint; actual size is listed in README (~88MB for all media).
  const urls = [...new Set(sets.map((s) => s.media).filter(Boolean))];
  return urls.length;
}

/* ---------------- pending (no data) ---------------- */
function renderPending(root) {
  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Part I · Listening · 20 分</div>
        <h1 class="page-title">听力</h1>
        <div class="subtitle">《新一代大学英语（发展篇）视听说教程1》Unit 1–4</div>
      </div>
    </div>
    ${practiceTabs('listening')}
    <div class="card empty">
      <div class="big-icon">${icon('headphones')}</div>
      <div class="section-title">听力素材还没导入</div>
      <p class="small" style="max-width:340px;line-height:1.7">把 Unit 1–4 的音频、题目和答案发我后，这里会自动出现音频播放和练习。</p>
    </div>
  `;
}

/* ---------------- list ---------------- */
function renderList(root, ctx, data, sets) {
  const state = getState();
  const filterUnit = ctx.query.u ? Number(ctx.query.u) : null;
  const filterKind = ctx.query.kind === 'audio' || ctx.query.kind === 'video' ? ctx.query.kind : '';
  const units = [...new Set(sets.map((s) => s.unit))].sort((a, b) => a - b);

  const mediaUrls = [...new Set(sets.map((s) => s.media).filter(Boolean))];
  const gradedSets = sets.filter((s) => !s.ungraded);

  const shown = sets.filter((s) => {
    if (filterUnit && s.unit !== filterUnit) return false;
    if (filterKind === 'audio' && s.mediaType !== 'audio') return false;
    if (filterKind === 'video' && s.mediaType !== 'video') return false;
    return true;
  });

  const qs = (kind) => {
    const p = new URLSearchParams();
    if (filterUnit) p.set('u', filterUnit);
    if (kind) p.set('kind', kind);
    const s = p.toString();
    return '#/practice/listening' + (s ? '?' + s : '');
  };

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Part I · Listening · 20 分</div>
        <h1 class="page-title">听力</h1>
        <div class="subtitle">视听说 Unit 1–4 · ${gradedSets.length} 组练习 + ${sets.length - gradedSets.length} 组视频自测</div>
      </div>
    </div>
    ${practiceTabs('listening')}
    <div class="chips">
      <a class="chip ${!filterUnit ? 'active' : ''}" href="${qs(filterKind)}">全部单元</a>
      ${units.map((u) => `<a class="chip ${filterUnit === u ? 'active' : ''}" href="#/practice/listening?u=${u}${filterKind ? '&kind=' + filterKind : ''}">Unit ${u}</a>`).join('')}
    </div>
    <div class="chips">
      <a class="chip ${!filterKind ? 'active' : ''}" href="${qs('')}">全部</a>
      <a class="chip ${filterKind === 'audio' ? 'active' : ''}" href="${qs('audio')}">听力题 · 有答案</a>
      <a class="chip ${filterKind === 'video' ? 'active' : ''}" href="${qs('video')}">视频 · 自测</a>
    </div>

    <section class="card soft" data-cache-card>
      <div class="row between" style="align-items:flex-start;gap:10px">
        <div class="grow">
          <div class="list-title">离线缓存</div>
          <div class="list-sub" data-cache-status>正在检查本机缓存…</div>
        </div>
        <button type="button" class="btn small primary" data-action="cache-all">全部缓存</button>
      </div>
      <div class="progress" style="margin-top:10px"><i data-cache-bar style="width:0%"></i></div>
      <div class="small muted" style="margin-top:8px">全部音频 + 视频约 88 MB。建议在 Wi-Fi 下点一次“全部缓存”，之后断网也能听、能看。</div>
    </section>

    <div class="stack" data-listen-list>
      ${shown.map((s) => {
        const heading = headingOf(s);
        const qn = (s.questions || []).length;
        const sc = setScore(s);
        const meta = s.ungraded ? '原题 · 无标准答案' : qn ? `${qn} 题` : `简答题 · ${(s.notes || []).length} 题对照答案`;
        return `
          <a class="card" href="#/practice/listening?set=${encodeURIComponent(s.id)}" style="text-decoration:none">
            <div class="row between" style="align-items:flex-start">
              <div class="grow">
                <div class="eyebrow">Unit ${esc(s.unit)} · ${esc(heading)}</div>
                <div class="list-title" style="margin-top:3px">${esc(s.lesson || s.title || s.id)}</div>
                <div class="list-sub">${esc(meta)}${s.mediaType === 'video' ? ' · 视频' : ' · 音频'}</div>
              </div>
              <div class="row" style="gap:6px">
                ${s.ungraded ? '<span class="badge plain">自测</span>' : sc ? `<span class="badge ok">${sc.score}/${sc.total}</span>` : '<span class="badge plain">未做</span>'}
                <span class="arrow">${icon('chevronRight')}</span>
              </div>
            </div>
          </a>`;
      }).join('')}
      ${shown.length ? '' : '<div class="card empty"><p class="small">这个筛选下没有内容</p></div>'}
    </div>
  `;

  const cacheCard = root.querySelector('[data-cache-card]');
  const statusEl = cacheCard.querySelector('[data-cache-status]');
  const barEl = cacheCard.querySelector('[data-cache-bar]');
  const cacheBtn = cacheCard.querySelector('[data-action="cache-all"]');
  let caching = false;

  async function refreshCache() {
    if (!('caches' in window)) { statusEl.textContent = '当前浏览器不支持离线缓存'; return; }
    const flags = await Promise.all(mediaUrls.map((u) => isCached(u)));
    const done = flags.filter(Boolean).length;
    const total = mediaUrls.length;
    if (!cacheCard.isConnected) return;
    statusEl.textContent = done === total ? `已缓存 ${done}/${total} 个媒体 · 离线可用` : `已缓存 ${done}/${total} 个媒体`;
    barEl.style.width = `${total ? Math.round(done / total * 100) : 0}%`;
    barEl.parentElement.classList.toggle('ok', done === total);
    cacheBtn.textContent = done === total ? '已全部缓存' : `全部缓存`;
  }
  refreshCache();

  cacheBtn.addEventListener('click', async () => {
    if (caching) return;
    if (!('caches' in window)) { toast('当前浏览器不支持离线缓存'); return; }
    caching = true;
    cacheBtn.disabled = true;
    let done = 0, failed = 0;
    for (const url of mediaUrls) {
      try { await cacheOne(url); done += 1; } catch (err) { failed += 1; }
      if (cacheCard.isConnected) {
        statusEl.textContent = `缓存中 ${done + failed}/${mediaUrls.length}…`;
        const flags = await Promise.all(mediaUrls.map((u) => isCached(u)));
        const c = flags.filter(Boolean).length;
        barEl.style.width = `${Math.round(c / mediaUrls.length * 100)}%`;
      }
    }
    caching = false;
    if (cacheBtn.isConnected) cacheBtn.disabled = false;
    await refreshCache();
    if (failed) toast(`有 ${failed} 个媒体缓存失败，请联网后点“全部缓存”重试`);
    else toast('全部媒体已缓存，可离线播放');
  });
}

/* ---------------- detail ---------------- */
function renderDetail(root, ctx, data, sets, active) {
  const questions = active.questions || [];
  const isStudy = !!active.ungraded;
  const isQA = !isStudy && questions.length === 0;
  const url = active.media || active.audio || '';
  const mediaType = active.mediaType || (/\.mp4(\?|$)/i.test(url) ? 'video' : 'audio');
  const heading = headingOf(active);
  const notes = active.notes || [];
  const transcript = active.transcript || '';
  const words = active.words || [];
  const names = active.names || [];

  const answers = {}; // qid -> value (choice: label, multi: [labels], fill: [strings])
  let submitted = false;
  let result = null;

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="row wrap" style="gap:8px">
          <a class="btn small ghost" href="#/practice/listening?u=${active.unit}">← 返回</a>
          <span class="eyebrow">Unit ${esc(active.unit)} · ${esc(heading)}</span>
        </div>
        <h1 class="page-title">${esc(active.lesson || active.title || active.id)}</h1>
        <div class="subtitle">${isStudy ? '视频自测 · 平台未公布标准答案' : isQA ? '简答题 · 对照参考答案' : `${questions.length} 题 · 自动判分`}</div>
      </div>
    </div>

    <section class="card">
      ${url ? (mediaType === 'video'
        ? `<video id="media" controls playsinline preload="metadata" src="${esc(url)}" style="width:100%;border-radius:12px;background:#000;display:block"></video>`
        : `<audio id="media" controls preload="metadata" src="${esc(url)}" style="width:100%"></audio>`)
        : '<div class="small muted">该任务没有音频/视频文件</div>'}
      <div class="row wrap between" style="margin-top:10px;gap:8px">
        <div class="row wrap" style="gap:6px">
          <span class="small muted">倍速</span>
          ${[0.8, 1.0, 1.2].map((r) => `<button type="button" class="chip ${r === 1 ? 'active' : ''}" data-rate="${r}" style="min-height:32px;padding:4px 10px">${r.toFixed(1)}×</button>`).join('')}
        </div>
        ${url ? `<button type="button" class="btn small soft" data-action="cache-media">${icon('download')}<span data-cache-label>缓存离线</span></button>` : ''}
      </div>
    </section>

    ${active.direction ? `<section class="card soft"><div class="small muted" style="line-height:1.75" data-lookup>${esc(active.direction)}</div></section>` : ''}

    ${(words.length || names.length) ? `
      <details class="card fold">
        <summary>Words & tips · 词表与专有名词</summary>
        <div style="margin-top:10px;display:flex;flex-direction:column;gap:6px" data-lookup>
          ${words.map((w) => `<div class="kv" style="display:flex;gap:10px"><span class="usage-word" style="flex:none">${esc(w.term)}</span><span class="small muted" style="flex:1">${esc(w.meaning)}</span></div>`).join('')}
          ${names.length ? `<div class="eyebrow" style="margin-top:6px">Proper names</div>${names.map((w) => `<div class="kv" style="display:flex;gap:10px"><span class="usage-word" style="flex:none">${esc(w.term)}</span><span class="small muted" style="flex:1">${esc(w.meaning)}</span></div>`).join('')}` : ''}
        </div>
      </details>` : ''}

    ${isStudy ? `
      <section class="card">
        <div class="section-title" style="margin-bottom:8px"><span>原题 · 自测</span><span class="badge plain">无标准答案</span></div>
        <div class="small muted" style="margin-bottom:10px">${esc(active.note || '平台未公布标准答案，观看视频后自测。')}</div>
        <div style="white-space:pre-wrap;font-size:14.5px;line-height:1.9" data-lookup>${esc(active.rawStudy || '')}</div>
      </section>
    ` : isQA ? `
      <div class="section-title"><span>简答题</span><span class="section-sub">先自己作答，再展开参考答案</span></div>
      <div class="stack">
        ${notes.map((n, i) => `
          <article class="card q-card">
            <div class="q-meta"><span class="small muted">第 ${i + 1} 题</span><span class="badge plain">简答</span></div>
            <div class="q-text" data-lookup>${esc(n.prompt)}</div>
            <details class="fold">
              <summary>查看参考答案</summary>
              <div class="reveal-box" style="margin-top:8px" data-lookup>${esc(n.answer)}</div>
            </details>
          </article>`).join('')}
      </div>
    ` : `
      <div id="listen-stage" class="stack"></div>
      ${notes.length ? `
        <details class="card fold">
          <summary>平台参考答案（开放式题目）</summary>
          <div style="margin-top:10px" class="stack">
            ${notes.map((n) => `<div><div class="field-label" data-lookup>${esc(n.prompt)}</div><div class="reveal-box" data-lookup>${esc(n.answer)}</div></div>`).join('')}
          </div>
        </details>` : ''}
    `}

    ${transcript ? `
      <details class="card fold" ${isQA ? '' : 'hidden'} data-transcript-wrap>
        <summary>查看听力原文</summary>
        <div class="small" style="margin-top:10px;line-height:1.85;white-space:pre-wrap" data-lookup>${esc(transcript)}</div>
      </details>` : ''}
  `;

  // rate buttons
  const media = root.querySelector('#media');
  root.querySelectorAll('[data-rate]').forEach((b) => {
    b.addEventListener('click', () => {
      if (!media) return;
      media.playbackRate = Number(b.dataset.rate);
      root.querySelectorAll('[data-rate]').forEach((x) => x.classList.toggle('active', x === b));
    });
  });

  // cache button
  const cacheBtn = root.querySelector('[data-action="cache-media"]');
  if (cacheBtn && url) {
    const labelEl = cacheBtn.querySelector('[data-cache-label]');
    const setCacheUi = (cached) => {
      labelEl.textContent = cached ? '已缓存 · 离线可播' : '缓存离线';
      cacheBtn.classList.toggle('soft', !cached);
      cacheBtn.classList.toggle('accent', cached);
    };
    isCached(url).then((c) => { if (cacheBtn.isConnected) setCacheUi(c); });
    cacheBtn.addEventListener('click', async () => {
      if (cacheBtn.disabled) return;
      if (await isCached(url)) { setCacheUi(true); return; }
      if (media) media.pause();
      cacheBtn.disabled = true;
      labelEl.textContent = '缓存中…';
      try {
        await cacheOne(url);
        setCacheUi(true);
        toast('已缓存到本机，断网也可播放');
      } catch (err) {
        setCacheUi(false);
        toast('缓存失败，请检查网络后重试');
      }
      if (cacheBtn.isConnected) cacheBtn.disabled = false;
    });
  }

  if (isStudy || isQA) return;

  const stage = root.querySelector('#listen-stage');

  function questionHtml(q, idx) {
    const id = q.id || `q${idx + 1}`;
    const type = q.type || 'choice';
    let body = '';
    if (type === 'fill') {
      const parts = String(q.prompt || '').split(/_{2,}/);
      const blanks = parts.length - 1;
      body = `<div class="q-text" data-lookup>${parts.map((p, i) => {
        const hint = q.answers?.[i];
        const hintText = Array.isArray(hint) ? (Array.isArray(hint[0]) ? hint[0][0] : hint[0]) : (hint || '');
        const w = Math.max(80, Math.min(200, 36 + String(hintText).length * 11));
        return `${esc(p)}${i < parts.length - 1 ? `<input class="input" style="display:inline-block;width:${w}px;min-height:36px;padding:4px 8px;margin:0 4px;font-size:15px" data-fill="${i}" ${submitted ? 'disabled' : ''}>` : ''}`;
      }).join('')}</div>`;
    } else {
      const opts = parseOptions(q);
      body = `<div class="q-text" data-lookup>${esc(q.prompt || q.question || '')}</div>
        <div class="options">
          ${opts.map((o) => `<button type="button" class="option" data-opt="${esc(o.label)}" ${submitted ? 'disabled' : ''}>
            <span class="opt-label">${esc(o.label)}</span><span class="opt-text">${esc(o.text)}</span>
          </button>`).join('')}
        </div>`;
    }
    const tfOpts = type === 'choice' ? parseOptions(q) : [];
    const isTF = type === 'choice' && tfOpts.length === 2 && /^true$/i.test(tfOpts[0].text) && /^false$/i.test(tfOpts[1].text);
    const typeLabel = isTF ? '判断' : ({ choice: '选择', multi: '多选', fill: '填空' }[type] || '选择');
    return `<div class="card q-card" data-qid="${esc(id)}" data-type="${esc(type)}" data-idx="${idx}">
      <div class="q-meta"><span class="small muted">第 ${idx + 1} 题 · ${typeLabel}${type === 'multi' ? '（可多选）' : ''}</span><span class="badge plain" data-q-badge>未做</span></div>
      ${body}
      <div class="answer-slot"></div>
    </div>`;
  }

  function fillValue(card) {
    return [...card.querySelectorAll('[data-fill]')].map((i) => i.value);
  }

  function answeredCount() {
    let n = 0;
    questions.forEach((q, i) => {
      const id = q.id || `q${i + 1}`;
      const v = answers[id];
      const type = q.type || 'choice';
      if (type === 'fill') {
        if (Array.isArray(v) && v.length && v.every((x) => String(x).trim())) n += 1;
      } else if (type === 'multi') {
        if (Array.isArray(v) && v.length) n += 1;
      } else if (v) n += 1;
    });
    return n;
  }

  function paint() {
    let html = '';
    if (submitted && result) {
      const score = Object.values(result).filter(Boolean).length;
      html += `<div class="card" style="background:var(--primary-weak);border-color:transparent;box-shadow:none">
        <div class="row between">
          <div><div class="small muted">本次得分</div><div class="score-hero"><b>${score}</b><span class="muted">/ ${questions.length}</span></div></div>
          <button type="button" class="btn small soft" data-action="retry">再做一次</button>
        </div>
        <div class="small muted" style="margin-top:6px">${score === questions.length ? '全对！' : `答错 ${questions.length - score} 题，可以对照听力原文再听一遍。`}</div>
      </div>`;
    }
    html += questions.map((q, i) => questionHtml(q, i)).join('');
    if (!submitted) {
      html += `<button type="button" class="btn primary block sticky-actions" data-action="submit">交卷（${answeredCount()}/${questions.length} 题已答）</button>`;
    }
    stage.innerHTML = html;

    // restore state
    stage.querySelectorAll('.q-card').forEach((card) => {
      const qid = card.dataset.qid;
      const idx = Number(card.dataset.idx);
      const q = questions[idx];
      const type = card.dataset.type;
      const val = answers[qid];
      if (type === 'fill') {
        const vals = Array.isArray(val) ? val : [];
        vals.forEach((v, i) => {
          const inp = card.querySelector(`[data-fill="${i}"]`);
          if (inp) inp.value = v;
        });
      } else if (type === 'multi') {
        const vals = Array.isArray(val) ? val : [];
        card.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('selected', vals.includes(b.dataset.opt)));
      } else if (val) {
        card.querySelector(`[data-opt="${CSS.escape(val)}"]`)?.classList.add('selected');
      }

      if (submitted && result) {
        const ok = result[qid];
        const badge = card.querySelector('[data-q-badge]');
        badge.className = `badge ${ok ? 'ok' : 'danger'}`;
        badge.textContent = ok ? '正确' : '错误';
        card.querySelectorAll('.option').forEach((b) => {
          const isCorrectOpt = checkQuestion(q, q.type === 'multi' ? [b.dataset.opt] : b.dataset.opt)
            && (q.type === 'multi'
              ? (Array.isArray(q.answer) && q.answer.includes(b.dataset.opt))
              : true);
          if (q.type === 'multi') {
            const ans = Array.isArray(q.answer) ? q.answer : [];
            if (ans.includes(b.dataset.opt)) b.classList.add('correct');
            else if (Array.isArray(val) && val.includes(b.dataset.opt)) b.classList.add('wrong');
          } else {
            if (isCorrectOpt) b.classList.add('correct');
            else if (b.dataset.opt === val && !ok) b.classList.add('wrong');
          }
          b.disabled = true;
        });
        card.querySelectorAll('input').forEach((inp) => { inp.disabled = true; });
        card.querySelector('.answer-slot').innerHTML = ok
          ? `<div class="answer-box ok"><span>✓</span><div>回答正确</div></div>`
          : `<div class="answer-box bad"><span>✗</span><div>正确答案：<strong>${esc(correctTextFor(q))}</strong></div></div>`;
      }
    });

    const tw = root.querySelector('[data-transcript-wrap]');
    if (tw && submitted) tw.hidden = false;
  }

  paint();

  stage.addEventListener('click', (e) => {
    if (submitted) {
      if (e.target.closest('[data-action="retry"]')) {
        submitted = false; result = null;
        Object.keys(answers).forEach((k) => delete answers[k]);
        const tw = root.querySelector('[data-transcript-wrap]');
        if (tw) tw.hidden = true;
        paint();
      }
      return;
    }
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      const card = opt.closest('.q-card');
      const qid = card.dataset.qid;
      const type = card.dataset.type;
      if (type === 'multi') {
        const cur = Array.isArray(answers[qid]) ? [...answers[qid]] : [];
        const label = opt.dataset.opt;
        const i = cur.indexOf(label);
        if (i >= 0) cur.splice(i, 1); else cur.push(label);
        answers[qid] = cur;
        card.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('selected', cur.includes(b.dataset.opt)));
      } else {
        answers[qid] = opt.dataset.opt;
        card.querySelectorAll('[data-opt]').forEach((b) => b.classList.toggle('selected', b === opt));
      }
      const btn = stage.querySelector('[data-action="submit"]');
      if (btn) btn.textContent = `交卷（${answeredCount()}/${questions.length} 题已答）`;
      return;
    }
    if (e.target.closest('[data-action="submit"]')) {
      stage.querySelectorAll('.q-card[data-type="fill"]').forEach((card) => {
        answers[card.dataset.qid] = fillValue(card);
      });
      const missing = questions.length - answeredCount();
      if (missing > 0) { toast(`还有 ${missing} 题未作答`); return; }
      result = {};
      let score = 0;
      questions.forEach((q, i) => {
        const id = q.id || `q${i + 1}`;
        const ok = checkQuestion(q, answers[id]);
        result[id] = ok;
        if (ok) score += 1;
      });
      setListeningResult(active.id, score, questions.length);
      submitted = true;
      paint();
      toast(`得分 ${score}/${questions.length}`);
    }
  });

  stage.addEventListener('input', (e) => {
    if (!e.target.matches('[data-fill]')) return;
    const card = e.target.closest('.q-card');
    answers[card.dataset.qid] = fillValue(card);
    const btn = stage.querySelector('[data-action="submit"]');
    if (btn) btn.textContent = `交卷（${answeredCount()}/${questions.length} 题已答）`;
  });
}

/* ---------------- entry ---------------- */
export function renderListening(root, ctx) {
  const data = window.COURSE_DATA;
  const sets = data.listening?.sets || [];
  if (!sets.length) { renderPending(root); return; }

  const active = ctx.query.set ? sets.find((s) => s.id === ctx.query.set) : null;
  if (active) renderDetail(root, ctx, data, sets, active);
  else renderList(root, ctx, data, sets);
}

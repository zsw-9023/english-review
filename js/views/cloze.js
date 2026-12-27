import { icon, esc, practiceTabs, toast } from '../ui.js';
import { getState, recordCloze } from '../store.js';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function letterOf(bank, word) {
  const i = bank.indexOf(word);
  return i >= 0 ? LETTERS[i] : '';
}

export function renderCloze(root, ctx) {
  const data = window.COURSE_DATA;
  const selected = ctx.query.u && data.units.some((u) => u.id === ctx.query.u) ? ctx.query.u : data.units[0].id;
  const unit = data.units.find((u) => u.id === selected);
  const cloze = unit.bankedCloze;
  const bank = cloze.wordBank;
  const blanks = cloze.blanks;

  // local attempt state (fresh on each visit)
  let answers = {};       // n -> word
  let activeBlank = null; // n
  let activeWord = null;  // word
  let submitted = false;
  let results = null;     // n -> { correct, letter, answer, chosen }

  const st0 = getState();
  const prev = st0.cloze[unit.id] || { attempts: 0, best: 0, solved: {} };

  function unitStats(unitId) {
    const s = getState().cloze[unitId] || { attempts: 0, best: 0, solved: {} };
    const total = data.units.find((u) => u.id === unitId)?.bankedCloze?.blanks?.length || 0;
    return { solved: Object.keys(s.solved || {}).length, best: s.best || 0, attempts: s.attempts || 0, total };
  }

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Part II · Vocabulary</div>
        <h1 class="page-title">选词填空</h1>
        <div class="subtitle">Banked cloze · Unit 1–3 · 考试答题卡须填字母</div>
      </div>
    </div>
    ${practiceTabs('cloze')}
    <div class="chips">
      ${data.units.map((u) => {
        const s = unitStats(u.id);
        return `<a class="chip ${u.id === unit.id ? 'active' : ''}" data-cloze-chip="${u.id}" href="#/practice/cloze?u=${u.id}">Unit ${u.number} · ${s.solved}/${s.total}</a>`;
      }).join('')}
    </div>
    <div class="unit-head" style="padding:0 2px">
      <div class="unit-head-top">
        <div>
          <div class="eyebrow">Unit ${unit.number} · Banked cloze</div>
          <div class="unit-title">${esc(unit.title)}</div>
        </div>
        <span class="badge accent" data-cloze-stat="${unit.id}"></span>
      </div>
    </div>
    <div id="cloze-stage" class="stack"></div>
  `;

  const stage = root.querySelector('#cloze-stage');

  function updateStat() {
    const s = unitStats(unit.id);
    const el = root.querySelector(`[data-cloze-stat="${unit.id}"]`);
    if (el) el.textContent = `已掌握 ${s.solved}/${s.total} · 最佳 ${s.best}/${s.total}`;
    const chip = root.querySelector(`[data-cloze-chip="${unit.id}"]`);
    if (chip) chip.textContent = `Unit ${unit.number} · ${s.solved}/${s.total}`;
  }
  updateStat();

  function bodyHtml() {
    return cloze.body.map((text) => {
      let html = '';
      let last = 0;
      const re = /(\d+)\)\s*_{2,}/g;
      let m;
      while ((m = re.exec(text))) {
        html += esc(text.slice(last, m.index));
        const n = Number(m[1]);
        const chosen = answers[n] || '';
        const res = results?.[n];
        let cls = 'blank';
        if (chosen) cls += ' filled';
        if (activeBlank === n && !submitted) cls += ' active';
        if (submitted && res) cls += res.correct ? ' correct' : ' wrong';
        let inner;
        if (submitted && res) {
          inner = res.correct
            ? `<span class="bl-num">${n})</span>${esc(res.answer)}`
            : `<span class="bl-num">${n})</span><span class="wrong-word">${esc(chosen || '空')}</span> → ${esc(res.answer)}`;
        } else {
          inner = `<span class="bl-num">${n})</span>${chosen ? esc(chosen) : '____'}`;
        }
        html += `<button type="button" class="${cls}" data-blank="${n}" ${submitted ? 'disabled' : ''}>${inner}</button>`;
        last = m.index + m[0].length;
      }
      html += esc(text.slice(last));
      return `<p>${html}</p>`;
    }).join('');
  }

  function bankHtml() {
    const usedWords = new Set(Object.values(answers));
    return bank.map((word, i) => {
      const letter = LETTERS[i];
      let cls = 'bank-word';
      const used = usedWords.has(word);
      if (used) cls += ' used';
      if (!submitted && activeWord === word) cls += ' active';
      if (submitted) {
        const n = Object.keys(answers).find((k) => answers[k] === word);
        if (n && results?.[n]) cls += results[n].correct ? ' correct-pick' : ' wrong-pick';
      }
      return `<button type="button" class="${cls}" data-word="${esc(word)}" ${(submitted || used) ? 'disabled' : ''}>
        <b>${letter}</b><span>${esc(word)}</span>
      </button>`;
    }).join('');
  }

  function answerSheetHtml() {
    return blanks.map((b) => {
      const res = results?.[b.n];
      const cls = res?.correct ? 'ok' : 'bad';
      const chosen = answers[b.n] || '';
      const chosenLetter = letterOf(bank, chosen) || '—';
      return `<span class="sheet-item ${cls}">
        <b>${b.n}</b> ${esc(b.letter)} ${esc(b.answer)}${res?.correct ? '' : `<span class="small">（你：${esc(chosenLetter)} ${esc(chosen || '空')}）</span>`}
      </span>`;
    }).join('');
  }

  function paint() {
    const filledCount = Object.keys(answers).length;
    const total = blanks.length;
    let html = '';

    if (submitted && results) {
      const score = Object.values(results).filter((r) => r.correct).length;
      const s = unitStats(unit.id);
      html += `
        <div class="card" style="background:var(--primary-weak);border-color:transparent;box-shadow:none">
          <div class="row between">
            <div>
              <div class="small muted">本次得分</div>
              <div class="score-hero"><b>${score}</b><span class="muted">/ ${total}</span></div>
            </div>
            <div class="stack" style="align-items:flex-end;gap:6px">
              <span class="badge ok">最佳 ${s.best}/${total}</span>
              <span class="small muted">已掌握 ${s.solved}/${total}</span>
            </div>
          </div>
          <div class="small muted" style="margin-top:8px">${score === total ? '全对！继续保持。' : `答错 ${total - score} 空，已自动收入错题本。`}</div>
        </div>`;
    }

    html += `
      <div class="card">
        <div class="small muted" style="margin-bottom:10px" data-lookup>${esc(cloze.instruction || '选词填空')}</div>
        <div class="cloze-body" data-lookup>${bodyHtml()}</div>
      </div>
      <div class="card">
        <div class="section-title" style="margin-bottom:8px">
          <span>词库</span>
          <span class="section-sub">${submitted ? '已交卷' : `已填 ${filledCount}/${total} · 每个词用一次`}</span>
        </div>
        <div class="bank-grid">${bankHtml()}</div>
        <div class="small muted" style="margin-top:10px">用法：先点文中的空，再点词库里的词；也可以先点词再点空。</div>
      </div>`;

    if (submitted && results) {
      html += `
        <div class="card flat">
          <div class="section-title" style="margin-bottom:10px"><span>答题卡 · 字母 + 单词</span></div>
          <div class="answer-sheet">${answerSheetHtml()}</div>
          <div class="small muted" style="margin-top:10px">考试时答题卡只填字母，务必看清词库里的字母编号。</div>
        </div>
        <details class="card fold">
          <summary>逐空解析 · ${blanks.length} 空</summary>
          <div class="stack" style="margin-top:12px;gap:8px">
            ${blanks.filter((b) => b.explanation).map((b) => `
              <div class="explain-item">
                <div class="explain-title">${b.n}. ${esc(b.answer)}（${esc(b.letter)}）</div>
                <div class="explain-box" data-lookup>${esc(b.explanation)}</div>
              </div>`).join('')}
          </div>
        </details>
        <button type="button" class="btn primary block sticky-actions" data-action="retry">再做一次</button>`;
    } else {
      html += `
        <div class="row" style="gap:10px">
          <button type="button" class="btn primary grow" data-action="submit">交卷（${filledCount}/${total}）</button>
          <button type="button" class="btn ghost" data-action="clear">清空</button>
        </div>`;
    }

    stage.innerHTML = html;
  }

  function assignWord(n, word) {
    answers[n] = word;
    activeWord = null;
    // advance to next empty blank
    const order = blanks.map((b) => b.n);
    const idx = order.indexOf(n);
    let next = order.slice(idx + 1).find((x) => !answers[x]);
    if (next === undefined) next = order.find((x) => !answers[x]);
    activeBlank = next === undefined ? null : next;
    paint();
  }

  root.addEventListener('click', (e) => {
    if (submitted) {
      const retry = e.target.closest('[data-action="retry"]');
      if (retry) {
        answers = {}; activeBlank = null; activeWord = null; submitted = false; results = null;
        paint();
      }
      return;
    }

    const blankBtn = e.target.closest('[data-blank]');
    if (blankBtn) {
      const n = Number(blankBtn.dataset.blank);
      if (activeWord) {
        assignWord(n, activeWord);
      } else {
        activeBlank = activeBlank === n ? null : n;
        paint();
      }
      return;
    }

    const wordBtn = e.target.closest('[data-word]');
    if (wordBtn && !wordBtn.disabled) {
      const word = wordBtn.dataset.word;
      if (activeBlank !== null) {
        assignWord(activeBlank, word);
      } else {
        activeWord = activeWord === word ? null : word;
        paint();
      }
      return;
    }

    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'clear') {
      answers = {}; activeBlank = null; activeWord = null;
      paint();
    } else if (action === 'submit') {
      const missing = blanks.filter((b) => !answers[b.n]).length;
      if (missing > 0) { toast(`还有 ${missing} 空未填`); return; }
      results = {};
      const arr = [];
      for (const b of blanks) {
        const chosen = answers[b.n];
        const correct = chosen === b.answer;
        results[b.n] = { correct, answer: b.answer, letter: b.letter, chosen };
        arr.push({ n: b.n, answer: b.answer, letter: b.letter, chosen, chosenLetter: letterOf(bank, chosen), correct });
      }
      recordCloze(unit.id, arr);
      submitted = true;
      activeBlank = null;
      activeWord = null;
      updateStat();
      paint();
      const score = Object.values(results).filter((r) => r.correct).length;
      toast(score === blanks.length ? '全对！' : `得分 ${score}/${blanks.length}`);
      if (score === blanks.length) {
        // no-op; score card already shows it
      }
    }
  });

  paint();
}

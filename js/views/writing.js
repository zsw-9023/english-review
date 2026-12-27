import { icon, esc } from '../ui.js';
import { getState, setWriting } from '../store.js';

const EXPRESSIONS = {
  w1: [
    'autonomous driving / self-driving cars', 'advanced sensors', 'adverse weather conditions',
    'safety assurance', 'regulatory framework', 'incremental deployment',
    'long-haul trucking', 'remote human support', 'strike a balance between innovation and safety',
  ],
  w2: [
    'life expectancy', 'the aging process', 'anti-aging therapies', 'regenerative medicine',
    'stem cell research', 'chronic diseases', 'a healthy lifestyle', 'preventive care',
    'an all-of-the-above strategy',
  ],
  w3: [
    'artificial intelligence (AI)', 'open science', 'big data', 'a large talent pool',
    'a huge market size', 'policy support', 'responsible AI governance',
    'industrial upgrading', 'global innovation',
  ],
};

const STRUCTURE = [
  ['开头段', '点明话题或现象，给出中心论点（Thesis statement）。'],
  ['主体段', '2–3 个分论点，每段先写主题句，再用论据、例证或课文案例支撑。'],
  ['结尾段', '重申观点，提出建议、展望或呼吁。'],
];

export function renderWriting(root) {
  const data = window.COURSE_DATA;
  const themes = data.writing?.themes || [];
  const samples = data.writing?.samples || [];
  const state = getState();
  const doneCount = themes.filter((t) => ((state.writing?.[t.id] || '').match(/[A-Za-z][A-Za-z'-]*/g) || []).length >= 60).length;

  root.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow">Part V · Writing · 15 分</div>
        <h1 class="page-title">写作</h1>
        <div class="subtitle">与 Unit 1–3 课文主题相关 · 未公布具体题目</div>
      </div>
    </div>

    <section class="card soft">
      <div class="small" style="line-height:1.75">${esc(data.writing?.intro || '')}</div>
    </section>

    <section class="card">
      <div class="section-title" style="margin-bottom:10px">万能结构</div>
      <div class="list">
        ${STRUCTURE.map(([k, v]) => `<div class="kv" style="display:block"><b>${esc(k)}</b><div class="small muted" style="margin-top:2px">${esc(v)}</div></div>`).join('')}
      </div>
      <div class="hr" style="margin:10px 0"></div>
      <div class="small muted" style="line-height:1.7">常用衔接：It is widely acknowledged that… / A case in point is… / On the one hand… On the other hand… / From my perspective… / In conclusion…</div>
    </section>

    <div class="section-title">
      <span>三个主题 · 各准备一篇</span>
      <span class="section-sub" data-writing-count>${doneCount}/${themes.length} 已写</span>
    </div>

    ${themes.map((t) => {
      const draft = state.writing?.[t.id] || '';
      const wc = (draft.match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
      return `
        <article class="card stack" data-theme="${esc(t.id)}" style="gap:12px">
          <div class="row between" style="align-items:flex-start">
            <div>
              <div class="eyebrow">${esc(t.unit?.replace('unit', 'Unit ') || 'Theme')}</div>
              <div class="unit-title" style="margin-top:2px">${esc(t.title)}</div>
            </div>
            <span class="badge plain" data-theme-badge>${wc >= 60 ? '已打卡' : '待写'}</span>
          </div>
          <div>
            <div class="field-label">写作要点 / 可用论据</div>
            <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:13.5px;line-height:1.65" data-lookup>
              ${(t.points || []).map((p) => `<li>${esc(p)}</li>`).join('')}
            </ul>
          </div>
          <details class="fold">
            <summary>主题词汇与表达</summary>
            <div class="tag-row" style="margin-top:8px">
              ${(EXPRESSIONS[t.id] || []).map((w) => `<span class="usage-word">${esc(w)}</span>`).join('')}
            </div>
          </details>
          <div>
            <div class="row between" style="margin-bottom:6px">
              <span class="field-label" style="margin:0">我的作文（自动保存）</span>
              <span class="counter" data-counter>${wc} words</span>
            </div>
            <textarea class="textarea" style="min-height:180px" data-essay placeholder="按“观点—论据—例证—总结”写一篇 150–200 词的短文…">${esc(draft)}</textarea>
          </div>
        </article>`;
    }).join('')}

    ${samples.length ? `
      <div class="section-title">
        <span>参考范文 · ${samples.length} 篇</span>
        <span class="section-sub">限时写完后对照</span>
      </div>
      ${samples.map((sm) => {
        const en = (sm.essay || []).join('\n\n');
        const zh = (sm.essayZh || []).join('\n\n');
        const wc = (en.match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
        return `
          <details class="card fold">
            <summary>${esc(sm.topic || sm.title)}</summary>
            <div class="stack" style="margin-top:12px">
              <div>
                <div class="eyebrow">题目</div>
                <div class="q-text" style="font-size:15.5px;margin-top:2px" data-lookup>${esc(sm.title)}</div>
              </div>
              ${sm.prompt ? `<div class="small muted" style="line-height:1.75;white-space:pre-wrap" data-lookup>${esc(sm.prompt)}</div>` : ''}
              ${(sm.points || []).length ? `<div>
                <div class="field-label">写作要点</div>
                <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:3px;font-size:13.5px;line-height:1.65" data-lookup>
                  ${sm.points.map((p) => `<li>${esc(p)}</li>`).join('')}
                </ul>
              </div>` : ''}
              <div>
                <div class="field-label">范文 · ${wc} words</div>
                <div class="prose-en" style="white-space:pre-wrap;line-height:1.8" data-lookup>${esc(en)}</div>
              </div>
              <details class="fold">
                <summary>参考译文</summary>
                <div class="small" style="margin-top:8px;line-height:1.8;white-space:pre-wrap" data-lookup>${esc(zh)}</div>
              </details>
            </div>
          </details>`;
      }).join('')}
    ` : ''}

    <section class="card soft">
      <div class="section-title" style="margin-bottom:8px">考场提醒</div>
      <div class="list">
        ${(data.writing?.tips || []).map((tip) => `<div class="kv" style="display:flex"><span class="grow">${esc(tip)}</span></div>`).join('')}
      </div>
    </section>
  `;

  function refreshHeader() {
    const fresh = getState();
    const done = themes.filter((t) => ((fresh.writing?.[t.id] || '').match(/[A-Za-z][A-Za-z'-]*/g) || []).length >= 60).length;
    const el = root.querySelector('[data-writing-count]');
    if (el) el.textContent = `${done}/${themes.length} 已写`;
  }

  root.addEventListener('input', (e) => {
    const ta = e.target;
    if (!ta.matches('[data-essay]')) return;
    const card = ta.closest('[data-theme]');
    const id = card.dataset.theme;
    setWriting(id, ta.value);
    const wc = (ta.value.match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
    card.querySelector('[data-counter]').textContent = `${wc} words`;
    const badge = card.querySelector('[data-theme-badge]');
    badge.textContent = wc >= 60 ? '已打卡' : '待写';
    badge.className = `badge ${wc >= 60 ? 'ok' : 'plain'}`;
    refreshHeader();
  });
}

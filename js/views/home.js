import { icon, esc, daysUntil } from '../ui.js';
import { getState, computeStats } from '../store.js';

function moduleCard({ href, name, desc, iconName, tone, p, num, badge }) {
  return `
    <a class="module-card" href="${href}">
      <div class="module-top">
        <span class="module-icon ${tone || ''}">${icon(iconName)}</span>
        ${badge || `<span class="module-card-arrow arrow">${icon('chevronRight')}</span>`}
      </div>
      <div>
        <div class="module-name">${esc(name)}</div>
        <div class="module-desc">${esc(desc)}</div>
      </div>
      ${badge ? '' : `
        <div class="progress-line">
          <div class="progress"><i style="width:${p}%"></i></div>
          <span class="progress-num">${num}</span>
        </div>`}
    </a>`;
}

export function renderHome(root) {
  const data = window.COURSE_DATA;
  const state = getState();
  const stats = computeStats(data);
  const days = daysUntil(state.examDate);
  const allListening = data.listening?.sets || [];
  const listeningTracked = allListening.filter((s) => !s.ungraded && (s.questions || []).length > 0);
  const listeningVideos = allListening.filter((s) => s.ungraded).length;
  const listeningQa = allListening.filter((s) => !s.ungraded && !(s.questions || []).length).length;
  const readingSets = data.readingPractice?.sets || [];
  const listeningDone = listeningTracked.filter((s) => state.listening?.[s.id]).length;
  const readingDone = readingSets.filter((s) => state.readingPractice?.[s.id]).length;

  let countdownHtml;
  if (days === null) {
    countdownHtml = `<div class="countdown"><b>--</b><span>设置考试日期</span></div>
      <a class="hero-btn" href="#/me">去设置</a>`;
  } else if (days > 0) {
    countdownHtml = `<div class="countdown"><b>${days}</b><span>天后考试</span></div>
      <a class="hero-btn" href="#/me">${esc(state.examDate)}</a>`;
  } else if (days === 0) {
    countdownHtml = `<div class="countdown"><b>今天</b><span>考试日，加油！</span></div>
      <a class="hero-btn" href="#/me">${esc(state.examDate)}</a>`;
  } else {
    countdownHtml = `<div class="countdown"><b>已过</b><span>${-days} 天</span></div>
      <a class="hero-btn" href="#/me">修改日期</a>`;
  }

  const parts = data.examInfo?.parts || [];

  root.innerHTML = `
    <section class="hero">
      <div class="eyebrow">2026–2027 第一学期 · 研究生公共英语</div>
      <h1>英语期末复习</h1>
      <p>${esc(data.subtitle || '')} · 闭卷 120 分钟</p>
      <div class="hero-row">${countdownHtml}</div>
    </section>

    <section class="card">
      <div class="section-title">
        <span>复习总进度</span>
        <span class="badge">${stats.overall.pct}%</span>
      </div>
      <div class="progress-line" style="margin-top:12px">
        <div class="progress"><i style="width:${stats.overall.pct}%"></i></div>
      </div>
      <div class="row between small muted" style="margin-top:10px; flex-wrap:wrap; gap:6px 14px">
        <span>词汇 ${stats.wp.done}/${stats.wp.total}</span>
        <span>选词填空 ${stats.cloze.done}/${stats.cloze.total}</span>
        <span>课文 ${stats.reading.done}/${stats.reading.total}</span>
        <span>翻译 ${stats.transA.done}/${stats.transA.total} · ${stats.transB.done}/${stats.transB.total}</span>
      </div>
    </section>

    ${stats.wrongCount ? `
      <a class="card soft row between" href="#/me" style="text-decoration:none">
        <div class="row">
          <span class="module-icon" style="background:var(--danger-weak);color:var(--danger)">${icon('star')}</span>
          <div>
            <div class="list-title">错题本</div>
            <div class="list-sub">有 ${stats.wrongCount} 道题 / 段落待巩固</div>
          </div>
        </div>
        <span class="arrow">${icon('chevronRight')}</span>
      </a>` : ''}

    <section>
      <div class="section-title" style="margin-bottom:10px">
        <span>复习模块</span>
        <span class="section-sub">按考试题型练习</span>
      </div>
      <div class="module-grid">
        ${moduleCard({
          href: '#/practice/vocab', name: '词汇与短语', desc: 'Words & phrases · 20 题',
          iconName: 'sparkles', tone: '', p: Math.round(stats.wp.done / (stats.wp.total || 1) * 100),
          num: `${stats.wp.done}/${stats.wp.total}`,
        })}
        ${moduleCard({
          href: '#/practice/cloze', name: '选词填空', desc: 'Banked cloze · 30 空',
          iconName: 'layers', tone: 'accent', p: Math.round(stats.cloze.done / (stats.cloze.total || 1) * 100),
          num: `${stats.cloze.done}/${stats.cloze.total}`,
        })}
        ${moduleCard({
          href: '#/reading', name: '课文精读', desc: 'Unit 1–3 双语原文',
          iconName: 'book', tone: 'ok', p: Math.round(stats.reading.done / (stats.reading.total || 1) * 100),
          num: `${stats.reading.done}/${stats.reading.total} 段`,
        })}
        ${moduleCard({
          href: '#/translation?tab=a', name: '英译中', desc: 'Part IV-A · 课文段落',
          iconName: 'translate', tone: '', p: Math.round(stats.transA.done / (stats.transA.total || 1) * 100),
          num: `${stats.transA.done}/${stats.transA.total}`,
        })}
        ${moduleCard({
          href: '#/translation?tab=b', name: '中译英', desc: 'Part IV-B · Unit Test',
          iconName: 'pen', tone: 'accent', p: Math.round(stats.transB.done / (stats.transB.total || 1) * 100),
          num: `${stats.transB.done}/${stats.transB.total}`,
        })}
        ${moduleCard({
          href: '#/writing', name: '写作', desc: '3 个课文相关主题',
          iconName: 'fileText', tone: 'ok', p: Math.round(stats.writing.done / (stats.writing.total || 1) * 100),
          num: `${stats.writing.done}/${stats.writing.total}`,
        })}
        ${allListening.length
          ? moduleCard({
              href: '#/practice/listening', name: '听力', desc: `${listeningTracked.length} 组听力${listeningVideos ? ` · ${listeningVideos} 视频` : ''}${listeningQa ? ' · 简答' : ''}`,
              iconName: 'headphones', tone: 'ok',
              p: Math.round(listeningDone / (listeningTracked.length || 1) * 100),
              num: `${listeningDone}/${listeningTracked.length}`,
            })
          : moduleCard({
              href: '#/practice/listening', name: '听力', desc: 'U校园 Unit 1–4 视听说',
              iconName: 'headphones', tone: 'ok', badge: '<span class="pending-badge">待导入</span>',
            })}
        ${readingSets.length
          ? moduleCard({
              href: '#/practice/reading', name: '阅读', desc: `${readingSets.length} 篇六级练习`,
              iconName: 'list', tone: '',
              p: Math.round(readingDone / readingSets.length * 100),
              num: `${readingDone}/${readingSets.length}`,
            })
          : moduleCard({
              href: '#/practice/reading', name: '阅读', desc: 'Part III · 课外六级',
              iconName: 'list', tone: '', badge: '<span class="pending-badge">待添加</span>',
            })}
      </div>
    </section>

    <details class="card fold">
      <summary>考试题型与分值</summary>
      <div class="list" style="margin-top:8px">
        ${parts.map((p) => `
          <div class="kv" style="display:block">
            <div class="row between"><b>${esc(p.name)}</b><span class="badge plain">${p.score} 分</span></div>
            <div class="small muted" style="margin-top:3px">${esc(p.desc)}</div>
          </div>`).join('')}
      </div>
    </details>

    <div class="center small muted" style="padding:0 12px">
      所有进度保存在本机浏览器 · 支持离线使用
    </div>
  `;
}

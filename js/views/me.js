import { icon, esc, toast, daysUntil } from '../ui.js';
import {
  getState, computeStats, setExamDate, removeWrong, clearWrongBook,
  exportState, importState, resetState,
} from '../store.js';

function dateStamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
}

function swStatus() {
  if (!('serviceWorker' in navigator)) return '当前浏览器不支持离线缓存';
  const standalone = window.matchMedia?.('(display-mode: standalone)')?.matches;
  if (window.navigator.serviceWorker?.controller) return standalone ? '已安装到桌面 · 离线可用' : '离线缓存已就绪';
  return '首次联网加载后自动开启离线缓存';
}

export function renderMe(root) {
  function draw() {
    const data = window.COURSE_DATA;
    const state = getState();
    const stats = computeStats(data);
    const wrongs = Object.values(state.wrongBook || {}).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const days = daysUntil(state.examDate);
    const standalone = window.matchMedia?.('(display-mode: standalone)')?.matches;
    const canInstall = !!window.__deferredInstall && !standalone;

    const daysText = days === null
      ? '未设置考试日期'
      : days > 0 ? `距离考试还有 ${days} 天`
      : days === 0 ? '今天考试' : `考试已过 ${-days} 天`;

    root.innerHTML = `
      <div class="me-content" style="display:flex;flex-direction:column;gap:16px">
        <div class="page-head">
          <div>
            <div class="eyebrow">Study Profile</div>
            <h1 class="page-title">我的</h1>
            <div class="subtitle">进度保存在本机浏览器，可导出备份</div>
          </div>
        </div>

        <section class="card">
          <div class="section-title" style="margin-bottom:10px">考试日期</div>
          <label class="field-label" for="exam-date">设置后首页会显示倒计时</label>
          <input class="input" type="date" id="exam-date" data-exam-date value="${esc(state.examDate || '')}">
          <div class="small muted" style="margin-top:8px" data-days-hint>${daysText}</div>
        </section>

        <section class="card">
          <div class="section-title"><span>复习统计</span><span class="badge">总进度 ${stats.overall.pct}%</span></div>
          <div class="progress-line" style="margin-top:10px">
            <div class="progress"><i style="width:${stats.overall.pct}%"></i></div>
            <span class="progress-num">${stats.overall.done}/${stats.overall.total}</span>
          </div>
          <div class="list" style="margin-top:10px">
            <div class="kv"><span>词汇与短语</span><b>${stats.wp.done}/${stats.wp.total}</b></div>
            <div class="kv"><span>选词填空</span><b>${stats.cloze.done}/${stats.cloze.total}</b></div>
            <div class="kv"><span>课文精读</span><b>${stats.reading.done}/${stats.reading.total} 段</b></div>
            <div class="kv"><span>英译中</span><b>掌握 ${stats.transA.done}/${stats.transA.total} · 已练 ${stats.transA.graded}</b></div>
            <div class="kv"><span>中译英</span><b>${stats.transB.done}/${stats.transB.total}</b></div>
            <div class="kv"><span>写作</span><b>${stats.writing.done}/${stats.writing.total}</b></div>
          </div>
        </section>

        <section class="card">
          <div class="section-title" style="margin-bottom:6px">
            <span>错题本</span>
            <span class="badge ${wrongs.length ? 'danger' : 'plain'}">${wrongs.length} 项</span>
          </div>
          ${wrongs.length ? `
            <div>
              ${wrongs.map((w) => `
                <div class="wrong-item">
                  <div class="wrong-main">
                    <a class="list-title" href="${esc(w.route || '#/')}" style="color:var(--text)">${esc(w.label)}</a>
                    <div class="wrong-detail">${esc(w.detail || '')}</div>
                  </div>
                  <button type="button" class="icon-btn" data-remove-wrong="${esc(w.key)}" aria-label="移除本题">${icon('x')}</button>
                </div>`).join('')}
            </div>
            <button type="button" class="btn ghost small" data-action="clear-wrong" style="margin-top:8px">清空错题本</button>
          ` : `
            <div class="small muted" style="padding:8px 0 2px">暂无错题。做错的词汇、选词填空和自评为“模糊/不会”的翻译会自动出现在这里。</div>
          `}
        </section>

        <section class="card">
          <div class="section-title" style="margin-bottom:10px">安装与离线</div>
          <div class="list">
            <div class="kv"><span>运行方式</span><b>${esc(standalone ? '已作为应用运行' : '浏览器网页')}</b></div>
            <div class="kv"><span>离线状态</span><b>${esc(swStatus())}</b></div>
            <div class="kv"><span>当前网络</span><b>${navigator.onLine ? '在线' : '离线'}</b></div>
          </div>
          ${canInstall ? `<button type="button" class="btn primary block" data-action="install" style="margin-top:10px">${icon('download')}安装到手机桌面</button>` : ''}
          <div class="small muted" style="margin-top:10px;line-height:1.7">
            ${standalone
              ? '已添加到桌面。断网也能打开，数据不会因为网站关闭而丢失。'
              : '安卓 Chrome：右上角菜单 → “添加到主屏幕 / 安装应用”。添加后像 App 一样从桌面打开，首次加载完成后断网也可用。'}
          </div>
        </section>

        <section class="card">
          <div class="section-title" style="margin-bottom:10px">备份与恢复</div>
          <div class="row wrap" style="gap:8px">
            <button type="button" class="btn soft" data-action="export">${icon('download')}导出进度备份</button>
            <button type="button" class="btn" data-action="import">${icon('upload')}导入备份</button>
            <input type="file" accept="application/json,.json" data-import-input hidden>
          </div>
          <div class="small muted" style="margin-top:10px;line-height:1.7">
            浏览器数据可能被系统清理。建议隔几天导出一次 JSON 备份，换浏览器或重装后导入即可恢复全部进度。
          </div>
          <div class="hr" style="margin:12px 0"></div>
          <button type="button" class="btn danger small" data-action="reset">清空全部进度</button>
        </section>

        <section class="card soft">
          <div class="section-title" style="margin-bottom:6px">关于</div>
          <div class="small muted" style="line-height:1.8">
            内容来自《卓越研究生英语（理工篇）综合教程1》Unit 1–3 期末复习资料。<br>
            听力素材：${(data.listening?.sets || []).length ? `${data.listening.sets.length} 组（含 ${data.listening.sets.filter((x) => x.ungraded).length} 组视频自测）` : '待导入（Unit 1–4 视听说）'}。<br>
            离线英汉词典：ECDICT 常用词库（20,499 词，MIT License），点英文单词即可查词。<br>
            所有数据仅保存在本机，不联网上传。
          </div>
        </section>
      </div>
    `;

    const wrap = root.firstElementChild;

    wrap.querySelector('[data-exam-date]')?.addEventListener('change', (e) => {
      const v = e.target.value;
      setExamDate(v);
      const d = daysUntil(v);
      const hint = wrap.querySelector('[data-days-hint]');
      if (hint) {
        hint.textContent = d === null ? '未设置考试日期'
          : d > 0 ? `距离考试还有 ${d} 天`
          : d === 0 ? '今天考试' : `考试已过 ${-d} 天`;
      }
      toast(v ? '考试日期已保存' : '已清除考试日期');
    });

    wrap.addEventListener('click', async (e) => {
      const removeBtn = e.target.closest('[data-remove-wrong]');
      if (removeBtn) {
        removeWrong(removeBtn.dataset.removeWrong);
        toast('已从错题本移除');
        draw();
        return;
      }
      const action = e.target.closest('[data-action]')?.dataset.action;
      if (!action) return;

      if (action === 'clear-wrong') {
        if (confirm('确定清空错题本吗？')) { clearWrongBook(); toast('错题本已清空'); draw(); }
      } else if (action === 'export') {
        const text = exportState();
        const blob = new Blob([text], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `英语期末复习-备份-${dateStamp()}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast('已导出备份文件');
      } else if (action === 'import') {
        wrap.querySelector('[data-import-input]')?.click();
      } else if (action === 'reset') {
        if (confirm('确定清空全部复习进度（包括错题本、自评和作文）吗？建议先导出备份。')) {
          resetState();
          toast('已清空全部进度');
          draw();
        }
      } else if (action === 'install') {
        const prompt = window.__deferredInstall;
        if (!prompt) { toast('请使用浏览器菜单“添加到主屏幕”'); return; }
        prompt.prompt();
        try { await prompt.userChoice; } catch (_) {}
        window.__deferredInstall = null;
        draw();
      }
    });

    wrap.querySelector('[data-import-input]')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const res = importState(text);
        if (res.ok) { toast('备份已导入'); draw(); }
        else toast(res.error || '导入失败');
      } catch (err) {
        toast('读取文件失败');
      }
    });
  }

  draw();
}

# 英语期末复习（PWA 网页版）

面向安卓手机的离线优先复习网页，覆盖 2026 级研究生公共英语（普通班）第一学期期末考试范围。

## 内容来源

- `data/course.json`：由 `理工篇考试内容.docx` 解析生成，包含：
  - Unit 1–3 课文原文 + 逐段参考译文（31 段）
  - Language Focus：Words and phrases 共 20 题（含参考答案）
  - Language Focus：Banked cloze 共 3 篇 × 10 空（词库带字母编号 + 参考答案）
  - Unit Test Translation 中译英 3 段（题目 + 参考答案）
  - 写作 3 个主题（根据课文归纳）+ 主题词汇表达
- 听力（Part I）待导入，范围为《新一代大学英语（发展篇）视听说教程1》Unit 1–4 的 Listening and Speaking 与 Viewing and Speaking。
- 阅读（Part III）待添加课外六级练习（可选）。

## 功能

- 首页：考试倒计时（在“我的”设置日期）、总进度、各模块入口、题型分值
- 练习 → 词汇短语：U1 选择填空 / U2 适当形式填空 / U3 同义替换，自动判分与错题记录
- 练习 → 选词填空：交互式填空（先点空再点词，或先点词再点空），按考试要求显示“字母 + 单词”答题卡
- 练习 → 听力：素材导入后支持音频播放、0.8×/1.0×/1.2× 倍速、选择/判断/填空自动判分、原文查看
- 练习 → 阅读：导入后支持文章阅读、选择题、解析（每题 5 题一组）
- 课文精读：中英逐段对照、隐藏/显示译文、英文朗读（浏览器 TTS）、标记已读、跳转练翻译
- 翻译：Part A 英译中（写译文/显示参考译文/掌握-模糊-不会自评）；Part B 中译英（草稿自动保存 + 词数统计 + 参考答案）
- 写作：3 个主题要点、主题词汇、万能结构、作文草稿自动保存与词数统计
- 我的：考试日期、进度统计、错题本、安装到桌面、导出/导入 JSON 备份、清空进度
- 离线：Service Worker 预缓存全部页面、数据与脚本；安装到桌面后断网可用；语音朗读为系统本地能力

## 本地预览

```bash
cd "英语期末复习小程序"
python -m http.server 8765 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8765/
```

Service Worker 需要 HTTPS 或 localhost 才能注册。

## 部署（保证考前一直可用）

纯静态站点，无后端、无数据库，任何静态托管都可以：

- **Cloudflare Pages** / **Netlify** / **Vercel**：连接 Git 仓库或直接拖拽上传本目录，得到固定 HTTPS 域名。
- **GitHub Pages**：把本目录推到仓库，Settings → Pages 选择分支根目录即可。
- 部署后安卓 Chrome 打开链接 → 右上角菜单 → **添加到主屏幕 / 安装应用**。之后从桌面图标启动，离线也能用。
- 建议固定使用同一个域名（localStorage 进度按域名隔离）；换域名后需用“导出/导入备份”迁移。
- 服务端更新：本目录更新后重新部署即可。SW 采用“缓存优先 + 后台更新”，联网打开两次即可拿到新版；若新增了文件（如新 js 模块/图标），把 `sw.js` 里的 `VERSION` 加一并把文件加入 `CORE`。

## 数据维护

```bash
# 1. 重新解析 docx（源文件路径在 scripts/parse_source.py 顶部 DOC 变量）
python scripts/parse_source.py
# 2. 把 data/course.json + 可选 listening.json / reading_practice.json 打包成 js/data.js
python scripts/build_data.py
# 3. 重新生成图标（可选）
python scripts/make_icons.py
```

### 导入听力：`data/listening.json`

在 `data/` 下新建 `listening.json`，把音频放到 `assets/audio/`，然后运行 `python scripts/build_data.py`，并在 `sw.js` 的 `CORE` 里加入需要的 JS/CSS（如只加数据，无需改 SW 也可以联网刷新后缓存音频）。结构示例：

```json
{
  "status": "ready",
  "sets": [
    {
      "id": "u1-ls-1",
      "unit": 1,
      "book": "发展篇 视听说教程1",
      "section": "Listening and Speaking",
      "title": "Unit 1 Listening 1",
      "audio": "assets/audio/u1-ls-1.mp3",
      "transcript": "Full listening script...",
      "questions": [
        {"id": "q1", "type": "choice", "prompt": "What is the conversation mainly about?",
         "options": ["A. ...", "B. ...", "C. ...", "D. ..."], "answer": "A"},
        {"id": "q2", "type": "tf", "prompt": "The man agrees with the woman.", "answer": true},
        {"id": "q3", "type": "fill", "prompt": "The meeting starts at ___ tomorrow.", "answers": [["9:00", "nine", "nine o'clock"]]}
      ]
    }
  ]
}
```

- `type`: `choice`（`options` 可写 `"A. ..."` 或对象，`answer` 填字母）/ `tf`（`answer` 为 `true/false`）/ `fill`（`prompt` 中用 `___` 表示空，`answers` 按空给答案，每空可为字符串、字符串数组或候选数组）
- 建议音频用 mp3/m4a，文件名与 `audio` 字段一致；首次播放后会被 SW 缓存，断网可重听。

### 导入阅读：`data/reading_practice.json`

```json
{
  "sets": [
    {
      "id": "rp1",
      "source": "CET-6 2024-06",
      "title": "Passage One",
      "passage": "Paragraph one...\n\nParagraph two...",
      "questions": [
        {"prompt": "What does the author suggest?", "options": ["A. ...", "B. ...", "C. ...", "D. ..."], "answer": "C", "explanation": "..."}
      ]
    }
  ]
}
```

## 目录

```
index.html            页面入口
manifest.webmanifest  PWA 清单
sw.js                 离线 Service Worker
assets/styles.css     样式
assets/audio/         听力音频（待导入）
js/app.js             路由与底部导航
js/store.js           localStorage 状态与错题本
js/ui.js              图标/提示/朗读等工具
js/data.js            打包后的课程数据（自动生成）
js/views/*.js         各页面
data/course.json      结构化题库
data/listening.json   听力题库（待导入）
data/reading_practice.json 阅读题库（可/待添加）
scripts/              解析与打包脚本
icons/                PWA 图标
```

## 备份提醒

进度保存在手机浏览器 localStorage（按域名隔离）。建议每周在“我的”里点一次“导出进度备份”，文件会自动下载为 JSON；浏览器数据被清理或换手机后导入即可恢复。

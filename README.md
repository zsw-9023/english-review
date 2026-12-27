# 英语期末复习（PWA 网页版）

面向安卓手机的离线优先复习网页，覆盖 2026 级研究生公共英语（普通班）第一学期期末考试范围。

## 内容来源

- `data/course.json`：由 `理工篇考试内容.docx` 解析生成：
  - Unit 1–3 课文原文 + 逐段简明参考译文（31 段，按“简短易懂”重写）
  - Language Focus：Words and phrases 共 20 题（含参考答案 + 整理解析）
  - Language Focus：Banked cloze 共 30 空（含参考答案 + 逐空解析）
  - Unit Test Translation 中译英 3 段（题目 + 参考答案）
  - 写作 3 个主题（根据课文归纳）+ 主题词汇表达
- `data/listening.json`：由 `英语视听说Unit1-4听力题目与答案.docx` 解析生成：
  - Listening and Speaking：20 组自动判分练习，共 138 题（选择 / 多选 / 填空 / 判断），全部带平台正确答案
  - 简答题 1 组（1-2 L2，8 题，附平台参考答案）
  - 13 组带平台听力原文，21 组带 Words & tips 词表
  - Viewing and Speaking：15 组视频任务（原题 + 视频，平台未公布答案，标为“视频自测”）
  - 媒体：15 个 MP3（约 28 MB）+ 8 个 480p MP4（约 59 MB），位于 `assets/audio/`、`assets/video/`
- `data/explanations.json`：词汇与短语 20 题、选词填空 30 空的解析（自行整理，非官方）。
- `data/simplified_zh.json`：31 段英译中参考译文的简明版。
- 离线英汉词典：`data/ecdict.dat`（ECDICT 20,499 常用词，MIT；见 `data/DICT-LICENSE.txt`），由 `scripts/build_dict.py` 打包成 `js/dict-data.js`。
- 阅读（Part III）：待添加课外六级练习（可选）。

## 功能

- 首页：考试倒计时（在“我的”设置日期）、总进度、各模块入口、题型分值
- 练习 → 词汇短语：U1 选择填空 / U2 适当形式填空 / U3 同义替换，自动判分、错题记录，答题后显示解析
- 练习 → 选词填空：交卷后显示逐空解析
- 练习 → 听力：
  - 按单元 / 题型（听力题、视频自测）筛选
  - 音频 / 视频播放、0.8× / 1.0× / 1.2× 倍速
  - 选择、多选、判断、填空自动判分；交卷后显示听力原文与词表
  - 简答题对照参考答案；视频任务保留原题自测
  - **离线缓存**：支持单个媒体“缓存离线”，或在列表页一键“全部缓存”（约 88 MB）
- 练习 → 阅读：导入后支持文章阅读、选择题、解析（当前待添加）
- 课文精读：中英逐段对照、隐藏/显示译文、英文朗读（浏览器 TTS）、标记已读、跳转练翻译
- 翻译：Part A 英译中（写译文/显示参考译文/掌握-模糊-不会自评）；Part B 中译英（草稿自动保存 + 词数统计 + 参考答案）
- 写作：3 个主题要点、主题词汇、万能结构、2 篇参考范文、作文草稿自动保存与词数统计
- 点词查词：所有英文正文/题干/原文/译文/范文/解析中，点击英文单词即弹出离线中文释义（处理词形变化、连字符复合词，可朗读）
- 我的：考试日期、进度统计、错题本、安装到桌面、导出/导入 JSON 备份、清空进度
- 离线：Service Worker 预缓存全部页面、数据、脚本；安装到桌面后断网可用

## 本地预览

```bash
cd "英语期末复习小程序"
python -m http.server 8765 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8765/
```

Service Worker 需要 HTTPS 或 localhost 才能注册。

## 部署

纯静态站点，无后端。当前已部署在 GitHub Pages（公开仓库）：

- 线上地址：https://zsw-9023.github.io/english-review/
- 仓库：https://github.com/zsw-9023/english-review

更新步骤：修改后重新部署到仓库 `main` 分支即可。若新增了 js/css 文件，需要同时加入 `sw.js` 的 `CORE` 并提升 `VERSION`；只更新已有文件或数据时，“缓存优先 + 后台更新”会在联网打开后自动拿到新版。

移动端使用：安卓 Chrome 打开链接 → 右上角菜单 → **添加到主屏幕 / 安装应用**。之后从桌面图标打开，加载过后断网也可用。建议在“我的”里隔几天导出一次 JSON 备份。

## 数据维护

```bash
# 1. 解析理工篇课件（源路径在 scripts/parse_source.py 顶部 DOC 变量）
python scripts/parse_source.py
# 2. 解析听力 docx（源路径在 scripts/parse_listening.py 顶部 SRC 变量）
python scripts/parse_listening.py
# 3. 复制音频并转码视频到 assets/（源路径在 scripts/import_media.py 顶部 SRC 变量）
python scripts/import_media.py
# 4. 打包 data/course.json + data/listening.json (+ 可选 reading_practice.json) 到 js/data.js
python scripts/build_data.py
# 5. 重新生成图标（可选）
python scripts/make_icons.py
```

### 数据结构

- `data/listening.json` 的 `sets`：
  - 公共字段：`id / unit / unitTitle / section / lesson / heading / title / mediaType(audio|video) / media / direction / words / names / transcript / notes / questions / ungraded`
  - 题目类型：
    - `choice`：`prompt`、`options`（如 `"A. ..."`）、`answer`（字母）
    - `multi`：`prompt`、`options`、`answer`（字母数组）
    - `fill`：`prompt` 中用 `___` 表示空，`answers` 按空给候选答案数组，如 `[[["答案","别名"]]]` 的嵌套形式为 `answers: [[ "答案", "别名" ]]`
  - 未开始/无标准答案的视频任务：`ungraded: true`、`questions: []`、`rawStudy` 为原题文本
  - 简答题组：`questions: []`、`notes: [{prompt, answer}]`
- `data/reading_practice.json`（可选，Part III 阅读练习）：示例结构

```json
{
  "sets": [
    {
      "id": "rp1", "source": "CET-6 2024-06", "title": "Passage One",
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
index.html / manifest.webmanifest / sw.js
assets/styles.css
assets/audio/          15 个 MP3（文件名 u1-1-lu1.mp3 等）
assets/video/          8 个 480p MP4
js/app.js              路由与底部导航
js/store.js            localStorage 状态、错题本、统计
js/ui.js               图标/提示/朗读等工具
js/data.js             打包后的课程与听力数据（自动生成）
js/views/*.js          各页面（home/vocab/cloze/reading/translation/listening/reading-practice/writing/me）
data/course.json       理工篇结构化题库
data/listening.json    听力结构化题库
data/writing_samples.json 写作参考范文
data/explanations.json 词汇与选词填空解析
data/simplified_zh.json 简明版英译中参考译文
data/ecdict.dat        离线英汉词典源数据（ECDICT 常用 20,499 词）
js/dict.js / js/dict-data.js 点词查词模块与打包后的词典
scripts/               解析、词典打包、转码、打包脚本
icons/                 PWA 图标
```

## 备份提醒

进度保存在手机浏览器 localStorage（按域名隔离），不随网页更新丢失。建议每周在“我的”里点一次“导出进度备份”，文件会自动下载为 JSON；浏览器数据被清理或换手机后导入即可恢复。

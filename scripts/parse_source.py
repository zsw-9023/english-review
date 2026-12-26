# -*- coding: utf-8 -*-
"""Parse 理工篇考试内容.docx into structured course JSON."""
import json, re, sys, io
from pathlib import Path
import docx

DOC = Path(r"D:/微信/xwechat_files/wxid_i0hrzlrkj4ie22_23d0/msg/file/2026-12/理工篇考试内容.docx")
OUT = Path(__file__).resolve().parent.parent / "data" / "course.json"

LETTERS = [chr(ord('A') + i) for i in range(26)]

def para_runs(para):
    return [(r.text, bool(r.underline)) for r in para.runs]

def extract_underlined(para):
    """Return text with [[u]]...[[/u]] marking underlined spans."""
    out = []
    for text, u in para_runs(para):
        if u and text:
            out.append("[[u]]" + text + "[[/u]]")
        else:
            out.append(text)
    s = "".join(out)
    # merge adjacent markers
    s = s.replace("[[/u]][[u]]", "")
    return s

def strip_num(s, pattern=r'^\s*(\d+)\s*[\.、]?\s+'):
    m = re.match(pattern, s)
    return (int(m.group(1)), s[m.end():].strip()) if m else (None, s.strip())

def parse():
    doc = docx.Document(DOC)
    paras = [(p.style.name, p.text.strip(), p) for p in doc.paragraphs if p.text.strip()]

    units = []
    writing = None
    i = 0
    n = len(paras)

    while i < n:
        style, text, p = paras[i]
        if style == "Heading 1" and text.startswith("Unit "):
            m = re.match(r"Unit\s+(\d+)\s+(.*)", text)
            num = int(m.group(1)); title = m.group(2).strip()
            unit = {"id": f"unit{num}", "number": num, "title": title,
                    "reading": {"title": "", "paragraphs": []},
                    "wordsAndPhrases": {}, "bankedCloze": {}, "translation": {}}
            i += 1
            section = None
            pending_reading_title = True
            while i < n:
                st, tx, pp = paras[i]
                if st == "Heading 1":  # next unit or writing
                    break
                if st == "Heading 2":
                    section = tx
                    i += 1
                    continue

                if section and section.startswith("Reading"):
                    if pending_reading_title and st == "Normal" and not re.match(r'^\d+\s', tx):
                        unit["reading"]["title"] = tx
                        pending_reading_title = False
                        i += 1
                        continue
                    if st == "Reading Translation":
                        # attach to previous paragraph
                        if unit["reading"]["paragraphs"]:
                            unit["reading"]["paragraphs"][-1]["zh"] = tx
                        i += 1
                        continue
                    if st == "Normal":
                        mnum = re.match(r'^(\d+)\s+(.*)$', tx)
                        if mnum:
                            unit["reading"]["paragraphs"].append({
                                "n": int(mnum.group(1)), "section": "",
                                "en": mnum.group(2).strip(), "zh": ""})
                        else:
                            # subheading such as "The open-science nature of AI"
                            # assign to next numbered paragraph via pending flag
                            if unit["reading"]["paragraphs"]:
                                pass
                            # store as pending section handled below
                            unit["reading"].setdefault("_pending_section", tx)
                        i += 1
                        continue
                    # any other style fallback
                    i += 1
                    continue

                # assign pending section to most recent paragraph missing section before next para
                # handled when next paragraph added below

                if section and section.startswith("Language Focus｜Words and phrases"):
                    # collect until next heading
                    instr = None
                    bank = None
                    questions = []
                    answers_line = None
                    while i < n and paras[i][0] != "Heading 2" and paras[i][0] != "Heading 1":
                        s2, t2, p2 = paras[i]
                        if t2.startswith("Directions:"):
                            instr = t2
                        elif t2.startswith("词库："):
                            bank = [w.strip() for w in re.split(r'\s{2,}', t2.replace("词库：", "").strip()) if w.strip()]
                            if len(bank) == 1:
                                bank = [w.strip() for w in bank[0].split() if w.strip()]
                        elif t2.startswith("参考答案"):
                            answers_line = t2
                        else:
                            qtext = extract_underlined(p2)
                            mq = re.match(r'^(\d+)\.\s+(.*)$', qtext)
                            if mq and not re.match(r'^[A-D]\.\s', t2):
                                q = {"n": int(mq.group(1)), "text": mq.group(2).strip(), "options": [], "answer": "", "answerText": ""}
                                # gather options following
                                j = i + 1
                                while j < n:
                                    sj, tj, _ = paras[j]
                                    mo = re.match(r'^([A-D])\.\s+(.*)$', tj)
                                    if mo:
                                        q["options"].append({"label": mo.group(1), "text": mo.group(2).strip()})
                                        j += 1
                                    else:
                                        break
                                questions.append(q)
                                if j > i + 1:
                                    i = j - 1
                        i += 1
                    # kind
                    if bank:
                        kind = "form" if "correct form" in (instr or "") else "bank"
                    elif any(o for q in questions for o in q["options"]):
                        kind = "replace" if "underlined" in (instr or "") else "choice"
                    else:
                        kind = "form"
                    # parse answers
                    ans_pairs = re.findall(r'(\d+)\.\s*([A-Z]|[A-Za-z][A-Za-z\-\' ]*?)(?=\s{2,}\d+\.|\s*$)', answers_line or "")
                    ans_map = {int(a): b.strip() for a, b in ans_pairs}
                    for q in questions:
                        a = ans_map.get(q["n"], "")
                        q["answer"] = a
                        if kind in ("choice", "replace"):
                            opt = next((o["text"] for o in q["options"] if o["label"] == a), "")
                            q["answerText"] = opt
                        else:
                            q["answerText"] = a
                    unit["wordsAndPhrases"] = {
                        "instruction": instr or "", "kind": kind, "wordBank": bank or [],
                        "questions": questions}
                    continue

                if section and section.startswith("Language Focus｜Banked cloze"):
                    instr = None; bank = []; body = []; answers_line = None
                    while i < n and paras[i][0] != "Heading 2" and paras[i][0] != "Heading 1":
                        s2, t2, _ = paras[i]
                        if t2.startswith("Directions:"):
                            instr = t2
                        elif t2.startswith("词库："):
                            raw = t2.replace("词库：", "").strip()
                            bank = [w for w in re.split(r'\s+', raw) if w]
                        elif t2.startswith("参考答案"):
                            answers_line = t2
                        else:
                            body.append(t2)
                        i += 1
                    # parse answers: "1. deployment    2. conventional ..."
                    ans_map = {int(a): b for a, b in re.findall(r'(\d+)\.\s*([A-Za-z\-]+)', answers_line or "")}
                    blanks = []
                    for pi, ptxt in enumerate(body):
                        for g in re.finditer(r'(\d+)\)\s*_{2,}', ptxt):
                            num = int(g.group(1))
                            word = ans_map.get(num, "")
                            letter = LETTERS[bank.index(word)] if word in bank else ""
                            blanks.append({"n": num, "answer": word, "letter": letter, "paragraph": pi})
                    unit["bankedCloze"] = {
                        "instruction": instr or "", "wordBank": bank, "body": body,
                        "blanks": blanks, "answers": ans_map}
                    continue

                if section and section.startswith("Unit Test｜Translation"):
                    zh = en = None; mode = None
                    while i < n and paras[i][0] != "Heading 2" and paras[i][0] != "Heading 1":
                        s2, t2, _ = paras[i]
                        if t2.startswith("Directions:"):
                            pass
                        elif t2 == "题目":
                            mode = "zh"
                        elif t2.startswith("参考答案"):
                            mode = "en"
                        elif mode == "zh":
                            zh = t2
                        elif mode == "en":
                            en = t2
                        i += 1
                    unit["translation"] = {"instruction": "Translate the following paragraph into English.",
                                           "zh": zh or "", "en": en or ""}
                    continue

                i += 1

            # postprocess reading pending sections
            sec_buf = unit["reading"].pop("_pending_section", None)
            # re-walk: simpler approach: pending section applies to next para, but our
            # parse stored subheading after the preceding para. Reassign: in source,
            # subheading comes before the paragraph it titles.
            # We handle by tracking separately below (second pass on raw doc is easier).
            units.append(unit)
            section = None
            continue

        if style == "Heading 1" and text.startswith("Writing"):
            writing = []
            i += 1
            while i < n:
                st, tx, _ = paras[i]
                writing.append(tx)
                i += 1
            continue

        i += 1

    # second pass for U3 section headings: locate heading text and attach to following numbered para
    all_texts = [p[1] for p in paras]
    for u in units:
        paras_u = u["reading"]["paragraphs"]
        for idx, (st, tx, _) in enumerate(paras):
            if st == "Normal" and not re.match(r'^\d+\s', tx) and idx + 1 < len(paras) \
               and paras[idx + 1][0] == "Normal" and re.match(r'^\d+\s', paras[idx + 1][1]):
                mnext = re.match(r'^(\d+)\s', paras[idx + 1][1])
                if mnext and u["id"] in ("unit1", "unit2", "unit3"):
                    # only apply if this heading sits inside this unit's reading range
                    pass
        # simpler: known subheadings from source
    return units, writing

def fix_reading_sections(units):
    doc = docx.Document(DOC)
    ps = [(p.style.name, p.text.strip(), p) for p in doc.paragraphs if p.text.strip()]
    # locate each unit reading range
    for u in units:
        # find indices
        start = end = None
        for idx, (st, tx, _) in enumerate(ps):
            if st == "Heading 1" and tx.startswith(f"Unit {u['number']} "):
                start = idx
            elif start is not None and st == "Heading 2" and tx.startswith("Language Focus"):
                end = idx; break
        pending = ""
        for st, tx, _ in ps[start:end]:
            if st == "Normal" and not re.match(r'^\d+\s', tx):
                pending = tx
            elif st == "Normal" and re.match(r'^\d+\s', tx):
                mnum = re.match(r'^(\d+)\s', tx)
                n = int(mnum.group(1))
                for para in u["reading"]["paragraphs"]:
                    if para["n"] == n:
                        para["section"] = pending if pending != u["reading"]["title"] else ""
                pending = ""

if __name__ == "__main__":
    units, writing = parse()
    fix_reading_sections(units)
    course = {
        "title": "研究生公共英语 · 理工篇期末复习",
        "subtitle": "《卓越研究生英语（理工篇）综合教程1》Unit 1–3",
        "source": "理工篇考试内容.docx",
        "units": units,
        "writing": {
            "intro": "复习范围只说明写作与 Unit 1–3 课文主题相关，未公布具体题目。以下议题依据三篇 Reading 课文归纳。",
            "themes": [
                {"id": "w1", "unit": "unit1", "title": "自动驾驶：从炒作走向现实",
                 "points": ["自动驾驶技术现状与局限（hype → incremental deployment）",
                            "安全性与监管：how safe is safe enough",
                            "应用场景：长途货运先于城市网约车",
                            "远程人工支持与公众信任"]},
                {"id": "w2", "unit": "unit2", "title": "健康与长寿：如何延长寿命",
                 "points": ["对抗疾病 vs 延缓衰老（anti-disease vs anti-aging）",
                            "再生医学、干细胞与个性化医疗",
                            "健康生活方式与全球预期寿命提升",
                            "科技、医疗与社会资源的平衡"]},
                {"id": "w3", "unit": "unit3", "title": "人工智能：中国的机遇与责任",
                 "points": ["开放科学、数据与人才优势",
                            "超大规模市场与快速产品迭代",
                            "政策支持与负责任 AI 治理",
                            "全球合作与未来挑战"]}
            ],
            "tips": [
                "先明确立场或中心论点，再按“观点—论据—例证—总结”组织段落。",
                "结合三篇课文主题词与表达，避免空泛套话。",
                "120 分钟闭卷，写作建议控制在 25–30 分钟，预留检查时间。"
            ]
        },
        "listening": {"status": "pending", "sets": []},
        "readingPractice": {"sets": []},
        "examInfo": {
            "duration": 120,
            "parts": [
                {"id": "listening", "name": "Part I 听力", "score": 20, "desc": "20 小题 × 1 分；选择、判断或填空。《新一代大学英语（发展篇）视听说教程1》Unit 1–4。"},
                {"id": "vocabulary", "name": "Part II 词汇", "score": 15, "desc": "15 小题 × 1 分；选词填空，Unit 1–3 Words and phrases + Banked cloze。答题卡须填字母。"},
                {"id": "reading", "name": "Part III 阅读", "score": 30, "desc": "3 篇课外六级难度文章，15 小题 × 2 分。"},
                {"id": "translation", "name": "Part IV 翻译", "score": 20, "desc": "A 英译中 10 分（课文原文段落）；B 中译英 10 分（Unit Test Translation）。"},
                {"id": "writing", "name": "Part V 写作", "score": 15, "desc": "与 Unit 1–3 课文主题相关。"}
            ]
        }
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(course, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote", OUT)
    for u in units:
        print(u["id"], u["title"], "| reading paras:", len(u["reading"]["paragraphs"]),
              "| wp:", len(u["wordsAndPhrases"].get("questions", [])), u["wordsAndPhrases"].get("kind"),
              "| cloze banks:", len(u["bankedCloze"].get("wordBank", [])), "blanks:", len(u["bankedCloze"].get("blanks", [])),
              "| trans:", bool(u["translation"].get("zh")))

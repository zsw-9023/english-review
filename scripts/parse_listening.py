# -*- coding: utf-8 -*-
"""Parse 英语视听说Unit1-4听力题目与答案.docx into data/listening.json.

Media files are expected in assets/audio and assets/video with normalized names
(see MEDIA_BY_SOURCE below; produced from the extracted media folder).
"""
import json, os, re, sys
from pathlib import Path
import docx

SRC = Path(r"D:/英语期末考试/英语视听说Unit1-4听力题目与答案.docx")
OUT = Path(__file__).resolve().parent.parent / "data" / "listening.json"

# ---------------------------------------------------------------------------
# Media mapping: source basename in the docx -> published relative path
# ---------------------------------------------------------------------------
MEDIA_BY_SOURCE = {
    "1-1 How to apologize - Listening and understanding-1.mp3": "assets/audio/u1-1-lu1.mp3",
    "1-1 How to apologize - Listening and understanding-2.mp3": "assets/audio/u1-1-lu2.mp3",
    "1-2 Making new friends - Listening and understanding-1.mp3": "assets/audio/u1-2-lu1.mp3",
    "1-2 Making new friends - Listening and understanding-2.mp3": "assets/audio/u1-2-lu2.mp3",
    "1-3 Family relationship.mp3": "assets/audio/u1-3.mp3",
    "2-1 Genetically modified food.mp3": "assets/audio/u2-1.mp3",
    "2-2 Truth about organic food labels.mp3": "assets/audio/u2-2.mp3",
    "2-3 Meat or not – Four types of vegetarians.mp3": "assets/audio/u2-3.mp3",
    "3-1 Technology at the Winter Olympics.mp3": "assets/audio/u3-1.mp3",
    "3-2 Epidemic of cheating in sports.mp3": "assets/audio/u3-2.mp3",
    "3-3 Sports that haven't made it into the Olympics - Listening and understanding-1.mp3": "assets/audio/u3-3-lu1.mp3",
    "3-3 Sports that haven't made it into the Olympics - Listening and understanding-2.mp3": "assets/audio/u3-3-lu2.mp3",
    "4-1 What is mass media.mp3": "assets/audio/u4-1.mp3",
    "4-2 Social media users are happier and more engaged.mp3": "assets/audio/u4-2.mp3",
    "4-3 The era of we-media.mp3": "assets/audio/u4-3.mp3",
    "1-4 My long-distance relationship story.mp4": "assets/video/u1-4.mp4",
    "1-5 Should we trust our first impression.mp4": "assets/video/u1-5.mp4",
    "2-4 How to avoid processed foods in a healthy diet.mp4": "assets/video/u2-4.mp4",
    "2-5 What's wrong with our food system.mp4": "assets/video/u2-5.mp4",
    "3-4 Free solo climbing – An extreme sport.mp4": "assets/video/u3-4.mp4",
    "3-5 How video games became a spectator sport.mp4": "assets/video/u3-5.mp4",
    "4-4 Cyberbullying.mp4": "assets/video/u4-4.mp4",
    "4-5 Dangers of oversharing.mp4": "assets/video/u4-5.mp4",
}

# Set ids for completed Listening and Speaking tasks
SET_IDS = {
    ("1-1", "Listening and understanding-1"): "u1-1-lu1",
    ("1-1", "Listening and understanding-2"): "u1-1-lu2",
    ("1-2", "Listening and understanding-1"): "u1-2-lu1",
    ("1-2", "Listening and understanding-2"): "u1-2-lu2",
    ("1-3", "Listening and understanding"): "u1-3-lu",
    ("2-1", "Listening and understanding-1"): "u2-1-lu1",
    ("2-1", "Listening and understanding-2"): "u2-1-lu2",
    ("2-2", "Listening and understanding"): "u2-2-lu",
    ("2-3", "Listening and understanding-1"): "u2-3-lu1",
    ("2-3", "Listening and understanding-2"): "u2-3-lu2",
    ("3-1", "Listening and understanding-1"): "u3-1-lu1",
    ("3-1", "Listening and understanding-2"): "u3-1-lu2",
    ("3-2", "Listening and understanding-1"): "u3-2-lu1",
    ("3-2", "Listening and understanding-2"): "u3-2-lu2",
    ("3-3", "Listening and understanding-1"): "u3-3-lu1",
    ("3-3", "Listening and understanding-2"): "u3-3-lu2",
    ("4-1", "Listening and understanding-1"): "u4-1-lu1",
    ("4-1", "Listening and understanding-2"): "u4-1-lu2",
    ("4-2", "Listening and understanding"): "u4-2-lu",
    ("4-3", "Listening and understanding-1"): "u4-3-lu1",
    ("4-3", "Listening and understanding-2"): "u4-3-lu2",
}

# ---------------------------------------------------------------------------
# Manual answer lists for fill-in tasks. Each item: (answer text as in docx, [accepted alternatives])
# Ordered by blank number 1..N.
# ---------------------------------------------------------------------------
FILL_ANSWERS = {
    "u1-1-lu2": [
        ("eating humble pie", []), ("make amends", []), ("have a word", []),
        ("looking for an argument", []), ("holding something back", []),
        ("make it up", []), ("clear the air", []), ("face the music", []),
        ("move on", []), ("old wounds", []),
    ],
    "u1-3-lu": [
        ("ran into", []), ("reply", []), ("watching for", []), ("still", []),
        ("barked at", []), ("little heart broken", []), ("harshly", []),
        ("calm", []), ("spoil", []), ("knelt", []), ("picked", []),
        ("napkin", []), ("whispered", []), ("hugged", []),
    ],
    "u2-1-lu2": [
        ("safer", []), ("tighter controls", []), ("vegetables", []), ("extinct", []),
        ("decreasing", []), ("poor countries", []), ("whole ecosystem", []),
    ],
    "u2-2-lu": [
        ("organic", []), ("less than 70%", []), ("at least 70%", []), ("95%", []),
        ("100%", []), ("the outdoors", []), ("natural", []),
        ("being kept in small cages", []), ("being raised", []),
    ],
    "u2-3-lu2": [
        ("milk, cheese, yoghurt", []),
        ("marine algae", []), ("fish oil supplements", []),
        ("eat meat occasionally or some type of animal product", ["eat meat occasionally", "some type of animal product"]),
    ],
    "u3-1-lu1": [
        ("32 billion", []), ("subtropical climate", []), ("the design of sportswear", []),
        ("equipment", []), ("snow", []),
    ],
    "u3-1-lu2": [
        ("computer modeling", []), ("techniques", []), ("beat their personal best", []),
        ("stability", []), ("cross-country skiing", []), ("tackle sharp turns", []),
        ("Snow guns", []), ("local water resources", []),
    ],
    "u3-2-lu2": [
        ("improve their performance", []), ("losing a game", []), ("meet NFL rules", []),
        ("changing places", []), ("entering the event", []), ("a banned substance", []),
        ("his hand", []), ("a fear of losing", []), ("very competitive", []),
    ],
    "u3-3-lu1": [
        ("manageable size", []), ("the history and tradition of the sport", []),
        ("drug testing procedures", []), ("wide international following", []),
    ],
    "u3-3-lu2": [
        ("ancient Egypt", []), ("100 million", []), ("demonstration sport", []),
        ("little media coverage", []), ("the 1920s", []), ("professional players", []),
        ("drug testing", []), ("1830", []), ("1864", []), ("185 countries", []),
        ("healthiest sport", []), ("1992", []),
        ("two-thirds majority of votes", ["two-thirds majority", "two thirds majority of votes", "two thirds majority"]),
    ],
    "u4-1-lu2": [
        ("a large audience", []), ("mainstream media", []), ("broadcast media", []),
        ("digital media", []), ("ready availability", []), ("population", []),
        ("regional news", []), ("national and international news", []),
        ("entertainment", []), ("key", []), ("how people think", []),
    ],
}

# Manual question stems for 1-2 Listening and understanding-1 (platform only showed options)
U12_LU1_STEMS = [
    "Why was it difficult for Ms. Madrigal to make new friends?",
    "Where did Ms. Madrigal meet Susan Hanover?",
    "When did Susan Hanover visit Ms. Madrigal's house?",
    "What is the name of the experiment on making friends?",
    "What were the subjects in the experiment supposed to do?",
    "Which of the following is the most personal question in the experiment?",
]

# 4-2 reference notes (platform answer for the open-ended tasks)
U42_NOTES = [
    {"prompt": "The negative aspects of using social media",
     "answer": "making people less sociable, self-centered, get wrapped up in texting or spilling their innermost secrets online without ever relating to others' concerns; hurting users' relationships and pushing them away from participating in the world"},
    {"prompt": "The positive aspects of using social media",
     "answer": "making people have \"higher measures of social well-being\", more trusting, have more close friends, get more support from those friends and more politically engaged; improving communication between people; bringing group members' attention to an issue; putting users in touch with old friends; reviving other long-dormant relationships; making people have more close relationships and more likely to be involved in civic and political activities, feel a sense of pride and accomplishment about their contributions."},
]

# ---------------------------------------------------------------------------
def split_lines(text):
    return [x.strip() for x in re.split(r'[\r\n]+', text) if x.strip()]

def parse_doc():
    d = docx.Document(SRC)
    unit = unit_title = section = lesson = None
    tasks = []
    task = None
    for p in d.paragraphs:
        t = p.text.strip()
        if not t:
            continue
        st = p.style.name
        if st == "Heading 1":
            m = re.match(r"Unit\s+(\d+)\s+(.*)", t)
            if m:
                unit, unit_title = int(m.group(1)), m.group(2).strip()
            task = None
        elif st == "Heading 2":
            section = t
            task = None
        elif st == "Heading 3":
            lesson = t
            task = None
        elif st == "Heading 4":
            task = {"unit": unit, "unitTitle": unit_title, "section": section,
                    "lesson": lesson, "heading": t, "lines": []}
            tasks.append(task)
        elif task is not None:
            task["lines"].extend(split_lines(t))
    return tasks

STATUS_RE = re.compile(r"平台状态：\s*(\S+)\s+媒体文件：\s*(.*)$")

def parse_status(line):
    m = STATUS_RE.search(line)
    if not m:
        return None, None
    status = m.group(1)
    rest = m.group(2).strip()
    if rest.startswith("无单独主媒体"):
        return status, None
    # filename before the full-width parenthetical, if present
    name = re.split(r"\s*（", rest)[0].strip()
    return status, name

def extract_meta(task):
    lines = task["lines"]
    status = None
    media = None
    for l in lines:
        if l.startswith("平台状态"):
            status, media = parse_status(l)
            break
    # words & tips
    words, names = [], []
    wi = next((i for i, l in enumerate(lines) if l == "Words & tips"), None)
    di = next((i for i, l in enumerate(lines) if l.startswith("Directions")), None)
    if wi is not None:
        end = di if di is not None else len(lines)
        mode = None
        for l in lines[wi + 1:end]:
            if l == "Words and expressions":
                mode = "words"; continue
            if l == "Proper names":
                mode = "names"; continue
            if " — " in l:
                term, meaning = l.split(" — ", 1)
                item = {"term": term.strip(), "meaning": meaning.strip()}
                if mode == "names":
                    names.append(item)
                else:
                    words.append(item)
    direction = ""
    if di is not None:
        direction = re.sub(r"^Directions\s*", "", lines[di]).strip()
    # transcript
    ti = next((i for i, l in enumerate(lines) if l == "听力原文：" or l.startswith("听力原文：")), None)
    transcript = ""
    if ti is not None:
        tr_lines = [l for l in lines[ti + 1:] if l and l != "Done."]
        transcript = "\n\n".join(tr_lines)
        pre = lines[:ti]
    else:
        pre = lines
    # content = lines after Directions (or after Words & tips)
    start = (di + 1) if di is not None else 0
    content = pre[start:]
    return {
        "status": status, "mediaSource": media, "direction": direction,
        "words": words, "names": names, "transcript": transcript, "content": content,
    }

MARKERS = {"答案解析", "正确答案：", "你的答案：", "小题解析："}

def normalize_choice_lines(lines):
    out = []
    for l in lines:
        m = re.match(r'^([A-F])\.\s+(\d+)\.\s*$', l)
        if m:
            out.append(m.group(1))
            out.append(m.group(2) + ".")
        else:
            out.append(l)
    return out

def parse_block_questions(content, kind="choice", manual_stems=None):
    """Parse sequential question blocks: 'N. stem' + options A-F + 答案解析/正确答案/你的答案."""
    lines = normalize_choice_lines(content)
    qs = []
    i = 0
    n = len(lines)
    while i < n:
        m = re.match(r'^(\d+)\.\s*(.*)$', lines[i])
        if not m:
            i += 1; continue
        num = int(m.group(1))
        stem = m.group(2).strip()
        i += 1
        options = []
        while i < n:
            mo = re.match(r'^([A-F])\.\s*(.*)$', lines[i])
            if not mo:
                break
            options.append((mo.group(1), mo.group(2).strip()))
            i += 1
        # find 正确答案
        answer = None
        while i < n:
            l = lines[i]
            if l == "正确答案：":
                i += 1
                ans_lines = []
                while i < n and lines[i] not in MARKERS and not lines[i].startswith("你的答案"):
                    ans_lines.append(lines[i]); i += 1
                answer = " ".join(ans_lines).strip()
                break
            if l.startswith("你的答案"):
                break
            # next numbered question means no answer found
            if re.match(r'^\d+\.', l):
                break
            i += 1
        # skip to next question: find 你的答案 then consume its answer lines lightly
        while i < n:
            l = lines[i]
            if l.startswith("你的答案"):
                i += 1
                # consume user answer lines until next numbered question (but not option lines)
                while i < n and not re.match(r'^\d+\.\s', lines[i]):
                    # user answer could be "B" / "A C E" / "A. text"? here single letters
                    if re.match(r'^[A-F](\s+[A-F])*$', lines[i]):
                        i += 1
                    else:
                        break
                break
            if re.match(r'^\d+\.\s', l):
                break
            i += 1
        if not options:
            # not a real block
            continue
        if manual_stems and num - 1 < len(manual_stems) and not stem:
            stem = manual_stems[num - 1]
        q = {"id": f"q{len(qs) + 1}", "prompt": stem, "options": [f"{l}. {t}" for l, t in options]}
        if kind == "multi":
            q["type"] = "multi"
            q["answer"] = answer.split() if answer else []
        else:
            q["type"] = "choice"
            q["answer"] = (answer or "").strip()
        qs.append(q)
    return qs

def answer_variants(text, extra):
    base = text.strip()
    alts = [base] + list(extra)
    # leading article optional
    m = re.match(r'^(the|a|an)\s+(.*)$', base, re.I)
    if m:
        alts.append(m.group(2))
    # strip leading "the" in multiword
    seen = []
    for a in alts:
        if a and a not in seen:
            seen.append(a)
    return seen

def parse_inline_fill(set_id, content):
    specs = FILL_ANSWERS[set_id]
    lines = list(content)
    # locate markers
    found = {}
    new_lines = []
    SENT = "\x01"
    for raw_line in lines:
        if raw_line in MARKERS or raw_line == "听力原文：" or raw_line.startswith("小計"):
            continue
        line = raw_line
        # protect by replacing markers in numeric order
        for idx, (ans, _alts) in enumerate(specs, start=1):
            if idx in found:
                continue
            # paren style: "1) ( ran into )"
            pat_paren = re.compile(r'(?<!\d)' + str(idx) + r'\)\s*\(\s*' + re.escape(ans).replace(r'\ ', r'\s+') + r'\s*\)')
            m = pat_paren.search(line)
            if m:
                line = line[:m.start()] + f"{SENT}{idx}{SENT}" + line[m.end():]
                found[idx] = (ans, _alts)
                continue
            pat_plain = re.compile(r'(?<!\d)' + str(idx) + r'\)\s*' + re.escape(ans).replace(r'\ ', r'\s+'))
            m = pat_plain.search(line)
            if m:
                line = line[:m.start()] + f"{SENT}{idx}{SENT}" + line[m.end():]
                found[idx] = (ans, _alts)
                continue
        new_lines.append(line)
    missing = [i for i in range(1, len(specs) + 1) if i not in found]
    if missing:
        raise RuntimeError(f"{set_id}: markers not found for {missing}")

    token_re = re.compile(r'\x01(\d+)\x01')
    questions = []
    prefix = ""
    for line in new_lines:
        if not line.strip():
            continue
        has_tok = bool(token_re.search(line))
        if not has_tok and re.match(r'^\d+\.\s+', line):
            prefix = line.strip()
            continue
        if not has_tok:
            continue
        # split line into punctuation-delimited sentences while keeping tokens
        # find sentence spans by scanning punctuation
        tok_matches = list(token_re.finditer(line))
        for tm in tok_matches:
            n = int(tm.group(1))
            # left boundary: after last [.?!] followed by whitespace before tm.start
            left = 0
            for bm in re.finditer(r'[.!?]\s+', line[:tm.start()]):
                left = bm.end()
            right = len(line)
            bm = re.search(r'[.!?](?=\s|$)', line[tm.end():])
            if bm:
                right = tm.end() + bm.end()
            sent = line[left:right].strip()
            # substitute other tokens with their answers, target with ___
            def repl(mm):
                k = int(mm.group(1))
                if k == n:
                    return "___"
                return specs[k - 1][0]
            sent = token_re.sub(repl, sent)
            sent = re.sub(r'^[•\-\u2022]\s*', '', sent).strip()
            prompt = sent
            if prefix and not re.match(r'^\d+\.\s', sent):
                prompt = prefix + " " + sent
            ans, alts = specs[n - 1]
            q = {"id": f"q{len(questions) + 1}", "type": "fill", "prompt": prompt,
                 "answers": [answer_variants(ans, alts)]}
            questions.append(q)
    if len(questions) != len(specs):
        raise RuntimeError(f"{set_id}: built {len(questions)} questions, expected {len(specs)}")
    return questions

def parse_qa_notes(content):
    """Parse 1-2 Listening and understanding-2 (short answer questions with reference answers)."""
    lines = [l for l in content if l not in ("答案解析", "正确答案：", "你的答案：", "听力原文：")]
    text = "\n".join(lines)
    blocks = re.split(r'(?=^\d+\.\s+.*\?\s*$)', text, flags=re.M)
    notes = []
    for b in blocks:
        lines_b = [x.strip() for x in b.strip().split("\n") if x.strip()]
        if not lines_b:
            continue
        m = re.match(r'^(\d+)\.\s+(.*\?)\s*$', lines_b[0])
        if not m:
            continue
        num = m.group(1)
        prompt = m.group(2).strip()
        ans = ""
        if "小题解析：" in lines_b:
            j = lines_b.index("小题解析：")
            ref_lines = []
            for l in lines_b[j + 1:]:
                l = re.sub(r'^' + num + r'\.\s*', '', l)
                ref_lines.append(l)
            ans = " ".join(ref_lines).strip()
        notes.append({"prompt": prompt, "answer": ans})
    return notes

def build_u42(content):
    """4-2: 4 study fill questions + notes."""
    qs = [
        {"id": "q1", "type": "fill", "prompt": "The study surveyed ___.",
         "answers": [["more than 2,200 American adults", "more than 2200 American adults",
                      "more than two thousand and two hundred American adults", "more than 2200 adults"]]},
        {"id": "q2", "type": "fill", "prompt": "The organization that did the survey: Pew Research Center's ___.",
         "answers": [["Internet American Life Project", "Internet & American Life Project",
                      "Internet and American Life Project"]]},
        {"id": "q3", "type": "fill", "prompt": "The lead author of the Pew Report: Keith Hampton, a ___ professor.",
         "answers": [["communications"]]},
        {"id": "q4", "type": "fill", "prompt": "The length of the report: ___.",
         "answers": [["85 pages", "eighty-five pages", "eighty five pages"]]},
    ]
    return qs

def build_u11_lu1(content):
    # matching: derive options from the seven answers
    options = {
        "A": "Lower your voice.", "B": "Give the apology.", "C": "Approach.",
        "D": "Finish on a positive.", "E": "Take the wrap.", "F": "Prepare.",
        "G": "Make eye contact.",
    }
    qs = []
    for l in content:
        m = re.match(r'^(\d+)\.\s+Step\s+(\d+)\s+—\s+([A-G])\.\s*(.*)$', l)
        if not m:
            continue
        n, step, letter = int(m.group(1)), int(m.group(2)), m.group(3)
        qs.append({
            "id": f"q{n}", "type": "choice",
            "prompt": f"Step {step}：应该匹配哪条建议？",
            "options": [f"{k}. {v}" for k, v in options.items()],
            "answer": letter,
        })
    if len(qs) != 7:
        raise RuntimeError(f"1-1 lu1: got {len(qs)} questions")
    return qs

def clean_viewing_raw(direction, content):
    lines = []
    for l in content:
        if l in MARKERS or l.startswith("平台当前") or l.startswith("以下为平台") or l.startswith("平台状态"):
            continue
        lines.append(l)
    body = "\n".join(lines).strip()
    return (direction + "\n\n" + body).strip() if direction else body

def main():
    tasks = parse_doc()
    sets = []
    stats = {"graded": 0, "ungraded": 0, "questions": 0}
    for task in tasks:
        meta = extract_meta(task)
        status, media_src = meta["status"], meta["mediaSource"]
        heading = task["heading"]
        lesson = task["lesson"]
        code = lesson.split()[0]
        lesson_title = lesson[len(code):].strip()
        dest = MEDIA_BY_SOURCE.get(media_src)
        if dest:
            media_type = "video" if dest.endswith(".mp4") else "audio"
        else:
            media_type = None

        if status == "已完成":
            sid = SET_IDS.get((code, heading))
            if not sid:
                raise RuntimeError(f"no set id for {code} {heading}")
            if sid == "u1-2-lu2":
                notes = parse_qa_notes(meta["content"])
                if len(notes) != 8:
                    raise RuntimeError(f"u1-2-lu2 expected 8 QA notes, got {len(notes)}: {notes[:1]}")
                qs = []
            elif sid == "u4-2-lu":
                qs = build_u42(meta["content"])
                notes = U42_NOTES
            elif sid == "u1-1-lu1":
                qs = build_u11_lu1(meta["content"])
                notes = []
            elif sid == "u1-2-lu1":
                qs = parse_block_questions(meta["content"], "choice", U12_LU1_STEMS)
                notes = []
            elif sid == "u2-3-lu1":
                qs = parse_block_questions(meta["content"], "multi")
                notes = []
            elif sid == "u3-2-lu1":
                # one multi-select question with unnumbered options
                opts = []
                ans = None
                for l in meta["content"]:
                    mo = re.match(r'^([A-F])\.\s*(.*)$', l)
                    if mo:
                        opts.append(f"{mo.group(1)}. {mo.group(2).strip()}")
                # answer line after 正确答案：
                for idx, l in enumerate(meta["content"]):
                    if l == "正确答案：" and idx + 1 < len(meta["content"]):
                        ans = meta["content"][idx + 1].split()
                        break
                if not opts or not ans:
                    raise RuntimeError("3-2 lu1 parse failed")
                qs = [{"id": "q1", "type": "multi",
                       "prompt": "Tick the main points mentioned in the talk.",
                       "options": opts, "answer": ans}]
                notes = []
            elif sid in FILL_ANSWERS:
                qs = parse_inline_fill(sid, meta["content"])
                notes = []
            elif code in ("2-1", "4-3") and heading.endswith("-2") or sid in ("u2-1-lu1", "u4-3-lu2"):
                qs = parse_block_questions(meta["content"], "choice")
                notes = []
            else:
                # choice / tf tasks
                qs = parse_block_questions(meta["content"], "choice")
                notes = []
                if not qs:
                    raise RuntimeError(f"no questions parsed for {sid}")

            if not qs and not notes:
                raise RuntimeError(f"empty set {sid}")
            entry = {
                "id": sid, "unit": task["unit"], "unitTitle": task["unitTitle"],
                "section": task["section"], "lesson": lesson, "heading": heading,
                "title": f"{lesson} · {heading}",
                "mediaType": media_type, "media": dest or "",
                "ungraded": False, "direction": meta["direction"],
                "questions": qs, "notes": notes,
                "words": meta["words"], "names": meta["names"],
                "transcript": meta["transcript"],
            }
            sets.append(entry)
            stats["graded"] += 1
            stats["questions"] += len(qs)

        elif "Viewing and understanding" in heading and dest:
            # ungraded viewing task: include media + original questions as study text
            raw = clean_viewing_raw(meta["direction"], meta["content"])
            lesson_code = lesson.split()[0]
            suffix = heading[-1] if heading[-1].isdigit() else "1"
            sid = f"u{task['unit']}-{lesson_code.split('-')[1]}-v{suffix}"
            # ensure unique
            existing = {s["id"] for s in sets}
            base = sid; k = 2
            while sid in existing:
                sid = f"{base}-{k}"; k += 1
            entry = {
                "id": sid, "unit": task["unit"], "unitTitle": task["unitTitle"],
                "section": task["section"], "lesson": lesson, "heading": heading,
                "title": f"{lesson} · {heading}",
                "mediaType": "video", "media": dest,
                "ungraded": True, "direction": meta["direction"],
                "questions": [], "notes": [],
                "rawStudy": raw,
                "words": meta["words"], "names": meta["names"],
                "transcript": "",
                "note": "平台显示该任务未开始，未公布标准答案；这里保留原题，观看视频后自测。",
            }
            sets.append(entry)
            stats["ungraded"] += 1
        # Thinking and speaking tasks are skipped (no media / no standard answer)

    order_units = {1: 0, 2: 1, 3: 2, 4: 3}
    sets.sort(key=lambda s: (order_units.get(s["unit"], 9), s["lesson"], s["id"]))
    result = {
        "status": "ready",
        "source": SRC.name,
        "sets": sets,
    }
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"wrote {OUT}: {len(sets)} sets ({stats['graded']} graded, {stats['ungraded']} ungraded), {stats['questions']} questions")
    for s in sets:
        print(f"  {s['id']:14s} {len(s['questions']):2d}q {s['mediaType'] or '-':5s} {'UNGRADED' if s['ungraded'] else ''} {s['title']}")

if __name__ == "__main__":
    main()

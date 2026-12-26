# -*- coding: utf-8 -*-
"""Parse 期末英语作文_两篇.docx into data/writing_samples.json."""
import json, re
from pathlib import Path
import docx

SRC = Path(r"D:/英语期末考试/期末英语作文_两篇.docx")
OUT = Path(__file__).resolve().parent.parent / "data" / "writing_samples.json"

def main():
    d = docx.Document(SRC)
    lines = [p.text.strip() for p in d.paragraphs if p.text.strip()]
    # split by 第X篇 markers
    starts = [i for i, l in enumerate(lines) if re.match(r'^第[一二三四五六七八九十]+篇\s+', l)]
    samples = []
    for k, s in enumerate(starts):
        e = starts[k + 1] if k + 1 < len(starts) else len(lines)
        b = lines[s:e]
        label = b[0]
        topic = re.sub(r'^第[一二三四五六七八九十]+篇\s+', '', label).strip()

        def idx(marker, start=0):
            for i in range(start, len(b)):
                if b[i] == marker:
                    return i
            return -1

        i_title = idx("作文题目")
        i_prompt_zh = idx("题目翻译")
        i_essay = idx("英语作文")
        i_essay_zh = idx("英语作文翻译")
        title = b[i_title + 1] if i_title >= 0 else ""
        prompt_lines = b[i_title + 2:i_prompt_zh] if i_title >= 0 and i_prompt_zh >= 0 else []
        points = [re.sub(r'^\d+\.\s*', '', l) for l in prompt_lines if re.match(r'^\d+\.\s*', l)]
        prompt = "\n".join(l for l in prompt_lines if not re.match(r'^\d+\.\s*', l)).strip()
        zh_title = b[i_prompt_zh + 1] if i_prompt_zh >= 0 else ""
        # English essay body: skip title + "Word count" line(s)
        body = []
        if i_essay >= 0 and i_essay_zh >= 0:
            for l in b[i_essay + 2:i_essay_zh]:
                if re.match(r'^Word count:', l, re.I):
                    continue
                body.append(l)
        zh_body = []
        if i_essay_zh >= 0:
            for l in b[i_essay_zh + 2:]:
                zh_body.append(l)
        samples.append({
            "id": f"sample{k + 1}",
            "label": label,
            "topic": topic,
            "title": title,
            "prompt": prompt,
            "points": points,
            "translationTitle": zh_title,
            "essay": body,
            "essayZh": zh_body,
        })
    OUT.write_text(json.dumps({"samples": samples}, ensure_ascii=False, indent=2), encoding="utf-8")
    print("wrote", OUT, "samples:", len(samples))
    for sm in samples:
        print(" ", sm["id"], "|", sm["title"], "| points", len(sm["points"]), "| en paras", len(sm["essay"]), "| zh paras", len(sm["essayZh"]))

if __name__ == "__main__":
    main()

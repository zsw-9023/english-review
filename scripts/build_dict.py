# -*- coding: utf-8 -*-
"""Build js/dict-data.js from the compact ECDICT dataset (data/ecdict.dat)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "ecdict.dat"
OUT = ROOT / "js" / "dict-data.js"

EXTRA = {
    "a": "art. 一（个）；每一（个）",
    "an": "art. 一（个）（用于元音音素前）",
    "were": "v. be 的过去式（用于复数或第二人称）",
    "self-driving": "adj. 自动驾驶的",
    "we-media": "n. 自媒体",
    "e-sports": "n. 电子竞技",
    "cyberbullying": "n. 网络欺凌",
    "cyberattack": "n. 网络攻击",
    "cyberattacks": "n. 网络攻击（复数）",
    "oversharing": "n. 过度分享",
    "ride-hailing": "n. 网约车服务",
    "non-confrontational": "adj. 非对抗性的",
    "anti-aging": "adj. 抗衰老的",
    "long-term": "adj. 长期的",
    "short-term": "adj. 短期的",
    "year-old": "adj. ……岁的",
    "non-gm": "adj. 非转基因的",
    "hyperlocal": "adj. 超本地化的",
    "onboard": "adj. 车载的；adv. 在船上/机上",
    "rollout": "n. 推出；推广",
    "latecomer": "n. 后来者",
    "latecomers": "n. 后来者（复数）",
    "subtropical": "adj. 亚热带的",
    "oxidative": "adj. 氧化的",
    "rapamycin": "n. 雷帕霉素",
    "flaxseed": "n. 亚麻籽",
    "bobsleigh": "n. 雪车；有舵雪橇",
    "bobsleighs": "n. 雪车（复数）",
    "flexitarian": "n. 弹性素食者",
    "fructose": "n. 果糖",
    "url": "abbr. 统一资源定位符（网址）",
    "omega": "n. 欧米伽（希腊字母 Ω）；omega-3 欧米伽-3",
    "ai": "abbr. 人工智能（artificial intelligence）",
    "ads": "abbr. 自动驾驶系统（automated driving systems）",
    "tcm": "abbr. 传统中医药（traditional Chinese medicine）",
    "gm": "abbr. 转基因（genetically modified）",
    "gmo": "abbr. 转基因生物（genetically modified organism）",
    "ict": "abbr. 信息和通信技术（information and communications technology）",
    "ioc": "abbr. 国际奥林匹克委员会（International Olympic Committee）",
    "nfl": "abbr. 美国国家橄榄球联盟（National Football League）",
    "bbc": "abbr. 英国广播公司（British Broadcasting Corporation）",
    "cnn": "abbr. 美国有线电视新闻网（Cable News Network）",
    "cet": "abbr. 大学英语考试（College English Test）",
    "cet-6": "abbr. 大学英语六级考试",
    "usda": "abbr. 美国农业部（United States Department of Agriculture）",
    "uic": "abbr. 伊利诺伊大学芝加哥分校（University of Illinois Chicago）",
    "tatoeba": "n. Tatoeba（例句语料库名）",
}

POS_ORDER = ["n.", "v.", "vt.", "vi.", "adj.", "a.", "adv.", "ad.", "prep.", "conj.", "pron.", "num.", "art.", "int.", "interj.", "aux.", "abbr.", "phr."]

def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    words = {}
    forms = {}
    for head, entry in data.items():
        if not isinstance(entry, list) or not entry:
            continue
        senses = entry[0] if isinstance(entry[0], list) else []
        parts = []
        for group in senses:
            if not isinstance(group, list) or len(group) < 2:
                continue
            pos = (group[0] or "").strip()
            zh = [str(x).strip() for x in (group[1] if isinstance(group[1], list) else []) if str(x).strip()]
            if not zh:
                continue
            # trim each POS list to at most 4 meanings to keep the offline file compact
            text = "；".join(zh[:4])
            parts.append(f"{pos} {text}".strip() if pos else text)
        if not parts:
            continue
        words[head.lower()] = "\n".join(parts)
        # inflected forms live in string slots from index 5 onward ("d:implemented/i:implementing")
        for slot in entry[5:]:
            if isinstance(slot, str) and ":" in slot:
                for part in slot.split("/"):
                    if ":" not in part:
                        continue
                    _, form = part.split(":", 1)
                    form = form.strip().lower()
                    if form and form not in forms:
                        forms[form] = head.lower()
    for k, v in EXTRA.items():
        words[k] = v
    for form, head in list(forms.items()):
        # a form is only useful if it is not itself a headword
        if form in words:
            forms.pop(form, None)
    payload = {"words": words, "forms": forms}
    OUT.write_text("window.EN_ZH_DICT = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"wrote {OUT}: {len(words)} headwords, {len(forms)} forms, {OUT.stat().st_size/1024:.0f} KB")

if __name__ == "__main__":
    main()

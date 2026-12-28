"""Regenerate the public post-hoc check separately from the original E evidence.

Reads only the audited tables and their supporting records. No network access.
"""
import argparse
from base64 import b64encode
import csv
from hashlib import sha256
import json
from pathlib import Path


def read_json(file):
    return json.loads(file.read_bytes())


def rows(file):
    with file.open("r", encoding="utf-8-sig", newline="") as src:
        return list(csv.DictReader(src))


def verify(value, label):
    if not value:
        raise ValueError(label)


def pack(root):
    data = root / "02_系统输出与证据"
    main = data / "00_本轮实验/02_主结果/主调查"
    supplement = data / "04_自动补查"
    if not supplement.is_dir():
        supplement = root / "04_自动补查"
    results = supplement / "结果"
    catalog = read_json(root / "03_代码与运行说明/清单.json")["data"]
    inputs = [main / "核查与署名.json", main / "完整轨迹.json", results / "补查汇总.json",
              results / "案例与回执.json", results / "阅读策略对照.csv", results / "同页后文补证.csv"]
    for path in inputs:
        if path.is_relative_to(data):
            verify(catalog[path.relative_to(data).as_posix()] == sha256(path.read_bytes()).hexdigest(),
                   "File changed " + path.name)
    base = read_json(inputs[0])
    runs = {t["id"]: t for t in read_json(inputs[1])["E"]}
    overview = read_json(inputs[2])
    case = read_json(inputs[3])
    comparison = rows(inputs[4])
    cases = {r["论文"]:r for r in rows(inputs[5])}
    i = case["paper"]
    replay = overview["replays"]
    selected = case["arms"]
    verify(len(runs) == len(base) == 44 and overview["experiment"] == "combined_audit", "cohort")
    verify(overview["human_accuracy"] is None and overview["new_api_calls"] == overview["new_api_tokens"] == 0, "scope")
    verify(overview["mode_E"] == {"requests":57,"tokens":36050}, "E costs")
    verify(set(overview["differences"]) == {i} and i == "M250511665", "scope of supplement")
    verify(set(cases) == {i,"M250401919"} and len(rows(inputs[5])) == 2, "case list")
    verify(runs[i]["read"] == selected["same"]["read"] == [i+"-01", i+"-02", i+"-03"], "original trace")
    verify(selected["tail_extra"]["read"] == runs[i]["read"]+[i+"-06"], "supplemental read")
    verify(selected["tail_extra"]["core"] == {"P":[i+"-02",i+"-06"]}, "scope of positive wording")
    verify(not selected["same"]["core"] and selected["same"]["detail"]=={"D":[i+"-02"]}, "original finding")
    verify({k for k,v in case["withdrawals"].items() if "P" not in v["core"]}=={i+"-02",i+"-06"}, "withdrawals")
    verify(case["source_check"]["section"]=="2.22" and "G" in base["M250401919"]["review"]["core"], "source")
    verify(case["source_check"]["statement_sha256"]==cases[i]["完整句摘要SHA256"], "positive sentence")
    for pid, row in cases.items():
        file = runs[pid]["source"]
        verify(row["原页链接"]==file+"#page="+row["页码"] and file.startswith("https://arxiv.org/pdf/"), "paper")
        verify(row["据此新增实际采用"]=="否" and row["书目链接"]==file+"#page="+str(base[pid]["source"]["ref_page"]), "no adoption")
    groups = ("stop","same","near","swap","original_extra","tail_extra","sequential_two","all")
    titles = ("原始停止","同窗复核","第三窗改读 05","第三窗改读 06","顺序补读 05","另补 06","顺序补读 05、06","全部候选窗")
    records = []
    for key, title, row in zip(groups, titles, comparison, strict=True):
        rec = replay[key]
        figures = [rec["windows"],rec["marker_hit"],rec["marker_used"],rec["core_papers"],
                   rec["label_counts"]["P"],rec["label_counts"]["U"]]
        verify(figures==[int(row[k]) for k in ("总读窗","显式引文命中","显式引文作核心依据","含冲突的核心篇数","正向措辞篇数","采用篇数")], "CSV totals")
        verify(rec["human_accuracy"] is None and rec["marker_n"]==69 and rec["label_counts"]["F"]==1
               and figures[-1]==3 and rec["papers"]==44, "interpretation")
        records.append([title,*figures])
    verify(records[1][1:]==[86,54,7,7,1,3] and records[5][1:]==[87,54,8,8,2,3], "report scope")
    verify(replay["stop"]["old_n"]==5 and replay["stop"]["old_hit"]==5 and replay["stop"]["old_used"]==4
           and replay["same"]["old_used"]==5, "legacy metrics")
    verify(overview["pdf_cross_check"]["matches"]=={"双侧邻文":65,"表列六个数值":4}, "marker validation")
    # These downloads contain only aggregate counts and source locations. Never mirror
    # full texts, raw model receipts, authors' private identifiers or private drafts.
    for f in inputs[4:]:
        for r in rows(f):
            for v in r.values():
                verify(not v.lstrip().startswith(("=","-","@","+")), "unsafe cell")
    out = {
        "case":i,
        "pages":{k:int(r["页码"]) for k,r in cases.items()},
        "table":records,
        "files":{f.name:b64encode(f.read_bytes()).decode("ascii") for f in inputs[4:]},
    }
    return ("window.ScholarSupplement="+json.dumps(out, ensure_ascii=False, sort_keys=True, separators=(",",":"))+";\n").encode("utf-8")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--output", type=Path)
    args=parser.parse_args()
    buf=pack(args.root)
    if args.output:
        with args.output.open("xb") as f:
            f.write(buf)
    else:
        verify(buf==Path(__file__).with_name("supplement.js").read_bytes(), "supplement.js does not match")
    print("Post-hoc check: 8 comparisons and 2 source records verified.")


if __name__=="__main__":
    main()

"""Rebuild and verify the static evidence file with an unpacked course code archive.
Only use the original, trusted package. No external API, model or PDF files required.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit


def read(p):
    return p.read_text(encoding="utf-8-sig")


def j(p):
    return json.loads(p.read_bytes())


def rows(p):
    return list(csv.DictReader(io.StringIO(read(p))))


def js(v):
    return json.dumps(v, ensure_ascii=False, separators=(",", ":"), allow_nan=False).replace(
        "<", "\\u003c"
    )


def build(top):
    if not __debug__:
        raise SystemExit("Run without -O to keep archive verification enabled")
    rr = top / "02_系统输出与证据/12_语义核查/results"
    src = top / "03_代码与运行说明/03_源码与实验"
    if not rr.is_dir() or not (src / "AGENT_LAB/corpus.py").is_file():
        raise SystemExit("Supply the unpacked directory containing the 02 and 03 directories")
    sys.dont_write_bytecode = True
    sys.path.insert(0, str(src))
    source = top / "02_系统输出与证据/11_混合智能体"
    runs = source / "runs"
    review = j(rr / "同窗复核日志.json")
    people = j(rr / "身份回查.json")
    pows = j(rr / "summary.json")
    from AGENT_LAB.corpus import dataset

    corpus = dataset()
    study = ["indexed_local", "audit_mixed"]
    mode = "ABCDE"
    limit = ["M251011919", "M250709259", "M250304554", "S210406951"]

    def short(s):
        return s.rsplit("-", 1)[-1] if s and s != "STOP" else "STOP"

    def claims(obj):
        return {k: [short(i) for i in v] for k, v in obj.items()}

    def link(s):
        u = urlsplit(s)
        assert u.scheme == "https" and not u.username and not u.password and not u.query, s
        return s

    # Validate that the archived trial is the source of every displayed menu and decision.
    per = {}
    for st in study:
        for m in mode:
            rows0 = j(runs / f"reading/{st}/{m}/运行轨迹.json")
            assert len(rows0) == 44
            for row in rows0:
                pid = row["id"]
                assert row["read"] == [t["read"] for t in row["trace"]] and row["read"][1:] + [
                    "STOP"
                ] == [t["decision"] for t in row["trace"]]
                per.setdefault(pid, {})[st + m] = row
    papers = []
    for pid, paper in corpus.items():
        r = review[pid]
        e = r["review"]
        a = per[pid]["audit_mixedE"]
        assert e["original"] == a["claims"] and e["read"] == a["read"]
        assert paper["sha256"] == a["paper_hash"] and paper["source"] == a["source"]
        people1 = people.get(pid) or {}
        paper1 = {
            "id": pid,
            "t": paper["title"],
            "work": pid[:1],
            "url": link(paper["source"]),
            "bib": paper["refpage"],
            "eligible": bool(a["eligible"]),
            "pages": {short(k): w["page"] for k, w in paper["windows"].items()},
            "hash": paper["sha256"],
            "core": claims(e["core"]),
            "extra": claims(e["descriptions"]),
            "issue": r["priority"],
            "who": people1.get("verified", []),
            "paths": [],
        }
        if people1.get("verified"):
            pr = next(f for f in people1["profiles"] if f["verified"])
            paper1["identity"] = [
                people1["step"],
                pr["person"],
                pr["role"],
                link(pr["sources"][0]["url"]),
            ]
        for st in study:
            for m in mode:
                z = per[pid][st + m]
                count = z["cost"]
                paper1["paths"].append(
                    [
                        list(map(short, z["read"])),
                        list(z["claims"]),
                        count["decisions"],
                        count["total_tokens"],
                        z["stop"],
                        z["engine"],
                    ]
                )
        papers.append(paper1)
    papers.sort(
        key=lambda r: (
            limit.index(r["id"])
            if r["id"] in limit
            else 5
            if r["core"]
            else 6
            if r["extra"]
            else 7,
            r["id"],
        )
    )
    assert (
        len(papers) == 44
        and sum(len(p["pages"]) for p in papers) == 136
        and sum("U" in p["core"] for p in papers) == 3
    )
    slices = {
        "M251011919": [
            "“Multi-Aspect Prompting and Selection” (MAPS; He et al., 2024), “Translating Step-by-Step” (SBYS; Briakou et al., 2024)",
            "For instance, MAPS (He et al., 2024) prompts the LLM to analyze",
            "We consider five modular prompting strategies: MAPS, SBYS, TEaR, Self-Refine and CompTra. As shown in Figure 4, C OTFT on traces based on MT prompting strategies outperforms IOFT.",
        ],
        "M250709259": ["competence [42, 15]", "MAPS [15]", "HDM outperforms all baselines"],
        "M250304554": [
            "He et al. (2024) proposed “Multi-Aspect Prompting and Selection” (MAPS)",
            "MAPS (He et al., 2024), TEaR (Feng et al., 2024), SBYS (Briakou et al., 2024)",
            "CompTra significantly outperforms all the strategies.",
        ],
        "S210406951": [
            "later extended with some additional citations (Chu & Wang, 2020)",
            "In contrast to prior work",
        ],
    }
    demos = {}
    for pid in limit:
        p = corpus[pid]
        log = j(runs / f"cases/audit_mixed/{pid}_E.json")
        cc = (
            p["cloud"]
            and p["license"]["url"] == "https://creativecommons.org/licenses/by/4.0/"
            and p["license"]["exact"]
        )
        demo = {
            "cc": cc,
            "steps": [],
            "cost": log["cost"]["total_tokens"],
            "bibliography": p["refpage"],
        }
        assert len(log["steps"]) == len(slices[pid])
        for i, t in enumerate(log["steps"]):
            rv = review[pid]["review"]["prefix"][i]
            assert t["window"] == rv["read"] and t["accepted"] == rv["old"]
            io0 = t["raw_model_io"][0]
            q = io0["question"]
            answer = json.loads(io0["original_answer"])
            quote = slices[pid][i]
            assert quote in t["text"], (pid, quote)
            assert io0["status"] == "ok" and q["read"][-1]["text"] == t["text"]
            a = {
                "id": short(t["window"]),
                "pg": t["page"],
                "href": link(t["source"]),
                "excerpt": quote,
                "menu": q["menu"],
                "read": [(n["read"], n["page"]) for n in q["read"]],
                "prev": q.get("previous_labels", []),
                "remaining": t["remaining"],
                "answer": answer,
                "selected": short(t["proposed"]["choice"]),
                "action": short(t["executed"]),
                "labels": claims(t["accepted"]),
                "after": claims(rv["labels"]),
                "events": t["interventions"],
                "model": io0["model"],
                "usage": io0["usage"],
                "digest": t["proposed"]["keys"][0],
            }
            # Only the pinned CC BY editions expose verbatim model input, with attribution in the UI.
            assert a["digest"] == io0["receipt"] and (
                answer["next"] == "STOP" or answer["next"] in a["menu"]
            )
            if cc:
                # These two SHA-256 hashes identify editions verified against CC BY 4.0.
                allow = {
                    "M251011919": "6100f504a475b655402db9f3f4368aa0c87caa944f4e43e9ee4a602b4f9a01f4",
                    "M250304554": "3e8f2815760f1ccbde0c0d0ce1eea371556f76e819d0ded9f2ae9540ac6efd2c",
                }
                if allow.get(pid) != p["sha256"]:
                    raise ValueError("Unapproved source edition")
                a["raw"] = {
                    "question": q,
                    "original_answer": io0["original_answer"],
                    "system": io0["system"],
                }
            demo["steps"].append(a)
        assert demo["cost"] == sum(z["usage"]["total_tokens"] for z in demo["steps"])
        demos[pid] = demo

    # Collect every same-window decision in the two displayed arms, including unchanged cases.
    changes = {}
    for row in rows(rr / "全部判断变动.csv"):
        st = row["study"]
        m = row["mode"]
        if st not in study or m not in "DE":
            continue
        p = next(x for x in papers if x["id"] == row["paper"])
        path, labels = p["paths"][study.index(st) * 5 + mode.index(m)][:2]
        assert path == list(map(short, json.loads(row["as_read"]))) and set(labels) == set(
            json.loads(row["before"])
        )
        after = claims(json.loads(row["after"]))
        desc = claims(json.loads(row["descriptions"]))
        assert all(k in path for l in (after, desc) for ids in l.values() for k in ids)
        key = st + m
        assert p["id"] not in changes.setdefault(key, {})
        changes[key][p["id"]] = [after, desc]
        if key == "audit_mixedE":
            assert p["core"] == after and p["extra"] == desc
    for st in study:
        for m in "DE":
            it = changes[st + m]
            stat = next(
                x
                for x in pows["stats"]
                if x["study"] == st and x["mode"] == m and x["variant"] == "same"
            )
            assert len(it) == 44 and sum(bool(k) for k, _ in it.values()) == stat["retained"]
            assert sum("U" in k for k, _ in it.values()) == stat["retained_use"]
    markers = []
    for row in rows(rr / "显式引文清单.csv"):
        if row["scope"] != "主关系":
            continue
        markers.append(
            [
                row["paper"],
                int(row["page"]),
                row["marker"],
                list(map(short, json.loads(row["effective"]))),
                "书目后另查"
                if row["zone"] == "post_entry"
                else "表格对齐"
                if json.loads(row["table"])
                else "行文对齐",
                *[
                    row[k] == "True"
                    for k in ["E_read", "E_original_basis", "E_same_basis", "E_any_basis"]
                ],
                int(row["offset"]),
            ]
        )
    assert len(markers) == 69 and [sum(r[i] for r in markers) for i in (5, 6, 7, 8)] == [
        52,
        5,
        7,
        16,
    ]
    opts = []
    for r in rows(runs / "selection/S4/逐篇筛选.csv"):
        opts.append(
            [
                r["work_id"],
                r["title"],
                r["year"],
                r["identity_status"],
                json.loads(r["hits"]),
                r["annual"],
                r["citations"],
                r["s2_pool_rank"],
                r["decision"],
                r["model_support"],
            ]
        )
    opts.sort(key=lambda z: (int(z[7] or 998), z[8], z[0]))
    assert len(opts) == 185
    selections = []
    for r in rows(runs / "selection/选作对照.csv"):
        selections.append(
            [
                r["策略"],
                int(r["备选数量"]),
                json.loads(r["题名"]),
                json.loads(r["明确覆盖主题"]),
                int(r["引用合计"]),
                int(r["独立请求"]),
                int(r["Token"]),
            ]
        )
    inp = j(rr / "调查输入.json")
    archive = rr / "混合智能体调研报告.html"
    source_report = read(archive)
    snapshot = {k: inp["source"][k] for k in ("utc", "statuses", "candidates", "documents")}
    snapshot["sha256"] = hashlib.sha256(archive.read_bytes()).hexdigest()
    snapshot["profile"] = link(inp["scholar"]["homepage"])
    assert snapshot["statuses"] == {
        "both": 44,
        "no_binding": 4,
        "no_supported_link": 98,
        "ref_only": 4,
        "year": 3,
    }
    assert (
        sum(snapshot["statuses"].values()) == snapshot["candidates"] == 153
        and snapshot["documents"] == 52
    )
    assert (
        sum(p["eligible"] for p in papers) == 27
        and sum("U" in p["core"] and p["eligible"] for p in papers) == 2
    )
    for p in papers:
        if p["core"]:
            assert p["id"] in source_report
    assert inp["budget"] == 3 and inp["observations"] == "audit_mixed"
    assert len([r for r in opts if r[8] == "selected"]) == 2
    assert {r[1] for r in opts if r[8] == "selected"} == set(selections[3][2])
    final = {
        "papers": papers,
        "demos": demos,
        "summary": pows,
        "branches": study,
        "markers": markers,
        "selection": selections,
        "pool": opts,
        "changes": changes,
        "snapshot": snapshot,
    }
    for i, st in enumerate(study):
        for k, m in enumerate(mode):
            items = [x["paths"][i * 5 + k] for x in papers]
            stat = next(
                x
                for x in pows["stats"]
                if x["study"] == st and x["mode"] == m and x["variant"] == "original"
            )
            assert [
                sum(len(o[0]) for o in items),
                sum(bool(o[1]) for o in items),
                sum(o[2] for o in items),
                sum(o[3] for o in items),
            ] == [stat[g] for g in ["read", "retained", "requests", "tokens"]]
    v = "window.ScholarEvidence = " + js(final) + ";\n"
    assert not re.search(
        r"(?i)\b(?:sk-|github_pat_|gh[pousr]_|AKIA)[a-z\d_-]{14}|access[_-]?token|api[_-]?key|[A-Z]:[/\\]+Users|wxid_|52[0-9]{10}\b|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}",
        v,
    )

    return v.encode("utf8")


def main():
    parser = argparse.ArgumentParser(
        description="Verify the website data against the experiment archive."
    )
    parser.add_argument("root", type=Path, help="Trusted code archive directory")
    parser.add_argument(
        "--output", type=Path, help="Write a new file instead of checking lab/evidence.js"
    )
    args = parser.parse_args()
    result = build(args.root.resolve())
    if args.output:
        with args.output.open("xb") as target:
            target.write(result)
    elif result != Path(__file__).with_name("evidence.js").read_bytes():
        raise SystemExit("Mismatch between experiment archive and website")
    print("Verified 185 candidates, 44 papers, 440 paths, 69 markers and 11 replay steps.")
    print("SHA256", hashlib.sha256(result).hexdigest())


if __name__ == "__main__":
    main()

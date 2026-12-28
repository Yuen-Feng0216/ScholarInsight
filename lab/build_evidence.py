"""Export a read-only dashboard from an extracted ScholarInsight_API package.

No HTTP requests, local models, cookies, raw PDF files or access keys are needed.
Write mode accepts a new destination only. The default compares all exported bytes.
"""

import argparse
import csv
import hashlib
import json
import re
from collections import Counter
from pathlib import Path


def load(p):
    return json.loads(p.read_bytes())


def rows(p):
    with p.open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def check(ok, why):
    if not ok:
        raise ValueError(why)


def get(d, *ks):
    return {k: d[k] for k in ks}


def dumps(x):
    return json.dumps(
        x, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    )


def sha(b):
    return hashlib.sha256(b).hexdigest()


def mark(i):
    return i.rsplit("-", 1)[-1]


def basis(q):
    return {k: list(map(mark, v)) for k, v in q.items()}


def pack(root):
    d = root / "02_系统输出与证据"
    guide = load(root / "03_代码与运行说明/清单.json")["data"]
    for k, v in guide.items():
        check(sha((d / k).read_bytes()) == v, "input digest " + k)
    src = d / "00_本轮实验"
    main = src / "02_主结果/主调查"
    diag = src / "03_消融与补查"
    sel = src / "04_代表作筛选"
    obs = load(main / "完整轨迹.json")
    allstats = load(src / "覆盖与结论.json")
    summary = allstats["run"]
    people = load(main / "核查与署名.json")
    ledger = load(d / "01_交大请求/index.json")
    docs = load(d / "11_混合智能体/inputs/windows.json")["documents"]
    s4 = load(sel / "S4/selection.json")
    scope = load(sel / "S4/scope.json")
    ids = summary["use"] + ["S210406951"]
    bydoc = {}
    calls = {}
    systems = {}
    blocked = set()
    for pid, r in people.items():
        b = r["byline"]
        q = r["row"]
        rec = r["source"]
        doc = docs[pid]
        allow = doc["license"]["allow_cloud_excerpt"]
        profiles = [
            {
                "person": y["person"],
                "role": y["role"],
                "urls": [s["url"] for s in y["sources"]],
            }
            for y in b.get("profiles", [])
            if y["verified"]
        ]
        bydoc[pid] = {
            "id": pid,
            "title": q["title"],
            "target": "maps" if pid.startswith("M") else "survey",
            "url": q["source"],
            "ref": rec["ref_page"],
            "version": rec["version"],
            "hash": rec["sha256"],
            "authors": doc["authors"],
            "license": doc["license"]["url"] if allow else None,
            "where": doc["license"].get("metadata_url"),
            "allow": allow,
            "core": basis(r["review"]["core"]),
            "more": basis(r["review"]["descriptions"]),
            "profiles": profiles,
            "lookup": b.get("trigger_phase") if b["action"] != "SKIP" else None,
            "when": b.get("step"),
            "refNum": rec["ref_number"],
            "windows": {},
            "modes": {},
        }
    for row in rows(main / "逐篇核查.csv"):
        bydoc[row["编号"]]["review_status"] = row["未决"]
    for l in rows(sel / "施引队列/windows.csv"):
        p = bydoc[l["论文"]]
        txt = l["摘录"]
        k = mark(l["编号"])
        if not p["allow"]:
            blocked.add(txt)
        p["windows"][k] = dict(
            page=int(l["正文页"]),
            kind=l["类型"],
            sha=l["正文指纹"],
            **({"text": txt} if p["allow"] else {}),
        )
    for m, group in obs.items():
        for item in group:
            pid = item["id"]
            p = bydoc[pid]
            steps = []
            for t in item["trace"]:
                z = t["proposal"]
                v = {
                    "read": mark(t["read"]),
                    "decision": mark(t["decision"]),
                    "events": t["events"],
                    "gate": t["gate"],
                    "reason": t["reason"],
                    "change": t["change"],
                    "claims": basis(t["claims"]),
                    "options": {k: mark(x) for k, x in t["options"].items()},
                }
                if z:
                    check(z["valid"] and len(z["keys"]) == 1, "primary reply")
                    key = z["keys"][0]
                    r = load(d / "01_交大请求/receipts" / (key + ".json"))
                    check(sha(dumps(r).encode()) == ledger["receipts"][key], "request")
                    check(
                        ledger["origin"]
                        == r["origin"]
                        == "https://models.sjtu.edu.cn/api/v1",
                        "origin",
                    )
                    check(
                        r["body"]["model"] == r["response"]["model"] == "deepseek-chat",
                        "model",
                    )
                    body = r["body"]
                    a = r["response"]
                    sys, user = [x["content"] for x in body["messages"]]
                    user = json.loads(user)
                    check(len(user["read"]) == t["step"], "step")
                    for j, x in enumerate(user["read"]):
                        if p["allow"]:
                            check(
                                x["text"]
                                == p["windows"][mark(item["read"][j])]["text"],
                                "read prefix",
                            )
                        else:
                            check(
                                set(x) == {"read", "page", "sentences"},
                                "unapproved text",
                            )
                    systems[r["kind"]] = sys
                    calls[key] = {
                        "system": r["kind"],
                        "user": user,
                        "answer": a["content"],
                        "usage": a["usage"],
                        "at": r["started"],
                        "limit": body["max_tokens"],
                        "temp": body["temperature"],
                        "digest": r["response_sha256"],
                    }
                    v.update(
                        key=key,
                        labels=basis(z["claims"]),
                        choice=mark(z["choice"] or "STOP"),
                        why=z["why"],
                        actual=z["observed_change"],
                        declared=z["raw"]["change"],
                        gap=z["gap"],
                    )
                steps.append(v)
            check(
                [t["decision"] for t in steps]
                == [x["read"] for x in steps[1:]] + ["STOP"],
                "execution",
            )
            p["modes"][m] = {
                "steps": steps,
                "stop": item["stop"],
                "engine": item["engine"],
                "tokens": item["cost"]["total_tokens"],
                "requests": item["cost"]["sjtu"],
            }
    for pid, r in load(diag / "关闭咨询时的规则轨迹.json")["rows"].items():
        bydoc[pid]["off"] = {
            "path": list(map(mark, r["read"])),
            "claims": basis(r["claims"]),
        }
    for r in rows(main / "显式引文.csv"):
        bydoc[r["paper"]].setdefault("marks", []).append(
            get(r, "page", "offset", "marker", "zone", "id")
        )
    check(
        len(bydoc) == 44 and sum(len(v["windows"]) for v in bydoc.values()) == 136,
        "cohort",
    )
    check(
        len(calls) == summary["requests"]["sjtu"] == 94
        and sum(c["usage"]["total_tokens"] for c in calls.values()) == 58606,
        "volume",
    )
    check(
        sum(len(m["steps"]) for p in bydoc.values() for m in p["modes"].values())
        == 445,
        "paths",
    )
    choices = []
    for i in range(1, 5):
        z = load(sel / f"S{i}/selection.json")["summary"]
        choices.append(
            {
                **get(
                    z,
                    "method",
                    "selected",
                    "summed_citations",
                    "titles",
                    "eligible_pool",
                ),
                "calls": z["cost"]["sjtu"],
                "tokens": z["cost"]["total_tokens"],
            }
        )
    scope_rows = []
    for l in rows(sel / "施引队列/检索与过滤.csv"):
        scope_rows.append(
            {
                "id": l["编号"],
                "target": "maps" if l["作品"] == "W4392616472" else "survey",
                "status": l["状态"],
                "title": l["题名"],
                "year": l["年份"],
                "doi": l["DOI"],
                # The queue's version can be the description "publisher or
                # unversioned". Prefer the link of the archived document.
                "url": bydoc[l["编号"]]["url"] if l["编号"] in bydoc else (
                    "https://arxiv.org/pdf/" + l["版本"]
                    if re.fullmatch(r"\d{4}\.\d{4,5}(?:v\d+)?", l["版本"])
                    else l["链接"]
                ),
            }
        )
    check(
        Counter(i["status"] for i in scope_rows) == Counter(scope["statuses"]),
        "retrieval",
    )
    topics = load(src / "调查输入.json")["input"]["topics"]
    marks = [
        get(v, "work", "title", "year", "site", "candidates")
        for v in scope["publisher_proof"]
    ]
    trails = s4["trail"]
    grid = allstats["robust"]
    tests = allstats["diagnostics"]
    e = allstats["community"]
    citations = {
        v["id"]: get(v, "source", "page", "title")
        for v in rows(d / "08_新增实证/证据索引.csv")
        if v["id"] in ("S1", "D1", "D9", "S3", "P1", "L1", "L2", "L3", "L9", "H1", "F1")
    }
    withdrawals = [
        {
            "name": v["案例"],
            "evidence": v["撤回编号"],
            "supported": v["原判断"],
            "without": v["撤回后"],
        }
        for v in rows(d / "09_开源与产业/撤回实验.csv")
    ]
    cdir = d / "10_社区与人工核验"
    community = load(cdir / "社区快照.json")
    catalog = load(cdir / "社区扩展/cards.json")
    more = [
        get(x, "id", "url", "category")
        for x in catalog["cards"]
        if x["origin"] == "repository"
    ]
    social = rows(cdir / "传播核查.csv")
    check(
        len(social) == 4 and len({v["原帖"] for v in social}) == 1, "X receipt mismatch"
    )
    check(
        len(withdrawals) == 5
        and len(more) == 3
        and community["space"]["state"] == "PAUSED",
        "Supplement changed",
    )
    extlinks = {
        "space": community["space"]["code"],
        "asof": community["utc"][:10],
        "sampleDate": catalog["as_of"],
        "rows": community["rows"],
        "original": social[0]["原帖"],
        "copies": [v["帖子"] for v in social],
        "more": more,
    }
    eco = {
        v["证据编号"]: {"url": v["原始链接"], "loc": v["定位"], "action": v["动作"]}
        for v in rows(d / "09_开源与产业/核查证据.csv")
    }
    cards = [
        {"id": v["仓库"], "url": v["卡片链接"], "result": v["核查结论"]}
        for v in rows(d / "10_社区与人工核验/数据卡核查.csv")
    ]
    book = load(diag / "规则与模型分工.json")
    flags = rows(diag / "外部分类器线索.csv")
    flagged = [r for r in flags if r["越过原阈值"] == "True"]
    follow_up = sorted({r["施引编号"] for r in flagged if r["该篇已认定采用"] == "False"})
    check(set(follow_up) <= set(bydoc), "follow-up papers")
    check(not any(re.search(r"\s", r["url"]) for r in scope_rows), "invalid queue URL")
    trace = load(diag / "独立定向复查.json")
    trials = trace["trials"]
    check([x["document_budget"] for x in trace["budget"]] == [1, 2, 3], "trace budgets")
    check(trace["budget"][2] == trials["完整"]["trace"], "full trace")
    payload = {
        "attribution": trace["budget"] + [trials["撤去"+k]["trace"] for k in ("S3", "P1")],
        "bylineTrials": [trials[k]["cases"] for k in ("完整", "撤去F1", "撤去L3")],
        "followUp": {"tested":len(flags), "flagged":len(flagged), "ids":follow_up},
        "model": ledger["model"],
        "cost": ledger["totals"],
        "scheduled": len(load(src / "01_完整轨迹/progress.json")),
        "entry": ids,
        "bydoc": bydoc,
        "calls": calls,
        "systems": systems,
        "summary": summary,
        "scope": scope_rows,
        "roles": book,
        "topics": topics,
        "works": trails,
        "selected": marks,
        "choices": choices,
        "coverage": grid["four"],
        "ranks": [m["works"] for m in s4["detail"]["trials"]],
        "selectionCalls": s4["summary"]["cost"],
        "pair": s4["detail"]["pair_order"][0],
        "schema": tests["schema"],
        "span": tests["raw_span"],
        "short": tests["raw_free"],
        "cues": tests["cues_span"],
        "method": load(d / "08_新增实证/scicite/metrics.json"),
        "extra": eco,
        "tests": citations,
        "cards": cards,
        "catalog": e["extension"],
        "steps": e["community"]["steps"],
        "extlinks": extlinks,
        "withdrawals": withdrawals,
        "chain": allstats["selection_plus_E"],
        "stats": [
            get(t, "study", "mode", "papers", "windows", "calls", "tokens", "use")
            for t in rows(diag / "策略与协议.csv")
            if t["study"]
            in (
                "raw_budget1",
                "raw_budget2",
                "raw_indexed",
                "raw_budget5",
                "cues_audit",
                "raw_audit",
            )
        ],
        "snapshot": scope["utc"][:10],
    }
    text = dumps(payload)
    check(not any(x in text for x in blocked if len(x) > 24), "restricted window")
    check(
        ledger["model"] == "deepseek-chat" and ledger["totals"]["sjtu"] == 737,
        "unexpected model or ledger",
    )
    check(
        not re.search(
            r"(?i)localhost|[a-zA-Z0-9_.-]+@[\w.-]+\.[a-z]{2,}|sk-[a-z0-9_-]{16,}|52\d{10}|\.env\b|github_pat_|authorization:|[a-z]:[\\/]{1,2}Users",
            text,
        ),
        "not for public release",
    )
    return (
        "window.ScholarEvidence="
        + text.replace("<", "\\u003c")
        .replace("\u2028", "\\u2028")
        .replace("\u2029", "\\u2029")
        + ";\n"
    ).encode()


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("root", type=Path)
    p.add_argument("--output", type=Path)
    a = p.parse_args()
    b = pack(a.root)
    if a.output:
        with a.output.open("xb") as f:
            f.write(b)
    else:
        check(
            Path(__file__).with_name("evidence.js").read_bytes() == b,
            "website no longer matches the supplied experiment",
        )
    print(
        "Verified 44 papers, 445 observations, 94 different reading requests.",
        len(b),
        sha(b),
    )

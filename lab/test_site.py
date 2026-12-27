"""Behavior tests for the static ScholarInsight site. No API or external network required."""

from __future__ import annotations

import csv
import io
import json
import os
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parent.parent
INDEX = SITE / "index.html"
DATA = json.loads(
    (SITE / "lab/evidence.js").read_text(encoding="utf8").split("=", 1)[1].strip().rstrip(";")
)
PAPERS = {p["id"]: p for p in DATA["papers"]}
URL = os.getenv("SCHOLAR_TEST_URL", INDEX.as_uri())
issues = []


def capture(page):
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: issues.append(str(e)[:360]))
    page.on("console", lambda evt: issues.append(evt.text[:230]) if evt.type == "error" else None)
    page.on(
        "response",
        lambda resp: issues.append((resp.url, resp.status)) if resp.status >= 400 else None,
    )

    def request(route):
        url = route.request.url
        if url.startswith(("http://127.0.0.1:", "http://localhost:", "file://", "blob:", "data:")):
            route.continue_()
        else:
            issues.append("Network access " + url[:108])
            route.abort()

    page.route("**/*", request)


def route(page, name):
    before = page.url
    page.goto(URL + "#" + name, wait_until="domcontentloaded")
    page.wait_for_function(
        "v=>location.hash==='#'+v && document.body.dataset.screen===v.split('/')[0]", arg=name
    )
    page.evaluate("()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))")
    assert page.locator('#nav a[aria-current="page"]').count() == 1, (before, name)
    assert not issues, issues


def download(page, n, tab):
    with page.expect_download() as event:
        page.locator("#export").click()
    item = event.value
    assert item.failure() is None
    data = item.path().read_bytes()
    assert data.startswith(b"\xef\xbb\xbf")
    rows = list(csv.reader(io.StringIO(data.decode("utf-8-sig"))))
    assert item.suggested_filename == "ScholarInsight_agent_" + tab + ".csv", (
        item.suggested_filename
    )
    assert len(rows) == n + 1 and all(len(row) == len(rows[0]) for row in rows)
    assert all(not re.search(r"^[=+@\-\t\r]", cell) for row in rows for cell in row)
    return rows[1:]


def path_check(page):
    runs = 0
    for pid, demo in DATA["demos"].items():
        route(page, "agent/replay/" + pid + "/1")
        expected_paper = PAPERS[pid]
        count = 0
        for k, step in enumerate(demo["steps"], 1):
            page.wait_for_function(
                "n=>document.querySelector('.al-steps [aria-current] b')?.textContent===String(n)",
                arg=k,
            )
            count += step["usage"]["total_tokens"]
            assert page.locator("#al-case").input_value() == pid
            assert page.locator(".al-kicker a").get_attribute("href") == step["href"]
            assert page.locator(".al-answer").inner_text().strip("“”") == step["answer"]["why"]
            assert page.locator(".al-paper mark").count() == 1, (pid, k)
            assert (
                step["excerpt"].replace("C OTFT", "CoTFT")
                in page.locator("blockquote").inner_text()
            )
            assert f"{count:,}" in page.locator(".al-meter").inner_text()
            assert expected_paper["t"] in page.locator(".al-citation").inner_text()
            assert (step["selected"] != step["action"]) == (
                "规则改派" in page.locator(".al-check").inner_text()
            )
            for key, sel in (("selected", ".al-suggestion"), ("action", ".al-progress")):
                assert ("停止阅读" if step[key] == "STOP" else step[key] + " 窗") in page.locator(
                    sel
                ).inner_text()
            if step["answer"]["next"] != "STOP":
                assert (
                    "候选 " + step["answer"]["next"] in page.locator(".al-suggestion").inner_text()
                )
            page.locator(".al-detail summary").press("Enter")
            block = json.loads(page.locator("pre").inner_text())
            if demo["cc"]:
                assert block == step["raw"] and "system" in block
                assert (
                    len(block["question"]["read"]) == k
                    and json.loads(block["original_answer"]) == step["answer"]
                )
            else:
                assert "raw" not in step and "question" not in block
                assert block["model_response"] == step["answer"] and not any(
                    "text" in x for x in block["read"]
                )
            page.locator(".al-detail summary").press("Space")
            assert page.locator("pre").is_hidden()
            assert page.locator(".al-note").count() == int(
                bool(expected_paper.get("identity")) and expected_paper["identity"][0] <= k
            )
            rows = download(page, len(demo["steps"]), "replay")
            assert (
                rows[k - 1][0] == pid
                and rows[k - 1][-1] == step["digest"]
                and rows[k - 1][6] == step["action"]
            )
            page.locator(".al-next").click()
            runs += 1
        page.wait_for_function(
            "()=>document.querySelector('.al-steps [aria-current] b')?.textContent==='1'"
        )
        assert count == demo["cost"]
    assert runs == 11
    page.locator("#al-case").select_option("M250709259")
    page.wait_for_function(
        "()=>document.querySelector('#al-question').textContent.includes('两个编号')"
    )
    page.locator(".al-steps a").nth(2).click()
    page.wait_for_function("()=>document.querySelector('mark')?.textContent==='all baselines'")
    page.go_back()
    page.wait_for_function("()=>document.querySelector('mark')?.textContent==='[42, 15]'")
    print(
        "PASS • 4 papers, 11 steps, original text, model privacy, requests, CSV, keyboard and history",
        flush=True,
    )


def compare_check(page):
    for b, branch in enumerate(DATA["branches"]):
        route(page, "agent/compare/M251011919/" + str(b))
        stats = [
            next(
                r
                for r in DATA["summary"]["stats"]
                if r["study"] == branch and r["mode"] == m and r["variant"] == "original"
            )
            for m in "ABCDE"
        ]
        table = page.locator(".al-comparison tbody tr")
        assert table.count() == 5
        for i, s in enumerate(stats):
            tr = table.nth(i).locator("td").all_inner_texts()
            assert tr == [
                str(s["read"]) + " 窗",
                str(s["old_seen"]) + " / 5",
                str(s["old_used"]) + " / 5",
                str(s["retained"]) + " 篇",
                str(s["requests"]),
                f"{s['tokens']:,}",
            ], tr
        page.locator("#al-deltas summary").click()
        assert page.locator("#al-deltas tbody tr").count() == [11, 5][b]
        page.locator('#al-deltas a[href^="#agent/compare/M250401919/"]').first.click()
        page.wait_for_function("()=>document.querySelector('#al-paper').value==='M250401919'")
        assert (
            page.locator(".al-reference a").first.inner_text().startswith(PAPERS["M250401919"]["t"])
        )
        page.locator("#al-paper").select_option("M250304554")
        page.wait_for_function(
            "()=>location.hash.includes('M250304554') && document.querySelector('.al-reference a')?.textContent.startsWith('Compositional Translation')"
        )
        assert [r[8] for r in download(page, 5, "compare")] == ["M250304554"] * 5
        # Check every row of both comparisons, including early stops and zero-model paths.
        mistakes = page.evaluate(
            """(b)=>{
          let bad=[];
          const old=location.href;
          for(const p of window.ScholarEvidence.papers){
            history.replaceState(null,'','#agent/compare/'+p.id+'/'+b);
            let out;
            ScholarLab.render(rows=>out=rows);
            const root=document.querySelector('#lab');
            const rows=root.querySelectorAll('.al-traces tbody tr');
            if(rows.length!==5||/undefined|NaN|\\[object Object\\]/.test(root.textContent))bad.push(p.id);
            rows.forEach((row,i)=>{
              const [seq,labels,requests,tokens]=p.paths[b*5+i];
              const links=Array.from(row.querySelectorAll('td:nth-child(2) a'),a=>a.getAttribute('href'));
              if(links.join()!==seq.map(s=>p.url+'#page='+p.pages[s]).join()||out[i+1].at(-1)!==tokens||out[i+1].at(-2)!==requests||out[i+1][8]!==p.id)bad.push([p.id,i]);
            })
          }
          history.replaceState(null,'',old);
          return bad;
        }""",
            b,
        )
        assert not mistakes, mistakes
    page.reload()
    page.locator(".al-switch a").first.click()
    page.wait_for_function(
        "()=>document.querySelector('.al-switch a[aria-current]')?.textContent==='本机主对照'"
    )
    print(
        "PASS • 440 strategy paths, 16 D/E label changes, linked papers, denominators and costs",
        flush=True,
    )


def filter_check(page):
    route(page, "agent/report")
    assert page.locator(".al-findings section").count() == 7
    assert page.locator(".al-findings .al-use").count() == 3
    summary = download(page, 7, "report")
    assert {x[0] for x in summary} == {p["id"] for p in PAPERS.values() if p["core"]}
    assert sum(x[3] == "是" and "实验采用" in x[4] for x in summary) == 2
    assert DATA["snapshot"]["sha256"] in page.locator("code").inner_text()
    route(page, "agent/papers")
    assert len(download(page, 44, "papers")) == 44

    def select_count(sel, kind, n):
        page.locator(sel).select_option(kind)
        assert page.locator("#al-count").inner_text().startswith(f"{n} /"), (
            page.url,
            kind,
            page.locator("#al-count").inner_text(),
        )

    for k, n in {
        "use": 3,
        "other": 3,
        "conflict": 1,
        "intro": 7,
        "none": 30,
        "changed": 2,
        "all": 44,
    }.items():
        select_count("#al-kind", k, n)
    page.locator("#al-eligible").check()
    assert len(download(page, 27, "papers")) == 27
    select_count("#al-kind", "use", 2)
    assert {row[0] for row in download(page, 2, "papers")} == {"M251011919", "M250709259"}
    page.locator("#al-find").fill('"><img src=no-such-image>')
    assert page.locator("#export").is_disabled() and page.locator("#lab img").count() == 0
    page.locator("#al-clear").click()
    assert page.locator("#export").is_enabled()
    page.locator("#al-find").fill("Benoît Sagot")
    assert page.locator(".al-record").count() == 1
    page.locator(".al-record summary").press("Enter")
    page.locator('.al-actions a[href^="#agent/validation"]').click()
    page.wait_for_selector("#al-markq")
    assert page.locator("#al-markq").input_value() == "M251011919"
    page.locator("#reset").click()
    page.wait_for_function(
        "()=>document.querySelector('#al-count')?.textContent.startsWith('69 /')"
    )
    for k, n in {
        "seen": 52,
        "unread": 17,
        "prior": 5,
        "same": 7,
        "added": 2,
        "any": 16,
        "table": 4,
        "post": 6,
        "all": 69,
    }.items():
        select_count("#al-mark", k, n)
    rows = download(page, 69, "validation")
    assert [sum(r[k] == "是" for r in rows) for k in (5, 6, 7, 8)] == [52, 5, 7, 16]
    page.locator("#al-markq").fill("NOT-A-PAPER-1024")
    assert page.locator("#export").is_disabled()
    page.locator("#al-clear").click()
    page.locator('#al-marktable a[href^="#agent/papers/"]').first.click()
    page.wait_for_selector("#al-find")
    assert page.locator(".al-record[open]").count() == 1
    page.locator("#reset").click()
    page.wait_for_function("()=>document.querySelector('#al-count')?.textContent==='44 / 44 篇'")
    route(page, "agent/selection")
    for i, (_, n, pair, topics, ref, calls, tokens) in enumerate(DATA["selection"]):
        page.locator(".al-chooser a").nth(i).click()
        page.wait_for_function(
            "i=>document.querySelector('.al-logic h3').textContent.startsWith('S'+String(i+1))",
            arg=i,
        )
        assert [
            t.removesuffix(" ↗") for t in page.locator(".al-work b a").all_inner_texts()
        ] == pair
        assert f"{tokens:,} Token" in page.locator(".al-logic").inner_text()
    assert len(download(page, 185, "selection")) == 185
    for k, n in {
        "not_selected": 28,
        "outside_pool": 17,
        "identifier_review": 8,
        "identity_unresolved": 130,
        "selected": 2,
    }.items():
        select_count("#al-decision", k, n)
    assert {r[0] for r in download(page, 2, "selection")} == {"W4392616472", "W3049491733"}
    page.locator("#al-pool").fill("W4392616472")
    assert page.locator("#al-pooltable tbody tr").count() == 1
    page.locator("#al-pool").fill("nothing-aaa-xxx")
    assert page.locator("#export").is_disabled()
    page.locator("#al-clear").click()
    page.keyboard.press("Control+k")
    page.locator("#query").fill("M250709259")
    page.locator("#query").press("Enter")
    page.wait_for_selector("#al-case")
    assert page.locator("#al-case").input_value() == "M250709259"
    route(page, "agent/replay/S210406951/3")
    assert page.locator(".al-steps a[aria-current] b").inner_text() == "2"
    for edge in (
        "__proto__/constructor/3",
        "replay/__proto__/99",
        "replay/%3Csvg%3E/0",
        "compare/toString/-1",
        "selection/NaN",
    ):
        route(page, "agent/" + edge)
        assert not re.search("undefined|NaN|\\[object Object\\]", page.locator("#lab").inner_text())
    print(
        "PASS • paper, citation and selection filters, empty state, reset, deep links, invalid routes, search",
        flush=True,
    )


def legacy_check(page):
    route(page, "home")
    page.locator("a.enter").click()
    page.wait_for_selector("#al-case")
    for dest in [
        "impact",
        "impact/read",
        "impact/survey",
        "impact/eval",
        "impact/case",
        "impact/trace",
        "impact/industry",
        "impact/report",
        "impact/pool",
        "impact/review",
        "select",
        "graph",
        "compare",
        "evidence",
        "stability",
        "files",
    ]:
        route(page, dest)
        assert len(page.locator("#page").inner_text()) > 35, dest
        assert page.locator(".al-history").count() == int(
            dest in ("impact/read", "impact/survey", "select", "files")
        )
        assert page.locator("#export").text_content() == "导出当前表 ↓"
    assert "规则版课程报告" in page.locator("#page").inner_text()
    page.locator('[data-ll-go="23"]').first.click()
    page.wait_for_function(
        "()=>Array.from(document.querySelectorAll('img')).some(x=>x.src.includes('p23.jpg')&&x.naturalWidth>0)"
    )
    route(page, "agent")
    assert page.locator("#impactLink").is_hidden()
    print(
        "PASS • original landing, library page 23, graph, 16 legacy destinations and return",
        flush=True,
    )


def layout_check(page):
    route(page, "agent")
    for width, height in [
        (320, 720),
        (375, 812),
        (390, 844),
        (768, 1024),
        (900, 820),
        (966, 740),
        (1024, 720),
        (1280, 720),
        (1366, 768),
        (1440, 900),
        (1920, 1080),
    ]:
        page.set_viewport_size({"width": width, "height": height})
        for k in (
            "agent",
            "agent/replay/M251011919/3",
            "agent/replay/M250709259/2",
            "agent/compare",
            "agent/papers",
            "agent/selection",
            "agent/validation",
            "agent/report",
        ):
            route(page, k)
            info = page.evaluate("""()=>{
              const rect=el=>el.getBoundingClientRect();
              const q=s=>document.querySelector(s);
              const collides=group=>{
                const arr=Array.from(document.querySelectorAll(group),rect);
                return arr.some((r,i)=>i && arr[i-1].right-r.left>1&&arr[i-1].bottom-r.top>1 && arr[i-1].top<r.bottom-1);
              };
              return { width:document.documentElement.scrollWidth,
                 overlap:collides('.al-tabs a') || (innerWidth>=966 && (collides('#nav a') || rect(q('.brand')).right>rect(q('#nav a')).left || rect(q('#nav a:last-child')).right>rect(q('.util')).left)),
                 clipped:[...document.querySelectorAll('#lab .al-category,#lab .al-title,#lab summary,#lab .al-work>span,#lab .al-next,#lab .al-suggestion,#lab .al-book,#lab .al-runline,#lab .al-steps a')].some(el=>el.clientWidth>0 && el.scrollWidth>el.clientWidth+1),
                 cta:q('.al-next')?Math.ceil(rect(q('.al-next')).bottom):0, 
                 absurd:[...document.querySelectorAll('#lab .al-category')].some(n=>rect(n).width<80)
              };
            }""")
            assert info["width"] <= width and not (
                info["overlap"] or info["clipped"] or info["absurd"]
            ), (width, k, info)
            if width >= 966:
                assert info["cta"] <= height, (width, k, info)
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator("#menu").click()
    page.locator('#nav a[href="#agent"]').click()
    page.wait_for_selector("#al-case")
    assert page.locator("#menu").get_attribute("aria-expanded") == "false"
    print("PASS • 8 screens × 11 viewport sizes, classroom buttons, compact navigation", flush=True)


def main():
    with sync_playwright() as pw:
        opts = {}
        if os.getenv("SCHOLAR_CHROME"):
            opts["executable_path"] = os.environ["SCHOLAR_CHROME"]
        browser = pw.chromium.launch(headless=True, **opts)
        page = browser.new_page(
            viewport={"width": 1440, "height": 900},
            locale="zh-CN",
            reduced_motion="reduce",
            accept_downloads=True,
        )
        capture(page)
        for f in (path_check, compare_check, filter_check, legacy_check, layout_check):
            if not os.getenv("SCHOLAR_ONLY") or f.__name__ in os.environ["SCHOLAR_ONLY"]:
                f(page)
                assert not issues, issues
        browser.close()
    print("PASS • no console, asset or external request errors")


if __name__ == "__main__":
    main()

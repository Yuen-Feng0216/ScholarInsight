"""Browser checks for the published classroom replay or a staging web server."""

import argparse
import csv
import io
import re

from playwright.sync_api import sync_playwright

DEFAULT = "https://yuen-feng0216.github.io/ScholarInsight/"
# Replaying hash changes inline also exercises every saved decision without
# waiting on the network or making any new model calls.
COVER = r"""() => {
 let n=0, calls=0, failures=[];
 const D=window.ScholarEvidence;
 for (const p of Object.values(D.bydoc)) for (const [mode,run] of Object.entries(p.modes)) {
  for(const [ix,t] of run.steps.entries()){
   n++;
   const route='#agent/replay/'+p.id+'/'+(ix+1)+'/'+mode;
   history.replaceState(null,'',route);
   dispatchEvent(new HashChangeEvent('hashchange'));
   const get=s=>document.querySelector(s);
   const out=get('#page').textContent;
   const fail=why=>failures.push([route,why]);
   if(/undefined|NaN|\[object Object\]|无法展示/.test(out))fail('content');
   if(get('#pickPaper')?.value!==p.id||get('[aria-current=step] i')?.textContent!==String(ix+1))fail('step');
   if(get('.pillsChoice a[aria-current=page]')?.textContent!==mode)fail('mode');
   if(!get('.citationSheet .slip')?.textContent.includes('窗口 '+t.read))fail('evidence');
   const next=get('.execute a')?.hash;
   if((t.decision==='STOP') !== next?.startsWith('#agent/compare/'))fail('stop');
   if(t.decision!=='STOP'&&!(next?.endsWith('/'+(ix+2)+'/'+mode)&&run.steps[ix+1].read===t.decision))fail('action');
   if(t.key){
    calls++;
    const c=D.calls[t.key];
    if(!out.includes(t.key)||!out.includes(c.answer)||!out.includes(t.why))fail('receipt');
    if(c.user.read.length!==ix+1||c.user.read.some(x=>!!x.text!==p.allow))fail('access');
   }else if(get('.deliberation .slip')?.textContent.includes('API'))fail('mode mismatch');
  }
 }
 return {n,calls,failures}
}"""


def exercise(browser, base, test_all=True):
    errors = []
    p = browser.new_page(
        viewport={"width": 1280, "height": 720},
        locale="zh-CN",
        reduced_motion="reduce",
        accept_downloads=True,
    )
    p.set_default_timeout(9000)
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.on(
        "console",
        lambda msg: errors.append(msg.text[:120]) if msg.type == "error" else None,
    )
    p.on(
        "request",
        lambda r: (
            errors.append("Unexpected inference")
            if r.method != "GET" or "models.sjtu" in r.url
            else None
        ),
    )
    response = p.goto(base + "#agent", wait_until="domcontentloaded", timeout=45000)
    assert response and response.status == 200
    p.wait_for_selector(".execute .go")
    assert "交大 API" in p.locator(".deliberation").inner_text()
    assert p.locator("#pickPaper").input_value() == "M251011919"
    for expected in ("02", "05"):
        button = p.locator(".execute .go")
        b = button.bounding_box()
        assert b["y"] + b["height"] <= 720, b
        button.click()
        p.wait_for_function(
            "s=>document.querySelector('.citationSheet .slip').innerText.includes('窗口 '+s)",
            arg=expected,
        )
        if expected == "02":
            assert "C" in p.locator(".deliberation").inner_text()
            assert "12 个可选窗口" in p.locator("#page").inner_text()
    assert "2,246" in p.locator(".count").inner_text()
    assert "比较对象不匹配" in p.locator(".ruling").inner_text()
    assert p.locator(".outcome b").inner_text() == "实验采用"
    p.locator(".pillsChoice a").nth(2).click()
    p.wait_for_selector(".pillsChoice a[aria-current=page]:has-text('C')")
    p.locator(".railSteps a").last.click()
    p.wait_for_selector(".railSteps a:last-child[aria-current=step]")
    assert "特定比较" in p.locator(".outcome b").inner_text()
    p.goto(base + "#agent/replay/M250709259/2/E")
    p.wait_for_selector(".deliberation:has-text('03 窗')")
    assert "08 窗" in p.locator(".execute").inner_text()
    p.locator(".execute .go").click()
    p.wait_for_selector(".count:has-text('2,212')")
    assert not p.locator(".citationSheet blockquote").count()
    p.keyboard.press("Control+k")
    p.locator("#query").fill("M251011919")
    p.locator("#query").press("Enter")
    p.wait_for_selector(".count:has-text('685')")
    assert not p.locator("#quick").is_visible()
    if test_all:
        result = p.evaluate(COVER)
        assert result == {"n": 445, "calls": 232, "failures": []}, str(result)[:880]
        print("All 445 observations and 232 model-backed decisions match.", flush=True)

    def visit(route):
        p.evaluate(
            """s=>{history.replaceState(null,'','#'+s);dispatchEvent(new HashChangeEvent('hashchange'))}""",
            route,
        )
        assert not re.search(
            r"undefined|NaN|无法展示|\[object Object\]",
            p.locator("#page").text_content(),
        ), route
        assert p.locator("#page").inner_text().strip(), route
        assert not p.locator("#export").is_disabled(), route

    for route in (
        "agent/selection",
        "agent/pool",
        "agent/papers",
        "agent/report",
        "agent/compare",
        "agent/validation",
        "graph/maps",
        "graph/survey",
        "impact",
        "impact/community",
        "agent/replay/__proto__/-1/x",
        "agent/replay/%zz/99/D",
    ):
        visit(route)
    visit("agent/compare")
    marker_header = "用于判断的引文标记数"
    assert p.get_by_role("columnheader", name=marker_header, exact=True).count() == 1
    with p.expect_download() as download:
        p.locator("#export").click()
    with download.value.path().open(encoding="utf-8-sig", newline="") as f:
        comparison = list(csv.DictReader(f))
    assert [int(row[marker_header]) for row in comparison] == [3, 4, 6, 4, 5]

    # A fourth window is a post-hoc check, never a primary observation.
    assert p.locator("#supplement").count() == 0
    visit("agent/report")
    assert p.locator("#supplement:not([open])").count() == 1
    visit("agent/replay/M250511665/3/E")
    p.locator(".si-fup-link").click()
    p.wait_for_selector("#supplement[open]")
    rows = p.locator("#supplement tbody tr")
    assert rows.count() == 8
    assert rows.nth(1).locator("td").all_text_contents() == ["同窗复核", "86", "54", "7", "7", "1", "3"]
    assert rows.nth(5).locator("td").all_text_contents() == ["另补 06", "87", "54", "8", "8", "2", "3"]
    assert p.locator("#supplement a[download]").count() == 2
    for filename, count in (("阅读策略对照.csv", 8), ("同页后文补证.csv", 2)):
        with p.expect_download() as download:
            p.locator(f'#supplement a[download="{filename}"]').click()
        assert download.value.suggested_filename == filename
        with download.value.path().open(encoding="utf-8-sig", newline="") as f:
            assert len(list(csv.DictReader(f))) == count
    visit("agent/papers")
    assert p.locator(".si-fup-link").count() == 2
    visit("graph/M250401919")
    assert p.locator(".si-fup-link").count() == 1
    visit("graph/M251011919")
    assert p.locator(".si-fup-link").count() == 0
    visit("agent/selection")
    # S4 sums unrounded annual citation rates before rounding the pair.
    assert p.evaluate("window.ScholarEvidence.pair.priorities[5]") == round(185 / 7 + 299 / 3, 4)
    for value, num in (("47", 47), ("30", 30)):
        p.locator("#filter").select_option(value)
        assert p.locator("#grid tbody tr").count() == num
    visit("agent/pool")
    assert p.locator("#grid tbody tr").count() == 153
    visit("agent/papers")
    for filt, num in (
        ("used", 3),
        ("pending", 30),
        ("person", 3),
        ("rule", 17),
        ("sjtu", 7),
        ("sjtu-cues", 20),
    ):
        p.locator("#filter").select_option(filt)
        assert p.locator("#grid tbody tr").count() == num, (
            filt,
            p.locator("#hitCount").inner_text(),
        )
    with p.expect_download() as d:
        p.locator("#export").click()
    table = list(
        csv.reader(io.StringIO(d.value.path().read_text(encoding="utf-8-sig")))
    )
    assert len(table) == 21 and len({len(r) for r in table}) == 1
    p.locator("#reset").click()
    assert p.locator("#grid tbody tr").count() == 44
    visit("graph/maps")
    assert p.locator(".dot").count() == 38
    p.locator(".pillsChoice a").last.click()
    p.wait_for_function("()=>document.querySelectorAll('.dot').length===6")
    visit("impact")
    heading = p.locator("article:has(#bylineResult) h3")
    findings = p.locator("#bylineResult p")
    for index, usage, identity in (
        (0, "团队在重排序实验中使用了", "刘挺参与了这项使用 MAPS 的研究"),
        (1, "团队在重排序实验中使用了", "不把采用结论与会士身份合并"),
        (2, "尚无足够的直接使用证据", "不把采用结论与会士身份合并"),
        (0, "团队在重排序实验中使用了", "刘挺参与了这项使用 MAPS 的研究"),
    ):
        p.locator(f'button[data-byline="{index}"]').click()
        assert heading.inner_text().endswith("？")
        assert usage in findings.nth(0).inner_text()
        assert identity in findings.nth(1).inner_text()
    for i in range(5):
        p.locator("#withdrawItem").select_option(str(i))
        before = p.locator("#verdict").inner_text()
        p.locator("#removeFact").click()
        assert p.locator("#verdict").inner_text() != before
        p.locator("#present").click()
        assert p.locator("#verdict").inner_text() == before
    p.set_viewport_size({"width": 390, "height": 844})
    for route in (
        "agent",
        "agent/compare",
        "agent/report",
        "agent/selection",
        "agent/papers",
        "agent/pool",
        "impact",
        "impact/community",
        "graph",
    ):
        visit(route)
        assert p.evaluate("document.documentElement.scrollWidth") <= 390, route
    p.locator("#menu").click()
    p.locator('#nav a[href="#agent"]').click()
    p.wait_for_selector(".execute")
    assert not errors, errors[:5]
    print(
        "MAPS, redirection, analysis, search, filters, CSV, graph and mobile navigation passed.",
        flush=True,
    )
    p.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default=DEFAULT)
    parser.add_argument("--chrome")
    parser.add_argument("--quick", action="store_true")
    a = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            executable_path=a.chrome,
            args=[
                "--disable-background-networking",
                "--disable-sync",
                "--no-first-run",
            ],
        )
        try:
            exercise(browser, a.url.split("#")[0], not a.quick)
        finally:
            browser.close()


if __name__ == "__main__":
    main()

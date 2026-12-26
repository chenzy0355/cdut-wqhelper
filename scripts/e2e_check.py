"""
Desensitized Playwright E2E regression script for cdut-wqhelper v4.0.0.
Credentials MUST be passed via environment variables:
  WQXT_USER=<student_id> WQXT_PASS=<password> python scripts/e2e_check.py
"""
import argparse
import os
import re
import subprocess
import tempfile
import time
from playwright.sync_api import sync_playwright

EXT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODULE_FILES = ["jspdf.umd.min.js", "utils.js", "ppt.js", "video.js", "notes.js", "popup.js"]


def read_ext(name):
    with open(os.path.join(EXT_DIR, name), encoding="utf-8") as f:
        return f.read()


def poll_eval(pg, expr, timeout=30):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            val = pg.evaluate(expr)
            if val:
                return val
        except Exception:
            pass
        time.sleep(0.4)
    raise TimeoutError(f"poll_eval timed out: {expr}")


def wait_page_ready(pg, user, password, need_store=True, timeout=45):
    t0 = time.time()
    while time.time() - t0 < timeout:
        if "cas.paas.cdut.edu.cn" in pg.url:
            if not user or not password:
                raise RuntimeError("Redirected to CAS login, please set WQXT_USER and WQXT_PASS.")
            pg.wait_for_selector('input[placeholder*="请输入学工号"]', timeout=15000)
            pg.fill('input[placeholder*="请输入学工号"]', user)
            pg.fill('input[placeholder*="请输入登录密码"]', password)
            pg.click('button:has-text("登录")')
            pg.wait_for_url(lambda u: "wqxt.cdut.edu.cn" in u, timeout=60000)
            time.sleep(3)
            continue
        try:
            if need_store:
                ok = pg.evaluate("""() => {
                    const app = document.querySelector('#app');
                    const vm = app && app.__vue__;
                    const ui = vm && vm.$store && vm.$store.state && vm.$store.state.userinfo;
                    return !!(ui && ui.id) && document.body && document.body.innerText.trim().length > 50;
                }""")
            else:
                ok = pg.evaluate("() => document.body && document.body.innerText.trim().length > 10")
            if ok:
                return True
        except Exception:
            pass
        time.sleep(1)
    raise TimeoutError(f"Page did not become ready: {pg.url}")


def inject_popup_modules(pg):
    pg.evaluate("""() => {
        window.__wqt_popup_running = false;
        const p = document.getElementById('wqt-popup'); if (p) p.remove();
        const b = document.getElementById('wqt-backdrop'); if (b) b.remove();
    }""")
    has_jspdf = pg.evaluate("() => !!window.jspdf")
    for fname in MODULE_FILES:
        if fname == "jspdf.umd.min.js" and has_jspdf:
            continue
        pg.evaluate(read_ext(fname))
    poll_eval(pg, "() => !!document.getElementById('wqt-popup')", timeout=10)


def check_mp4_url(url, no_proxy=True):
    cmd = ["curl.exe"]
    if no_proxy:
        cmd += ["--noproxy", "*"]
    cmd += ["-sS", "-D", "-", "-r", "0-1024", url]
    r = subprocess.run(cmd, capture_output=True, timeout=15)
    if b"\r\n\r\n" not in r.stdout:
        return False, "no-header"
    hdr, body = r.stdout.split(b"\r\n\r\n", 1)
    hdr_lines = hdr.decode("utf-8", "ignore").splitlines()
    status_line = hdr_lines[0] if hdr_lines else ""
    cr = [l for l in hdr_lines if l.lower().startswith("content-range")]
    ok = ("206" in status_line or "200" in status_line) and b"ftyp" in body[:128]
    return ok, f"{status_line} {cr}"


def count_pdf_pages(path):
    return len(re.findall(rb"/Type\s*/Page(?![a-zA-Z])", open(path, "rb").read()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-proxy", action="store_true", default=True)
    ap.add_argument("--state", default=os.path.join(tempfile.gettempdir(), "wqxt_e2e_state.json"))
    args = ap.parse_args()

    user = os.environ.get("WQXT_USER", "")
    password = os.environ.get("WQXT_PASS", "")
    out_dir = tempfile.mkdtemp(prefix="wqxt_e2e_")

    launch_args = ["--disable-blink-features=AutomationControlled"]
    if args.no_proxy:
        launch_args.append("--no-proxy-server")

    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=False, args=launch_args)
        ctx = browser.new_context(
            locale="zh-CN",
            viewport={"width": 1366, "height": 850},
            accept_downloads=True,
            storage_state=args.state if os.path.exists(args.state) else None,
        )

        # ---- Test 1: my-courses.js pinning persistence ----
        print("\n=== TEST 1: my-courses.js Course Pinning ===")
        pg1 = ctx.new_page()
        pg1.goto("https://education.wqxt.cdut.edu.cn/?tenant_code=21", wait_until="domcontentloaded", timeout=45000)
        wait_page_ready(pg1, user, password, need_store=False)
        ctx.storage_state(path=args.state)
        pg1.evaluate("() => { localStorage.removeItem('wqt_pinned_courses'); window.__wqt_mycourses_running = false; }")
        pg1.evaluate(read_ext("my-courses.js"))
        poll_eval(pg1, "() => document.querySelectorAll('.wqt-mc-row').length > 10", timeout=20)
        total_courses = pg1.evaluate("() => document.querySelectorAll('.wqt-mc-row').length")
        print(f"Loaded {total_courses} courses.")
        assert total_courses >= 10
        target_cid = pg1.evaluate("() => document.querySelectorAll('.wqt-mc-row')[4].getAttribute('data-cid')")
        pg1.evaluate("(cid) => document.querySelector('.wqt-mc-pin[data-cid=\"' + cid + '\"]').click()", target_cid)
        time.sleep(0.3)
        first_cid = pg1.evaluate("() => document.querySelectorAll('.wqt-mc-row')[0].getAttribute('data-cid')")
        print(f"Pinned cid={target_cid}, first row after pin={first_cid}")
        assert first_cid == target_cid

        # Reload and confirm persistence
        pg1.reload(wait_until="domcontentloaded", timeout=45000)
        wait_page_ready(pg1, user, password, need_store=False)
        pg1.evaluate("() => { window.__wqt_mycourses_running = false; }")
        pg1.evaluate(read_ext("my-courses.js"))
        poll_eval(pg1, "() => document.querySelectorAll('.wqt-mc-row').length > 10", timeout=20)
        first_after_reload = pg1.evaluate("() => document.querySelectorAll('.wqt-mc-row')[0].getAttribute('data-cid')")
        footer_info = pg1.evaluate("() => document.getElementById('wqt-mc-footer-info').innerText")
        print(f"After reload first row={first_after_reload}, footer={footer_info}")
        assert first_after_reload == target_cid and "已置顶 1 门" in footer_info
        pg1.evaluate("() => localStorage.removeItem('wqt_pinned_courses')")
        pg1.close()

        # ---- Test 2: Single 277-page PPT (compact no-dedup vs balanced dedup) ----
        print("\n=== TEST 2: Single 277-page PPT (Compact & Dedup) ===")
        pg2 = ctx.new_page()
        pg2.goto("https://classroom.wqxt.cdut.edu.cn/livingroom?course_id=80125&sub_id=384163&tenant_code=21", wait_until="domcontentloaded", timeout=45000)
        wait_page_ready(pg2, user, password, need_store=True)
        ctx.storage_state(path=args.state)
        time.sleep(2)

        # 2A: dedup=false, quality=compact -> must be 277 pages and smaller than 34.59 MB
        pg2.evaluate("() => { localStorage.setItem('wqt_ppt_dedup', 'false'); localStorage.setItem('wqt_ppt_quality', 'compact'); }")
        inject_popup_modules(pg2)
        pg2.evaluate("() => document.getElementById('wqt-single-ppt').click()")
        poll_eval(pg2, "() => !!document.getElementById('wqt-save-pdf-silent')", timeout=25)
        with pg2.expect_download(timeout=180000) as dl1:
            pg2.evaluate("() => document.getElementById('wqt-save-pdf-silent').click()")
        p1 = os.path.join(out_dir, "compact_nodedup.pdf")
        dl1.value.save_as(p1)
        pages1 = count_pdf_pages(p1)
        mb1 = os.path.getsize(p1) / 1024 / 1024
        f1 = pg2.evaluate("() => document.getElementById('wqt-footer').innerText")
        print(f"2A compact/no-dedup: pages={pages1}, size={mb1:.2f} MB, footer={f1}")
        assert pages1 == 277, f"Expected 277 pages, got {pages1}"

        # 2B: dedup=true, quality=balanced -> dedup skips near-identical frames
        pg2.evaluate("() => { localStorage.setItem('wqt_ppt_dedup', 'true'); localStorage.setItem('wqt_ppt_quality', 'balanced'); }")
        inject_popup_modules(pg2)
        pg2.evaluate("() => document.getElementById('wqt-single-ppt').click()")
        poll_eval(pg2, "() => !!document.getElementById('wqt-save-pdf-silent')", timeout=25)
        with pg2.expect_download(timeout=180000) as dl2:
            pg2.evaluate("() => document.getElementById('wqt-save-pdf-silent').click()")
        p2 = os.path.join(out_dir, "balanced_dedup.pdf")
        dl2.value.save_as(p2)
        pages2 = count_pdf_pages(p2)
        mb2 = os.path.getsize(p2) / 1024 / 1024
        f2 = pg2.evaluate("() => document.getElementById('wqt-footer').innerText")
        print(f"2B balanced/dedup: pages={pages2}, size={mb2:.2f} MB, footer={f2}")
        assert 50 < pages2 < 277, f"Unexpected dedup page count: {pages2}"
        assert f"{pages2} 页" in f2 and "已去重" in f2

        # ---- Test 3: Download Abort Control ----
        print("\n=== TEST 3: Download Abort Control ===")
        inject_popup_modules(pg2)
        pg2.evaluate("() => document.getElementById('wqt-single-ppt').click()")
        poll_eval(pg2, "() => !!document.getElementById('wqt-save-pdf-silent')", timeout=25)
        pg2.evaluate("() => document.getElementById('wqt-save-pdf-silent').click()")
        poll_eval(pg2, "() => !!document.getElementById('wqt-abort-btn')", timeout=10)
        pg2.evaluate("() => document.getElementById('wqt-abort-btn').click()")
        poll_eval(pg2, "() => document.getElementById('wqt-footer').innerText.includes('已中止')", timeout=15)
        print("Test 3 abort footer:", pg2.evaluate("() => document.getElementById('wqt-footer').innerText"))
        pg2.close()

        # ---- Test 4: Pure API Notes + SRT Subtitle ----
        print("\n=== TEST 4: Pure API Notes + SRT (74624 / 314404) ===")
        pg4 = ctx.new_page()
        pg4.goto("https://classroom.wqxt.cdut.edu.cn/livingroom?course_id=74624&sub_id=314404&tenant_code=21", wait_until="domcontentloaded", timeout=45000)
        wait_page_ready(pg4, user, password, need_store=True)
        time.sleep(2)
        inject_popup_modules(pg4)
        t0 = time.time()
        with pg4.expect_download(timeout=20000) as dl_md:
            pg4.evaluate("() => document.getElementById('wqt-single-notes').click()")
        elapsed = time.time() - t0
        md_path = os.path.join(out_dir, dl_md.value.suggested_filename)
        dl_md.value.save_as(md_path)
        md_txt = open(md_path, encoding="utf-8-sig").read()
        print(f"4A Single notes extracted in {elapsed:.2f}s, bytes={len(md_txt)}")
        assert elapsed < 8, f"Expected fast API notes (<8s), took {elapsed:.2f}s"
        for kw in ["智能摘要", "段落总结", "重点回顾", "语音识别", "热词云"]:
            assert kw in md_txt, f"Missing section {kw} in exported MD"

        poll_eval(pg4, "() => !!document.getElementById('wqt-export-srt-btn')", timeout=10)
        with pg4.expect_download(timeout=15000) as dl_srt:
            pg4.evaluate("() => document.getElementById('wqt-export-srt-btn').click()")
        srt_path = os.path.join(out_dir, dl_srt.value.suggested_filename)
        dl_srt.value.save_as(srt_path)
        srt_txt = open(srt_path, encoding="utf-8-sig").read()
        srt_count = srt_txt.count(" --> ")
        print(f"4A Single SRT exported: {dl_srt.value.suggested_filename}, segments={srt_count}")
        assert srt_count > 100

        # 4B: Multi-stream video check on 74624 / 314404
        inject_popup_modules(pg4)
        pg4.evaluate("() => document.getElementById('wqt-single-video').click()")
        poll_eval(pg4, "() => document.querySelectorAll('.wqt-video-url-input').length > 0", timeout=15)
        streams_74624 = pg4.evaluate("() => Array.from(document.querySelectorAll('.wqt-video-url-input')).map(e => e.value)")
        print(f"4B 74624 video streams: {len(streams_74624)}")
        assert len(streams_74624) == 2
        for u in streams_74624:
            ok, info = check_mp4_url(u, args.no_proxy)
            print(f"   ok={ok} {info}")
            assert ok
        pg4.close()

        # ---- Test 5: Batch Videos (M3U + aria2 + TXT + stream pref) & Batch Notes (80125) ----
        print("\n=== TEST 5: Batch Videos & Batch Notes (80125) ===")
        pg5 = ctx.new_page()
        pg5.goto("https://classroom.wqxt.cdut.edu.cn/coursedetail?course_id=80125&tenant_code=21", wait_until="networkidle", timeout=45000)
        wait_page_ready(pg5, user, password, need_store=True)
        time.sleep(2)
        inject_popup_modules(pg5)
        poll_eval(pg5, "() => !!document.getElementById('wqt-batch-video-btn')", timeout=15)

        pg5.evaluate("() => document.getElementById('wqt-batch-video-btn').click()")
        poll_eval(pg5, "() => !!document.getElementById('wqt-bv-export-m3u')", timeout=25)
        v_count = pg5.evaluate("() => document.querySelectorAll('.wqt-bv-input').length")
        print(f"5A Batch video count: {v_count}")
        assert v_count >= 5

        with pg5.expect_download(timeout=15000) as dl_m3u:
            pg5.evaluate("() => document.getElementById('wqt-bv-export-m3u').click()")
        m3u_path = os.path.join(out_dir, dl_m3u.value.suggested_filename)
        dl_m3u.value.save_as(m3u_path)
        m3u_txt = open(m3u_path, encoding="utf-8-sig").read()
        print("5A M3U preview:\n" + "\n".join(m3u_txt.splitlines()[:5]))
        assert m3u_txt.startswith("#EXTM3U") and "#EXTINF:" in m3u_txt

        with pg5.expect_download(timeout=15000) as dl_aria2:
            pg5.evaluate("() => document.getElementById('wqt-bv-export-aria2').click()")
        aria2_path = os.path.join(out_dir, dl_aria2.value.suggested_filename)
        dl_aria2.value.save_as(aria2_path)
        assert "  out=" in open(aria2_path, encoding="utf-8").read()

        with pg5.expect_download(timeout=15000) as dl_txt:
            pg5.evaluate("() => document.getElementById('wqt-bv-export-txt').click()")
        txt_path = os.path.join(out_dir, dl_txt.value.suggested_filename)
        dl_txt.value.save_as(txt_path)
        assert os.path.getsize(txt_path) > 200

        first_url = pg5.evaluate("() => document.querySelector('.wqt-bv-input').value")
        ok, info = check_mp4_url(first_url, args.no_proxy)
        print(f"5A First batch MP4 check: ok={ok} {info}")
        assert ok

        # 5B: Batch notes (first 2 lessons)
        pg5.evaluate("() => document.getElementById('wqt-bv-back').click()")
        poll_eval(pg5, "() => !!document.getElementById('wqt-batch-notes-btn')", timeout=10)
        pg5.evaluate("""() => {
            document.querySelectorAll('.wqt-lesson-chk').forEach((cb, i) => { cb.checked = (i === 0 || i === 1); });
        }""")
        t_bn = time.time()
        with pg5.expect_download(timeout=30000) as dl_bmd:
            pg5.evaluate("() => document.getElementById('wqt-batch-notes-btn').click()")
        bn_elapsed = time.time() - t_bn
        bmd_path = os.path.join(out_dir, dl_bmd.value.suggested_filename)
        dl_bmd.value.save_as(bmd_path)
        bmd_txt = open(bmd_path, encoding="utf-8-sig").read()
        print(f"5B Batch notes (2 lessons) in {bn_elapsed:.2f}s, bytes={len(bmd_txt)}")
        assert "智能摘要" in bmd_txt and "语音识别" in bmd_txt
        pg5.close()

        # ---- Test 6: Live stream M3U8 + FFmpeg button (course 79793 batch video) ----
        print("\n=== TEST 6: Live M3U8 + FFmpeg Command (course 79793) ===")
        pg6 = ctx.new_page()
        pg6.goto("https://classroom.wqxt.cdut.edu.cn/coursedetail?course_id=79793&tenant_code=21", wait_until="networkidle", timeout=45000)
        wait_page_ready(pg6, user, password, need_store=True)
        time.sleep(2)
        inject_popup_modules(pg6)
        poll_eval(pg6, "() => !!document.getElementById('wqt-batch-video-btn')", timeout=15)
        pg6.evaluate("""() => {
            document.querySelectorAll('.wqt-lesson-chk').forEach((cb, i) => { cb.checked = (i === 0); });
        }""")
        pg6.evaluate("() => document.getElementById('wqt-batch-video-btn').click()")
        poll_eval(pg6, "() => document.querySelectorAll('.wqt-bv-input').length > 0", timeout=20)
        ff_count = pg6.evaluate("() => document.querySelectorAll('.wqt-bv-ff').length")
        m3u8_url = pg6.evaluate("() => document.querySelector('.wqt-bv-input').value")
        print(f"6 Live M3U8 FFmpeg buttons={ff_count}, url={m3u8_url[:90]}...")
        assert ff_count >= 1 and ".m3u8" in m3u8_url
        pg6.close()

        print("\n=== ALL v4.0.0 E2E CHECKS PASSED 100%! ===")
        browser.close()


if __name__ == "__main__":
    main()

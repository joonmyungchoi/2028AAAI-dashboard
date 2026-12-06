// Exp 05 파일 브라우저 탭 — 프로필 폴더 트리를 열어 파일 원본과 메타데이터(날짜·위치·근거 문항)·Gold 텍스트 앞부분을 보여 준다 (데이터 data/exp05_browser.json · 원본 raw/)
async function render_exp05_browser() {
  const el = document.getElementById("exp05_browser");
  const B = await HC.load("exp05_browser");
  if (!B) return HC.missing(el, "exp05_browser");
  HC.css("hc-b-style", `
    .hc-tree{max-height:680px;overflow:auto;font-family:var(--mono);font-size:.8rem;line-height:1.6;padding-right:.3rem}
    .hc-tree details{margin-left:.9rem}
    .hc-tree > details{margin-left:0}
    .hc-tree summary{cursor:pointer;color:var(--text);font-weight:600;word-break:break-all}
    .hc-tree summary span{color:var(--muted);font-weight:400}
    .hc-tree .hc-f{display:block;width:100%;text-align:left;background:none;border:none;border-radius:6px;color:var(--muted);
      font:inherit;padding:.05rem .4rem .05rem 1.5rem;cursor:pointer;word-break:break-all}
    .hc-tree .hc-f i{display:inline-block;width:.55rem;height:.55rem;border-radius:2px;margin-right:.4rem;vertical-align:-.02rem}
    .hc-tree .hc-f:hover{color:var(--text);background:var(--surface-2)}
    .hc-tree .hc-f.sel{color:var(--text);background:var(--surface-2);outline:1px solid var(--acc)}
    .hc-kv{display:grid;grid-template-columns:auto 1fr;gap:.25rem .9rem;font-size:.84rem;margin:0 0 .8rem}
    .hc-kv dt{color:var(--muted);font-size:.78rem}
    .hc-kv dd{margin:0;font-family:var(--mono);word-break:break-all}
    .hc-bpre{white-space:pre-wrap;word-break:break-word;font-family:var(--mono);font-size:.76rem;line-height:1.5;max-height:420px;overflow:auto;
      background:var(--bg-2);border:1px solid var(--line);border-radius:8px;padding:.6rem .7rem;margin:.2rem 0 .6rem}`);
  let scope = "fullset";
  el.innerHTML = `
    <div class="controls">
      <label>범위</label>${HC.seg("hcb-scope", [["fullset", "풀셋"], ["subset", "서브셋"]], scope)}
      <label for="hcb_prof">프로필</label><select id="hcb_prof">${HC.opts([["all", "전체"], ...HC.PROFILES.map((p) => [p, p])], "Adam")}</select>
      <label for="hcb_mod">모달리티</label><select id="hcb_mod">${HC.opts([["all", "전체"], ...HC.MOD_ORDER.map((m) => [m, m])], "all")}</select>
      <span class="hc-pair"><label for="hcb_cx">조건</label><select id="hcb_cx" class="hc-cx"></select></span></div>
    <div class="controls">
      <label for="hcb_find">찾기</label><input id="hcb_find" class="hc-find" type="search" placeholder="파일 이름·경로의 낱말" autocomplete="off">
      <span class="hc-cnt" id="hcb_n"></span></div>
    <div class="grid-2">
      <div class="panel"><h3>폴더</h3><p class="sub">원본 폴더 그대로. 괄호 = 그 폴더 아래 파일 수 · 색 = 모달리티.</p><div id="hcb_tree" class="hc-tree"></div></div>
      <div class="panel"><h3>파일 정보</h3><p class="sub">원본은 받은 파일 그대로 · 메타데이터는 Gold file_info · 내용은 Gold 요약(없으면 파싱 텍스트) 앞 ${HC.nf(B.head_chars)}자.</p><div id="hcb_info"></div></div>
    </div>
    ${HC.prov(B, "data/exp05_browser.json", "_research/site/export_exp05_data.py")}`;
  const $ = (s) => el.querySelector(s);
  let files = [], cur = -1;   // files = 고른 범위·프로필의 파일(f.p = 프로필 — «전체»면 세 프로필을 잇는다)
  const fbtn = (f, i, label) => `<button type="button" class="hc-f${i === cur ? " sel" : ""}" data-i="${i}"><i style="background:${HC.MOD_COLOR[HC.modGroup(f.modality)]}"></i>${esc(label)}</button>`;
  const label = (f) => ($("#hcb_prof").value === "all" ? `${f.p}/${f.path}` : f.path);   // «전체»면 프로필 폴더가 맨 위에 온다
  // 왼쪽 목록 — 찾는 낱말·모달리티·조건이 없으면 폴더 트리, 하나라도 있으면 그에 맞는 파일 전부의 평평한 목록(개수 = 파일 구성의 막대·표 값)
  const list = () => {
    const n = $("#hcb_find").value.trim().toLowerCase(), mod = $("#hcb_mod").value, [k, v] = HC.cut($("#hcb_cx").value, ":");
    if (n || mod !== "all" || k) {
      const hit = files.map((f, i) => [f, i]).filter(([f]) => (!n || f.path.toLowerCase().includes(n))
        && (mod === "all" || HC.modGroup(f.modality) === mod) && (!k || HC.FX[k].ok(f, v)));
      $("#hcb_tree").innerHTML = hit.length ? hit.map(([f, i]) => fbtn(f, i, label(f))).join("")
        : `<div class="loading">${n ? `${mod !== "all" || k ? "고른 조건에서 " : ""}이름·경로에 «${esc(n)}» 가 든 파일이 없다.` : "고른 조건에 맞는 파일이 없다."}</div>`;
      $("#hcb_n").textContent = `일치 ${HC.nf(hit.length)} / 파일 ${HC.nf(files.length)}개`;
      return;
    }
    const root = { dirs: {}, files: [] };
    files.forEach((f, i) => {
      const parts = label(f).split("/");
      let n = root;
      parts.slice(0, -1).forEach((p) => { n = n.dirs[p] || (n.dirs[p] = { dirs: {}, files: [] }); });
      n.files.push(i);
    });
    const total = (n) => n.files.length + Object.values(n.dirs).reduce((a, d) => a + total(d), 0);
    let nDir = 0;
    const html = (n) => Object.keys(n.dirs).sort((a, b) => a.localeCompare(b)).map((name) => {
      nDir += 1;
      const d = n.dirs[name];
      return `<details><summary>${esc(name)} <span>(${HC.nf(total(d))})</span></summary>${html(d)}</details>`;
    }).join("") + n.files.map((i) => {
      const f = files[i];
      return fbtn(f, i, f.path.split("/").pop());
    }).join("");
    $("#hcb_tree").innerHTML = html(root) || `<div class="loading">파일 없음</div>`;
    $("#hcb_n").textContent = `파일 ${HC.nf(files.length)}개 · 폴더 ${HC.nf(nDir)}개`;
  };
  // «조건» 칸 — 지금 범위·프로필의 파일에 있는 값만 싣는다(확장자·라벨은 많은 순 · 월은 시간순, 날짜 없음은 끝). cx = 남길 조건
  const fillCx = (cx) => {
    const c = {};
    files.forEach((f) => { c[`${f.ext}/${f.modality}`] = (c[`${f.ext}/${f.modality}`] || 0) + 1; });
    const months = [...new Set(files.map((f) => HC.monthOf(f.created)))].sort((a, b) => (a === "") - (b === "") || a.localeCompare(b));
    $("#hcb_cx").innerHTML = HC.cxOpts(HC.FX, [["ext", Object.keys(c).sort((a, b) => c[b] - c[a] || a.localeCompare(b))], ["month", months], ["cited", ["1", "0"]]], cx);
  };
  // 프로필 «전체»·모달리티·조건은 hcfx 에 남긴다 — 링크 복사·새로 고침으로 같은 목록이 열린다(고른 파일 하나는 hcf). 기본 상태면 지운다
  const syncX = () => {
    const p = $("#hcb_prof").value, mod = $("#hcb_mod").value, cx = $("#hcb_cx").value;
    HC.qset("hcfx", p === "all" || mod !== "all" || cx ? `${p}:${scope}:${mod}:${cx}` : null);
  };
  const build = (cx = $("#hcb_cx").value) => {
    const p = $("#hcb_prof").value;
    files = (p === "all" ? HC.PROFILES : [p]).flatMap((q) => (B.files[`${q}_${scope}`] || []).map((f) => ({ ...f, p: q })));
    cur = -1;
    HC.qset("hcf", null);   // 범위·프로필이 바뀌면 고른 파일도 풀린다 — URL 에 이전 파일이 남지 않게
    fillCx(cx);
    list();
    syncX();
    $("#hcb_info").innerHTML = `<div class="loading">왼쪽에서 파일을 고른다.</div>`;
  };
  const info = (i) => {
    const f = files[i];
    const rows = [...($("#hcb_prof").value === "all" ? [["프로필", f.p]] : []), ["경로", f.path], ["모달리티", f.modality], ["확장자", f.ext],
      ["크기", f.bytes >= 2 ** 20 ? `${fmt(f.bytes / 2 ** 20, 2)} MB` : `${fmt(f.bytes / 2 ** 10, 1)} KB`],
      ["생성", f.created || "—"], ["수정", f.modified || "—"], ["위치", f.location || "—"],
      ["위도·경도", f.lat != null && f.lon != null ? `${f.lat}, ${f.lon}` : "—"],
      ["근거로 쓰는 문항", f.q.length ? f.q.map((id) => HC.linkTo("g_hc_samples", "hcq", `${f.p}:${scope}:${id}`, `#${esc(id)}`, "문항 샘플에서 열기", "hcqx")).join(" ") : "없음", true]];
    const url = HC.rawUrl(B.raw_base[`${f.p}_${scope}`], f.path);
    $("#hcb_info").innerHTML = `
      ${HC.media(url, f.ext, { vc: f.vc, ac: f.ac, tc: f.tc })}
      <dl class="hc-kv">${rows.map(([k, v, html]) => `<dt>${k}</dt><dd>${html ? v : esc(v)}</dd>`).join("")}</dl>
      <div class="hc-meta" style="color:var(--muted);font-size:.78rem">Gold 내용 앞부분</div>
      <div class="hc-bpre">${f.gold ? esc(f.head) || "(빈 텍스트)" : "Gold 없음"}</div>`;
  };
  // 파일 하나를 고른다 — 트리면 그 폴더들을 펼쳐 보이게 하고, 고른 파일을 URL 에 남긴다(링크 복사·새로 고침으로 같은 파일이 열린다)
  const select = (i, reveal) => {
    cur = i;
    el.querySelectorAll("button.hc-f.sel").forEach((x) => x.classList.remove("sel"));
    const b = $(`#hcb_tree button.hc-f[data-i="${i}"]`);
    if (b) {
      b.classList.add("sel");
      if (reveal) { for (let d = b.closest("details"); d; d = d.parentElement.closest("details")) d.open = true; b.scrollIntoView({ block: "nearest" }); }
    }
    info(i);
    HC.qset("hcf", `${files[i].p}:${scope}:${files[i].path}`);
  };
  // 딥링크(hcf = 프로필:범위:원본 상대 경로)로 온 파일을 연다 — 모달리티·조건·찾기는 푼다
  const apply = (v) => {
    const q = HC.qparse(v);
    if (!q || !B.files[`${q.profile}_${q.scope}`]) return false;
    scope = q.scope; HC.pickSeg(el, "hcb-scope", scope);
    $("#hcb_prof").value = q.profile; $("#hcb_mod").value = "all"; $("#hcb_find").value = "";
    build("");
    const i = files.findIndex((f) => f.path === q.rest);
    if (i < 0) return false;
    select(i, true);
    return true;
  };
  // 목록 딥링크(hcfx = 프로필|all:범위:모달리티|all:조건) — 파일 구성의 막대·표 수가 보낸 목록을 연다. keep = 같이 온 hcf(프로필:경로 · 같은 범위일 때)
  const applyX = (v, keep = null) => {
    const q = HC.qparse(v);
    if (!q || !(q.profile === "all" || HC.PROFILES.includes(q.profile)) || !HC.SCOPE_NAME[q.scope]) return false;
    const [mod, cx] = HC.cut(q.rest, ":");
    scope = q.scope; HC.pickSeg(el, "hcb-scope", scope);
    $("#hcb_prof").value = q.profile;
    $("#hcb_mod").value = HC.MOD_ORDER.includes(mod) ? mod : "all";
    $("#hcb_find").value = "";
    build(HC.FX[HC.cut(cx, ":")[0]] ? cx : "");   // 모르는 조건은 버린다
    const i = keep ? files.findIndex((f) => `${f.p}:${f.path}` === keep) : -1;
    if (i >= 0) select(i, true);
    return true;
  };
  $("#hcb_tree").addEventListener("click", (e) => {
    const b = e.target.closest("button.hc-f"); if (!b) return;
    select(+b.dataset.i, false);
  });
  HC.wireSeg(el, "hcb-scope", (v) => { scope = v; build(); });
  $("#hcb_prof").addEventListener("change", () => build());
  $("#hcb_mod").addEventListener("change", () => { list(); syncX(); });
  $("#hcb_cx").addEventListener("change", () => { list(); syncX(); });
  $("#hcb_find").addEventListener("input", list);
  window.addEventListener("hc-state", (e) => {
    if (e.detail.k === "hcf") apply(e.detail.v);
    else if (e.detail.k === "hcfx") applyX(e.detail.v);
  });
  const X = HC.qparse(HC.qget("hcfx")), K = HC.qparse(HC.qget("hcf"));
  if (!applyX(HC.qget("hcfx"), X && K && K.scope === X.scope ? `${K.profile}:${K.rest}` : null) && !apply(HC.qget("hcf"))) build();
}

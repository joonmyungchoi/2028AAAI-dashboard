// VFIG-4B 파이프라인 탭 — 입력 그림 크기가 이미지 토큰·생성 길이로 어떻게 이어지는지, 출력 SVG 가 어떤 요소로 그려지는지 데모 8장으로 따라간다 (데이터 data/vfig_model.json · 파일 demo/vfig/)
const VFP_DRAW = "rect,circle,ellipse,line,polyline,polygon,path,text,image,use";
const VFP_TAG = [   // 요소 종류 — 색·순서 고정(분석 탭과 같게)
  { k: "rect", c: PALETTE.blue }, { k: "text", c: PALETTE.acc }, { k: "line", c: PALETTE.good }, { k: "path", c: PALETTE.violet },
  { k: "polygon", c: PALETTE.acc2 }, { k: "circle", c: "#7a90c0" }, { k: "그 밖", c: PALETTE.faint }];

async function render_vfig_pipe() {
  const el = document.getElementById("vfig_pipe");
  const d = await getJSON("data/vfig_model.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_model.json 없음 — _hub/envs/ir4rl/bin/python -I _research/site/export_vfig_model.py</div>`; return; }
  const R = d.rows, st = d.settings, g = st.patch * st.merge;
  const span = (k) => { const v = R.map((r) => r[k]).filter((x) => x != null); return `${Math.min(...v).toLocaleString()}–${Math.max(...v).toLocaleString()}`; };
  const box = (n, t, body) => `<div style="flex:1 1 160px;min-width:160px;border:1px solid var(--line);border-radius:8px;padding:.55rem .65rem">
      <div style="font-size:.72rem;color:var(--muted);font-weight:700">${n}</div><div style="font-weight:700;margin:.15rem 0 .3rem">${t}</div>
      <div style="font-size:.78rem;line-height:1.5">${body}</div></div>`;
  const arrow = `<div aria-hidden="true" style="align-self:center;color:var(--muted)">→</div>`;
  const flow = [
    box("① 입력", "원본 그림(크기 그대로)", `과학 도표 · 이 8장은 ${span("w")} × ${span("h")} px`),
    box("② 프로세서", "Qwen3-VL 동적 해상도", `가로·세로를 ${g}px 배수로 맞춘 뒤 ${st.patch}px 패치 → 2×2 병합 → 이미지 토큰 = (가로/${g})×(세로/${g}) · 이 8장 ${span("image_tokens")}개 · 지시문 «${esc(st.prompt)}»`),
    box("③ 생성", "XML SVG 를 글자 토큰으로", `일반 어휘 토큰으로 &lt;svg&gt; 코드를 그대로 씀 · ${esc(st.decoding)} · 최대 ${st.max_new_tokens.toLocaleString()} · 이 8장 ${span("new_tokens")}토큰`),
    box("④ 추출", "응답 → SVG", `응답에서 &lt;svg … &lt;/svg&gt; 구간만 남김(infer_vfig.py extract_svg)`),
    box("⑤ 렌더", "SVG → 그림", `이 화면은 브라우저가 그린다(지표는 cairosvg)`),
  ].join(arrow);
  el.innerHTML = `
    <div class="panel"><h3>단계 흐름</h3>
      <p class="sub">VFIG-4B(XunmeiLiu/VFIG-4B · Qwen3-VL-4B 바탕 · SFT+RL)가 그림 한 장을 SVG 로 바꾸는 단계. 이미지 토큰 수는 실제 프로세서로 쟀다(${esc(d.src.processor)}).</p>
      <div style="display:flex;flex-wrap:wrap;gap:.45rem;align-items:stretch">${flow}</div></div>
    <div class="panel"><h3>입력 크기 → 이미지 토큰 → 출력 길이</h3>
      <p class="sub">데모 8장(VFIG-Bench ${d.pool}장에서 random.Random(${d.seed}) 로 고름). 생성 토큰·초는 로그인 노드 A100 추론 기록(${esc(d.src.demo)}).</p>
      <div id="vfp_tbl"></div><div id="vfp_sc" class="chart chart-md"></div></div>
    <div class="panel"><h3>샘플 하나 따라가기</h3>
      <p class="sub">출력 SVG 의 그리는 요소(${VFP_DRAW.split(",").length}종)를 코드에 나온 순서대로 k 개까지만 보인다 — 모델이 어떤 순서로 그림을 쌓는지 본다.</p>
      <div style="display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin-bottom:.5rem">
        <label class="sub">그림 <select id="vfp_sel">${R.map((r) => `<option value="${r.i}">그림 ${r.i + 1} · ${r.w}×${r.h}</option>`).join("")}</select></label>
        <span class="sub" id="vfp_meta"></span></div>
      <div id="vfp_body"></div></div>`;

  sortableTable("vfp_tbl", [
    { k: "i", t: "그림", fmt: (v) => v + 1, cls: "" }, { k: "wh", t: "입력 크기", cls: "" }, { k: "rs", t: "맞춘 크기", cls: "" },
    { k: "image_tokens", t: "이미지 토큰" }, { k: "prompt_tokens", t: "프롬프트 토큰" },
    { k: "new_tokens", t: "생성 토큰", fmt: (v) => (v == null ? "—" : v.toLocaleString()) }, { k: "sec", t: "초", fmt: (v) => fmt(v, 0) },
    { k: "hit", t: "8,192 도달", cls: "" }, { k: "nel", t: "그리는 요소 수" }],
    R.map((r) => ({ ...r, wh: `${r.w}×${r.h}`, rs: `${r.resized[0]}×${r.resized[1]}`, hit: r.hit_max ? "예" : "아니오",
      nel: Object.values(r.elements || {}).reduce((a, b) => a + b, 0) })), "i", true);
  plot("vfp_sc", [{ type: "scatter", mode: "markers+text", x: R.map((r) => r.image_tokens), y: R.map((r) => r.new_tokens),
    text: R.map((r) => `그림 ${r.i + 1}`), textposition: "top center", marker: { size: 9, color: PALETTE.acc },
    hovertemplate: "이미지 토큰 %{x} · 생성 토큰 %{y}<extra>%{text}</extra>" }],
    { xaxis: { title: "이미지 토큰 수(입력 크기)" }, yaxis: { title: "생성 토큰 수(출력 길이)" }, showlegend: false });

  const $ = (id) => document.getElementById(id);
  const q = new URLSearchParams(location.search).get("vfp");
  if (q != null && R.find((r) => String(r.i) === q)) $("vfp_sel").value = q;
  async function show() {
    const r = R.find((x) => String(x.i) === $("vfp_sel").value);
    const u = new URL(location.href); u.searchParams.set("vfp", r.i); history.replaceState(null, "", u);
    $("vfp_meta").textContent = `이미지 토큰 ${r.image_tokens} · 생성 ${r.new_tokens == null ? "—" : r.new_tokens.toLocaleString()}토큰 · ${fmt(r.sec, 0)}초${r.hit_max ? " · 최대 길이 도달" : ""}`;
    const img = "width:100%;background:#fff;border-radius:6px;display:block";
    $("vfp_body").innerHTML = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;align-items:start">
        <div><p class="sub">① 입력</p><img src="${r.orig}" alt="입력" style="${img}"></div>
        <div><p class="sub">⑤ 출력 — 요소 <b id="vfp_k"></b></p><div id="vfp_r" style="background:#fff;border-radius:6px"></div>
          <input type="range" id="vfp_s" min="0" style="width:100%" aria-label="그릴 요소 수"><p class="sub" id="vfp_last"></p></div></div>
      <p class="sub" style="margin-top:.5rem">요소 구성 — <span id="vfp_comp"></span></p>
      <details><summary class="sub">③ 출력 SVG 코드</summary><pre id="vfp_code" style="max-height:320px;overflow:auto;font-size:11px;white-space:pre-wrap;word-break:break-all;margin:.3rem 0"></pre></details>`;
    if (!r.svg) { $("vfp_r").innerHTML = `<div class="loading">SVG 없음</div>`; return; }
    let txt; try { txt = await (await fetch(r.svg, { cache: "no-store" })).text(); } catch (e) { $("vfp_r").innerHTML = `<div class="loading">불러오기 실패</div>`; return; }
    $("vfp_code").textContent = txt;
    const doc = new DOMParser().parseFromString(txt, "image/svg+xml"), svg = doc.documentElement;
    if (svg.nodeName !== "svg") { $("vfp_r").innerHTML = `<div class="loading">SVG 파싱 실패</div>`; return; }
    svg.setAttribute("width", "100%"); svg.removeAttribute("height");
    const live = document.importNode(svg, true); $("vfp_r").appendChild(live);
    const els = [...live.querySelectorAll(VFP_DRAW)];
    const cnt = {}; els.forEach((e) => { const k = VFP_TAG.find((t) => t.k === e.tagName) ? e.tagName : "그 밖"; cnt[k] = (cnt[k] || 0) + 1; });
    $("vfp_comp").innerHTML = VFP_TAG.filter((t) => cnt[t.k]).map((t) => `<span style="white-space:nowrap"><span style="display:inline-block;width:.8em;height:.8em;background:${t.c};border-radius:2px;vertical-align:-.1em"></span> ${t.k} ${cnt[t.k]}</span>`).join(" · ");
    const s = $("vfp_s"); s.max = els.length; s.value = els.length;
    const draw = () => {
      const k = +s.value; els.forEach((e, j) => (e.style.display = j < k ? "" : "none"));
      $("vfp_k").textContent = `${k} / ${els.length}`;
      const e = els[k - 1]; $("vfp_last").textContent = e ? `마지막으로 그린 요소: <${e.tagName}>${e.tagName === "text" ? " «" + (e.textContent || "").slice(0, 40) + "»" : ""}` : "";
    };
    s.oninput = draw; draw();
  }
  $("vfp_sel").onchange = show; show();
}

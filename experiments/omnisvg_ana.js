// OmniSVG-4B 모델 분석 탭 — MMSVGBench 300장에서 유형·생성 길이별로 어디서 잘 맞추고 어디서 못 맞추는지 항목 단위로 본다 (데이터 data/omnisvg_ana.json · 파일 bench/mmsvg/)
const OSA_M = [   // 지표 — ↑ 클수록 좋음 · ↓ 작을수록 좋음 (모두 ×100)
  { k: "DINO", t: "DINO ↑", up: true }, { k: "LPIPS", t: "LPIPS ↓", up: false }, { k: "MSE", t: "MSE ↓", up: false },
  { k: "SSIM", t: "SSIM ↑", up: true }, { k: "CLIP", t: "CLIP ↑", up: true }];
const OSA_TYPE = [{ k: "icon", c: PALETTE.blue }, { k: "illustration", c: PALETTE.acc }];
const OSA_FIN = { stop: "끝까지 생성", length: "2,048 잘림" };

async function render_omnisvg_ana() {
  const el = document.getElementById("omnisvg_ana");
  const d = await getJSON("data/omnisvg_ana.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/omnisvg_ana.json 없음 — _hub/envs/ir4rl/bin/python -I _research/site/export_exp09_omnisvg.py</div>`; return; }
  const defs = `지표 정의(모두 ×100) — DINO: dinov2-base 특징(패치 평균) 코사인 · CLIP: ViT-B/32 이미지 대 이미지 코사인 · LPIPS: AlexNet 지각 거리 · MSE: 픽셀 평균제곱오차 · SSIM: 구조 유사도. 정답 이미지와 출력 렌더를 흰 배경 RGB [0,1] 로 같은 크기에서 비교(OmniSVG metrics 코드와 같은 계산). Tokens: 출력 SVG 를 XML 로 풀어 Qwen2.5-VL-3B 토크나이저로 센 길이.`;
  el.innerHTML = `
    <div class="panel"><h3>개요 — 유형별 평균</h3>
      <p class="sub">MMSVGBench image2svg 300장(icon 150 · illustration 150) · OmniSVG1.1_4B · 생성 설정은 파이프라인 탭 ④. 시드 2개로 두 번 생성했다. 기준 행은 논문 표 1 «OmniSVG-4B (SFT)».</p>
      <div id="osa_sum"></div><p class="note">${defs}</p></div>
    <div class="panel"><h3>어디서 잘하고 어디서 못하나 — 유형 × 생성 끝</h3>
      <p class="sub">항목별 지표 분포를 유형과 «생성이 EOS 로 끝났나 / 2,048 토큰에서 잘렸나»로 나눴다. 상자를 누르면 아래 목록이 그 조건으로 걸러진다.</p>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap;margin-bottom:.3rem">
        <label class="sub">지표 <select id="osa_m">${OSA_M.map((m) => `<option value="${m.k}">${m.t}</option>`).join("")}</select></label>
        <label class="sub">시드 <select id="osa_seed"><option value="s0">0</option><option value="s1">1</option></select></label></div>
      <div id="osa_box" class="chart chart-md"></div><div id="osa_cnt"></div></div>
    <div class="panel"><h3>생성 길이와 품질</h3>
      <p class="sub">x = 생성한 OmniSVG 토큰 수(상한 2,048), y = 위에서 고른 지표. 점을 누르면 아래 세부 보기가 열린다.</p>
      <div id="osa_sc" class="chart chart-md"></div></div>
    <div class="panel" id="osa_listp"><h3>항목 목록</h3>
      <p class="sub">id 를 누르면 정답 · 출력(시드 0·1) 그림과 지표가 열린다. 열 머리를 누르면 정렬된다.</p>
      <div style="display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin-bottom:.4rem">
        <label class="sub">유형 <select id="osa_ft"><option value="">전체</option><option>icon</option><option>illustration</option></select></label>
        <label class="sub">생성 끝 <select id="osa_ff"><option value="">전체</option><option value="stop">${OSA_FIN.stop}</option><option value="length">${OSA_FIN.length}</option></select></label>
        <label class="sub">id 찾기 <input id="osa_q" size="12" placeholder="앞 몇 글자"></label>
        <span class="sub" id="osa_ln"></span></div>
      <div id="osa_detail"></div><div id="osa_list"></div>
      <p class="note">원천 — ${esc(d.src.runs.join(" · "))} (metrics_per_item.csv · gen.jsonl) · 데이터 ${esc(d.src.data)} · 모델 ${esc(d.src.model)} · 생성 ${esc(d.src.generated)} · ${esc(d.src.script)}</p></div>`;
  const $ = (id) => document.getElementById(id);

  // 개요 표 — 값만(차이 열 없음)
  const sumRows = [];
  for (const ty of ["illustration", "icon"]) {
    const nCut = (s) => d.items.filter((r) => r.type === ty && r[s].finish === "length").length;
    sumRows.push({ who: `${ty} · 논문 표 1`, ...d.paper[ty], n: "—", cut: "—" });
    for (const s of ["s0", "s1"]) {
      const m = d.summary[s][ty];
      sumRows.push({ who: `${ty} · 시드 ${s.slice(1)}`, ...m, n: m.n, cut: nCut(s) });
    }
  }
  sortableTable("osa_sum", [{ k: "who", t: "유형 · 출처", cls: "" }, ...OSA_M.map((m) => ({ k: m.k, t: m.t, fmt: (v) => fmt(v, 2) })),
    { k: "Tokens", t: "Tokens ↓", fmt: (v) => (v == null ? "—" : Math.round(v).toLocaleString()) },
    { k: "n", t: "n" }, { k: "cut", t: "2,048 잘림 수" }], sumRows, "who", true);

  const filt = { t: "", f: "" };
  function drawCharts() {
    const mk = $("osa_m").value, s = $("osa_seed").value;
    const traces = [], cnt = [];
    for (const ty of OSA_TYPE) for (const f of ["stop", "length"]) {
      const v = d.items.filter((r) => r.type === ty.k && r[s].finish === f).map((r) => r[s][mk]).filter((x) => x != null);
      cnt.push({ grp: `${ty.k} · ${OSA_FIN[f]}`, n: v.length });
      traces.push({ type: "box", y: v, name: `${ty.k}<br>${OSA_FIN[f]} (n=${v.length})`, marker: { color: ty.c }, boxpoints: "all", jitter: 0.4, pointpos: 0,
        line: { width: 1.2 }, fillcolor: f === "length" ? "rgba(0,0,0,0)" : undefined, customdata: v.map(() => [ty.k, f]), hovertemplate: `%{y:.2f}<extra></extra>` });
    }
    plot("osa_box", traces, { showlegend: false, yaxis: { title: `${OSA_M.find((m) => m.k === mk).t} (×100)` }, margin: { l: 60, r: 10, t: 10, b: 70 } });
    $("osa_box").on && $("osa_box").removeAllListeners && $("osa_box").removeAllListeners("plotly_click");
    $("osa_box").on("plotly_click", (e) => { const cd = e.points[0].data.customdata[0]; setFilter(cd[0], cd[1]); });
    sortableTable("osa_cnt", [{ k: "grp", t: "유형 · 생성 끝", cls: "" }, { k: "n", t: "항목 수(n)" }], cnt, "grp", true);
    const sc = OSA_TYPE.map((ty) => {
      const R = d.items.filter((r) => r.type === ty.k && r[s][mk] != null);
      return { type: "scatter", mode: "markers", name: ty.k, x: R.map((r) => r[s].n_tok), y: R.map((r) => r[s][mk]),
        marker: { color: ty.c, size: 7, symbol: R.map((r) => (r[s].finish === "length" ? "x" : "circle")), opacity: 0.8 },
        customdata: R.map((r) => r.id), hovertemplate: `%{customdata}<br>토큰 %{x} · %{y:.2f}<extra>${ty.k}</extra>` };
    });
    plot("osa_sc", sc, { xaxis: { title: "생성 OmniSVG 토큰 수 (× = 2,048 잘림)" }, yaxis: { title: `${mk} (×100)` }, legend: { y: -0.3 } });
    $("osa_sc").removeAllListeners && $("osa_sc").removeAllListeners("plotly_click");
    $("osa_sc").on("plotly_click", (e) => openDetail(e.points[0].customdata));
    drawList();
  }
  function setFilter(t, f) { $("osa_ft").value = t; $("osa_ff").value = f; drawList(); $("osa_listp").scrollIntoView({ behavior: "smooth" }); }
  function drawList() {
    const s = $("osa_seed").value, t = $("osa_ft").value, f = $("osa_ff").value, q = $("osa_q").value.trim();
    const R = d.items.filter((r) => (!t || r.type === t) && (!f || r[s].finish === f) && (!q || r.id.startsWith(q)))
      .map((r) => ({ id: r.id, type: r.type, finish: r[s].finish, n_tok: r[s].n_tok, n_paths: r[s].n_paths, ...Object.fromEntries(OSA_M.map((m) => [m.k, r[s][m.k]])) }));
    $("osa_ln").textContent = `${R.length} / ${d.items.length}개 · 시드 ${s.slice(1)}`;
    if (!R.length) { $("osa_list").innerHTML = `<div class="loading">조건에 맞는 항목이 없다 — 거르기를 바꾼다</div>`; return; }
    sortableTable("osa_list", [
      { k: "id", t: "id", cls: "", fmt: (v) => `<a href="#" data-osa="${v}">${v.slice(0, 12)}</a>` }, { k: "type", t: "유형", cls: "" },
      { k: "finish", t: "생성 끝", cls: "", fmt: (v) => OSA_FIN[v] || v }, { k: "n_tok", t: "토큰" }, { k: "n_paths", t: "경로" },
      ...OSA_M.map((m) => ({ k: m.k, t: m.t, fmt: (v) => fmt(v, 2) }))], R, "DINO", true);
  }
  function openDetail(id) {
    const r = d.items.find((x) => x.id === id); if (!r) return;
    const u = new URL(location.href); u.searchParams.set("osa", id); history.replaceState(null, "", u);
    const img = "width:100%;background:#fff;border-radius:6px;display:block";
    const mrow = (s) => OSA_M.map((m) => `${m.k} ${fmt(r[s][m.k], 2)}`).join(" · ");
    $("osa_detail").innerHTML = `<div class="panel" style="border-color:${PALETTE.acc}"><h3>${r.type} · ${id}</h3>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
        <div><p class="sub">정답(원본)</p><img src="bench/mmsvg/in/${id}.png" alt="정답" style="${img}"></div>
        ${["s0", "s1"].map((s) => `<div><p class="sub">출력 시드 ${s.slice(1)} — ${r[s].n_tok}토큰 · ${OSA_FIN[r[s].finish] || r[s].finish} · 경로 ${r[s].n_paths}</p>
          ${r[s].valid ? `<img src="bench/mmsvg/svg_${s}/${id}.svg" alt="출력" style="${img}">` : `<div class="loading">SVG 없음</div>`}
          <p class="sub">${mrow(s)}</p></div>`).join("")}</div>
      <p class="sub"><a href="?osv=${id}#g_pipe_omnisvg">파이프라인 탭에서 토큰·경로 단위로 보기 →</a> · <a href="#" id="osa_close">닫기</a></p></div>`;
    $("osa_close").onclick = (e) => { e.preventDefault(); $("osa_detail").innerHTML = ""; };
    $("osa_listp").scrollIntoView({ behavior: "smooth" });
  }
  $("osa_list").addEventListener("click", (e) => { const a = e.target.closest("a[data-osa]"); if (a) { e.preventDefault(); openDetail(a.dataset.osa); } });
  $("osa_m").onchange = drawCharts; $("osa_seed").onchange = drawCharts;
  ["osa_ft", "osa_ff"].forEach((k) => ($(k).onchange = drawList)); $("osa_q").oninput = drawList;
  drawCharts();
  const q0 = new URLSearchParams(location.search).get("osa"); if (q0) openDetail(q0);
}

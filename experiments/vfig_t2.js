// VFIG 표 2 지표 탭 — SSIM·LPIPS·ViSim·판정 점수가 무엇을 재는지, 수치마다 정답과 출력이 어떻게 다른지 샘플로 보인다 (data/vfig_t2.json = mlvgpu13 397장 · 없으면 data/vfig_t2_demo.json = 데모 8장)
const VT2_M = [
  { k: "ssim", t: "SSIM ↑", up: true, lv: [0.6, 0.7, 0.8, 0.9, 0.95], tol: 0.02,
    d: "픽셀 구조 유사도 — 작은 창마다 밝기·대비·구조(픽셀 간 상관)가 얼마나 같은지의 평균. RGB uint8 · data_range 255. 흰 배경이 넓은 도표는 배경만 맞아도 높게 나온다." },
  { k: "lpips", t: "LPIPS ↓", up: false, lv: [0.1, 0.2, 0.3, 0.4, 0.5], tol: 0.02,
    d: "지각 거리 — AlexNet 중간 특징 지도의 차이(사람 지각에 맞춰 학습한 가중치). 0 = 같음. 선 굵기·위치 어긋남에 민감하다." },
  { k: "visim", t: "ViSim ↑", up: true, lv: [0.85, 0.90, 0.93, 0.96, 0.99], tol: 0.01,
    d: "의미 유사도 — DINO(CLS)·CLIP·SigLIP 이미지 임베딩 코사인의 평균. 무엇이 그려졌는지(내용)를 보고, 정확한 위치·글자에는 둔하다." },
];
const VT2_AX = [{ k: "presence", t: "Presence — 요소가 다 있나" }, { k: "layout", t: "Layout — 배치·간격·정렬" },
  { k: "connectivity", t: "Connectivity — 화살표·선이 맞는 곳을 잇나" }, { k: "details", t: "Details — 글자·화살촉·점선" }];
const VT2_PROMPT = `System Role: You are a meticulous visual quality auditor for scientific diagrams.
Task: Compare the Candidate (Generated Image) against the Ground Truth (Reference Image).
Focus ONLY on visual fidelity. Do not evaluate the underlying code.
Scoring Components [0.0 to 1.0]:
1. Presence: Are all visual elements (labels, boxes, shapes, text) present?
2. Layout: Is the placement, spacing, and alignment accurate relative to the reference?
3. Connectivity: Do arrows and lines connect the correct source/target elements?
4. Text & Details: Is the text legible and correct? Are small details (arrowheads, dashed lines) preserved?
Output exactly in this JSON format:
{"presence": float, "layout": float, "connectivity": float, "details": float, "reasoning": "string"}`;

async function render_vfig_t2() {
  const el = document.getElementById("vfig_t2");
  // ⚠️ serve_nocache.py 는 404 응답 뒤 연결을 닫지 않아 요청이 열린 채 남는다(2026-11-30 실측 — 헤드리스 networkidle 이 영영 안 옴).
  //    397장 파일은 아직 없을 수 있으니 3초 안에 못 받으면 끊고 데모로 간다.
  const tryJSON = async (url, ms) => {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), ms);
    try { const r = await fetch(url, { cache: "no-store", signal: ac.signal }); if (!r.ok) { ac.abort(); return null; } return await r.json(); }
    catch (e) { return null; } finally { clearTimeout(tm); }
  };
  const d = (await tryJSON("data/vfig_t2.json?t=" + Date.now(), 3000)) || (await getJSON("data/vfig_t2_demo.json?t=" + Date.now()));
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_t2.json·vfig_t2_demo.json 없음 — _hub/envs/ir4rl/bin/python -I _research/site/export_vfig_t2_demo.py</div>`; return; }
  const ok = d.items.filter((r) => r.render_ok), small = ok.length < 40, hasJ = d.items.some((r) => r.judge);
  // paper 형식이 두 가지 — mlvgpu13 판 {ssim: 77.6, …}(×100) · 로그인 노드 판 {"VFIG-4B": {ssim: 0.776, …}}(0~1). 화면은 ×100 으로 통일한다.
  const p0 = (d.paper || {})["VFIG-4B"], pp = p0 ? Object.fromEntries(Object.entries(p0).map(([k, v]) => [k, +(v * 100).toFixed(1)])) : d.paper || {};
  const img = "width:100%;background:#fff;border-radius:6px;display:block";
  el.innerHTML = `
    <div class="panel"><h3>표본</h3>
      <p class="sub">${d.demo ? `<b>예비 — 데모 8장</b>(VFIG-Bench ${d.pool}장에서 고정 시드로 고른 VFIG-4B 출력). 397장 자료(_research/02_vfig_reproduce/scripts/vfig_t2_local.py)가 오면 이 탭은 그것으로 바뀐다.` : `VFIG-Bench ${d.n}장 · VFIG-4B 출력.`}
        렌더 성공 ${ok.length} / ${d.items.length}. 계산 — ${esc(d.src.metrics || "RAIVNLab/VFig eval/eval_metrics_gemini_gpt_white.py 와 같은 계산")}. 논문 표 2 VFIG-4B(SFT+RL) VFIG-Bench 값: SSIM ${pp.ssim ?? "—"} · LPIPS ${pp.lpips ?? "—"} · ViSim ${pp.visim ?? "—"} · Gemini ${pp.gemini ?? "—"}(×100).</p></div>
    <div class="panel"><h3>무엇을 재나 — 연속 지표 셋</h3>
      <p class="sub">세 지표 모두 샘플마다 실수(연속값)다. 정답 그림과 출력 렌더(정답 크기로 맞춤 · 흰 배경)를 비교한다.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:.5rem">${VT2_M.map((m) =>
        `<div style="border:1px solid var(--line);border-radius:8px;padding:.5rem .6rem"><div style="font-weight:700">${m.t}</div><div style="font-size:.8rem;margin-top:.2rem">${m.d}</div></div>`).join("")}</div>
      <div id="vt2_vals" style="margin-top:.6rem;max-height:360px;overflow-y:auto"></div>
      <p class="note">ViSim 구성 — CLIP openai/clip-vit-base-patch32 · DINO facebook/dinov2-base(pooler 출력) · SigLIP google/siglip2-so400m-patch14-384. 표 2 의 값은 이 샘플 값들의 평균 ×100.</p></div>
    <div class="panel"><h3>수치 사다리 — 이 값이면 이런 출력</h3>
      <p class="sub">${small ? `표본이 ${ok.length}장뿐이라 단계별로 고르지 않고, 고른 지표 순으로 전부 늘어놓는다(${VT2_M.find((m) => m.k === "ssim").t} 기본).` : "지표마다 고른 단계(±폭 안)에서 3장씩 — 왼쪽 정답 · 오른쪽 출력."}</p>
      <label class="sub">지표 <select id="vt2_m">${VT2_M.map((m) => `<option value="${m.k}">${m.t}</option>`).join("")}</select></label>
      <div id="vt2_lad" style="margin-top:.5rem"></div></div>
    <div class="panel"><h3>판정 점수(표 2 의 Gemini 자리) — 무엇을 어떻게 매기나</h3>
      <p class="sub">VLM 이 정답과 출력 그림 두 장을 보고 네 축에 0.0~1.0 실수를 직접 적어 JSON 으로 낸다(temperature 0). 표 2 의 Gemini 값 = 네 축 평균의 평균 ×100. 이 프로젝트는 API 를 쓰지 않아 같은 프롬프트·입력 순서(«GROUND TRUTH IMAGE:» 정답 512² · «CANDIDATE IMAGE:» 출력 512²)로 오픈 웨이트 VLM 에 넣는다 — 그래서 점수 수준은 Gemini 와 다를 수 있다. 렌더 실패 샘플은 판정하지 않는다.</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.5rem">${VT2_AX.map((a) => `<div style="border:1px solid var(--line);border-radius:8px;padding:.45rem .6rem;font-size:.82rem">${a.t}</div>`).join("")}</div>
      <details style="margin-top:.5rem"><summary class="sub">판정 프롬프트 원문(VFig eval_metrics_gemini_gpt_white.py)</summary><pre style="font-size:11px;white-space:pre-wrap;margin:.3rem 0">${esc(VT2_PROMPT)}</pre></details>
      <div id="vt2_judge"></div>
      <p class="note">원천 — ${esc(d.src.infer)} · ${esc(d.src.script)} · 생성 ${esc(d.src.generated)}${d.src.judge ? " · 판정 " + esc(d.src.judge) : ""}</p></div>`;
  const $ = (id) => document.getElementById(id);
  const F = (v) => (v == null ? "—" : fmt(v * 100, 1));
  sortableTable("vt2_vals", [{ k: "id", t: "샘플", cls: "" }, ...VT2_M.map((m) => ({ k: m.k, t: m.t, fmt: F })),
    { k: "clip", t: "CLIP", fmt: F }, { k: "dino", t: "DINO", fmt: F }, { k: "siglip", t: "SigLIP", fmt: F },
    { k: "score", t: "판정 평균", fmt: F }], d.items.map((r) => ({ ...r, score: r.judge ? r.judge.score : null })), "id", true);

  const pair = (r) => `<div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      <img src="${r.gt}" alt="정답" style="${img}">${r.pred ? `<img src="${r.pred}" alt="출력" style="${img}">` : `<div class="loading">렌더 실패</div>`}</div>
      <p class="sub" style="margin:.3rem 0 0">${esc(r.id)} · ${VT2_M.map((m) => `${m.k.toUpperCase()} ${F(r[m.k])}`).join(" · ")}${r.judge ? ` · 판정 ${F(r.judge.score)}` : ""}</p></div>`;
  function ladder() {
    const m = VT2_M.find((x) => x.k === $("vt2_m").value);
    if (small) {
      const S = [...ok].sort((a, b) => (m.up ? b[m.k] - a[m.k] : a[m.k] - b[m.k]));
      $("vt2_lad").innerHTML = `<p class="sub">${m.t} 좋은 순(왼쪽 정답 · 오른쪽 출력)</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px">${S.map(pair).join("")}</div>`;
      return;
    }
    $("vt2_lad").innerHTML = m.lv.map((lv) => {
      const P = ok.filter((r) => Math.abs(r[m.k] - lv) <= m.tol).slice(0, 3);
      const below = (100 * ok.filter((r) => r[m.k] < lv).length) / ok.length;
      return `<div class="panel" style="margin:0 0 10px"><h3>${m.t.split(" ")[0]} ≈ ${fmt(lv * 100, 0)}</h3>
        <p class="sub">이 값보다 작은 샘플 ${fmt(below, 1)}% · ±${fmt(m.tol * 100, 0)} 안 ${ok.filter((r) => Math.abs(r[m.k] - lv) <= m.tol).length}장</p>
        ${P.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px">${P.map(pair).join("")}</div>` : `<div class="loading">이 값 근처의 샘플이 없다</div>`}</div>`;
    }).join("");
  }
  $("vt2_m").onchange = ladder; ladder();

  if (!hasJ) {
    $("vt2_judge").innerHTML = `<p class="note">아직 판정 점수가 없다 — 오픈 웨이트 판정(397장)이 끝나면 축마다 «점수값별 샘플 + 판정 이유»와, 점수가 몇 가지 값으로만 나오는지(연속/이산)가 여기에 들어온다.</p>`;
    return;
  }
  const J = d.items.filter((r) => r.judge);
  $("vt2_judge").innerHTML = `<label class="sub">축 <select id="vt2_ax">${[...VT2_AX, { k: "score", t: "평균(표 2 의 값)" }].map((a) => `<option value="${a.k}">${a.t}</option>`).join("")}</select></label>
    <div id="vt2_jh" class="chart chart-md"></div><div id="vt2_jx"></div>`;
  function judge() {
    const ax = $("vt2_ax").value, vals = J.map((r) => r.judge[ax]);
    const cnt = {}; vals.forEach((v) => (cnt[v] = (cnt[v] || 0) + 1));
    const keys = Object.keys(cnt).map(Number).sort((a, b) => a - b);
    plot("vt2_jh", [{ type: "bar", x: keys.map((k) => fmt(k, 2)), y: keys.map((k) => cnt[k]), marker: { color: PALETTE.acc } }],
      { xaxis: { title: `${ax} 점수(판정 모델이 낸 값)`, type: "category" }, yaxis: { title: "샘플 수" } });
    const show = keys.length <= 16 ? keys : [0.1, 0.3, 0.5, 0.7, 0.9].map((q) => keys[Math.floor(q * (keys.length - 1))]);
    const top3 = [...keys].sort((a, b) => cnt[b] - cnt[a]).slice(0, 3);
    $("vt2_jx").innerHTML = `<p class="sub">고유값 ${keys.length}가지 / ${J.length}장 · 가장 많은 세 값 ${top3.map((k) => `${fmt(k, 2)}(${cnt[k]}장)`).join(" · ")} = ${fmt((100 * top3.reduce((t, k) => t + cnt[k], 0)) / J.length, 1)}%${keys.length <= 16 ? " — 값마다 예시 최대 3장" : " — 고유값 분위 5곳의 값마다 예시"}</p>` + show.map((k) => {
      const P = J.filter((r) => r.judge[ax] === k).slice(0, 3);
      return `<div class="panel" style="margin:0 0 10px"><h3>${ax} = ${fmt(k, 2)} (${cnt[k]}장)</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px">${P.map((r) =>
        `<div>${pair(r)}<p class="sub" style="margin:0">${VT2_AX.map((a) => `${a.k} ${fmt(r.judge[a.k], 2)}`).join(" · ")}</p><p class="sub" style="margin:0">이유 — ${esc(r.judge.reasoning || "")}</p></div>`).join("")}</div></div>`;
    }).join("");
  }
  $("vt2_ax").onchange = judge; judge();
}

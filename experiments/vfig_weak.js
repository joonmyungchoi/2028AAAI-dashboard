// VFIG-4B 약점 분석 탭 — VFIG-Bench 397장을 정답 SVG 난이도 축으로 나눠 결과 지표를 구간별로 보이고, 구간마다 정답·출력 예시를 띄운다 (data/vfig_weak.json)
const VW_OUT = {
  render: { t: "렌더 성공", up: true, pct: true }, trunc: { t: "생성 상한 도달", up: false, pct: true },
  ssim: { t: "SSIM", up: true }, lpips: { t: "LPIPS", up: false }, visim: { t: "ViSim", up: true },
  word_recall: { t: "글자 재현율", up: true, pct: true }, shape_ratio: { t: "도형 수 비(중앙)", ratio: true }, arrow_ratio: { t: "화살표 수 비(중앙)", ratio: true },
  judge_8b: { t: "판정 Qwen3-VL-8B", up: true }, judge_gemini: { t: "판정 Gemini 칸(InternVL3.5-38B)", up: true }, judge_gpt: { t: "판정 GPT 칸(Qwen3-VL-32B)", up: true },
};

async function render_vfig_weak() {
  const el = document.getElementById("vfig_weak");
  const d = await getJSON("data/vfig_weak.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_weak.json 없음 — _hub/envs/ir4rl/bin/python -I _research/02_vfig_reproduce/scripts/weakness_slices.py</div>`; return; }
  const OUT = d.outcomes.filter((o) => VW_OUT[o]);
  const F = (o, v) => (v == null ? "—" : VW_OUT[o].ratio ? fmt(v, 2) : fmt(v * 100, 1));
  const img = "width:100%;background:#fff;border-radius:6px;display:block";
  el.innerHTML = `
    <div class="panel"><h3>방법 — 난이도 축으로 나눠 결과를 견준다</h3>
      <p class="sub">정답 SVG 에서 잰 속성(모델 출력과 무관)으로 397장을 세 구간(하·중·상 = 3분위)으로 나누고, 구간마다 VFIG-4B 출력의 결과 지표 평균을 낸다. 출처: ${esc(d.src.run)}.</p>
      <ul class="note" style="margin:.3rem 0 0;padding-left:1.1rem">
        <li>난이도 축 — 출처(파일 이름 앞머리) · 도형 수 SC(공식 count_svg_primitives 의 rect·circle·ellipse·line·polyline·path·polygon 합) · 글 수(&lt;text) · 화살표 수(marker-start/end 를 단 요소 + CSS 클래스로 단 marker + 꼭짓점 3개 polygon) · 정답 코드 길이(VFIG-4B 토큰) · 세로/가로 비 · 그림 넓이</li>
        <li>결과 — 렌더 성공·생성 상한(8,192 토큰) 도달 비율 · SSIM·LPIPS·ViSim(렌더 성공만) · 글자 재현율(정답 글의 단어 중 출력 글에 있는 비율) · 도형 수 비·화살표 수 비(출력 ÷ 정답 · 1 미만 = 빠뜨림 · 1 초과 = 덧그림 · 중앙값) · 판정 점수(네 축 평균)</li>
        <li>표의 값 — 비율·점수는 ×100 · 비는 그대로. LPIPS·생성 상한 도달은 낮을수록 좋다.</li></ul></div>
    <div class="panel"><h3>구간별 결과</h3>
      <label class="sub">난이도 축 <select id="vw_ax">${d.axes.map((a) => `<option value="${a.k}">${esc(a.name)}</option>`).join("")}</select></label>
      <div id="vw_tbl" class="tbl-wrap" style="margin-top:.5rem"></div>
      <div id="vw_chart" class="chart chart-md"></div>
      <label class="sub">막대로 볼 결과 <select id="vw_o">${OUT.map((o) => `<option value="${o}">${esc(VW_OUT[o].t)}</option>`).join("")}</select></label></div>
    <div class="panel"><h3>판정 축별 — 어느 축에서 점수를 잃나</h3>
      <p class="sub">판정 모델이 네 축(Presence 요소가 다 있나 · Layout 배치 · Connectivity 화살표·선 연결 · Details 글자·화살촉·점선)에 각각 0~1 을 매긴다. 왼쪽 = 축 평균(전체·도형 수 3분위별 ×100), 오른쪽 = 만점이 아닌 장에서 가장 낮았던 축의 장 수(동점은 나눠 셈).</p>
      <label class="sub">판정 모델 <select id="vw_j"></select></label>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px;margin-top:.5rem"><div id="vw_axis" class="tbl-wrap"></div><div id="vw_low" class="chart chart-md"></div></div></div>
    <div class="panel"><h3>순위상관 — 난이도 축 × 결과 (Spearman ρ)</h3>
      <p class="sub">397장 장 단위. ρ 는 −1~1, 0 에서 멀수록 그 축이 결과와 같이 움직인다. 부호는 «축 값이 클수록 결과 값이 커지면 +». |ρ| 0.2 이상만 굵게.</p>
      <div id="vw_corr" class="tbl-wrap"></div></div>
    <div class="panel"><h3>구간 예시 — 고른 축의 구간에서 결과가 가장 낮은 3장</h3>
      <label class="sub">구간 <select id="vw_bin"></select></label> <label class="sub">정렬 기준 <select id="vw_by">${OUT.filter((o) => !VW_OUT[o].pct || o === "word_recall").filter((o) => o !== "lpips").map((o) => `<option value="${o}">${esc(VW_OUT[o].t)}</option>`).join("")}</select></label>
      <div id="vw_ex" style="margin-top:.5rem"></div></div>`;
  const $ = (id) => document.getElementById(id);
  const val = (r, o) => { const v = r[o]; return v && typeof v === "object" ? v.score : typeof v === "boolean" ? +v : v; };

  const corrRows = d.axes.filter((a) => d.corr[a.k]).map((a) => ({ ax: a.name, ...Object.fromEntries(OUT.map((o) => [o, (d.corr[a.k][o] || {}).rho])) }));
  $("vw_corr").innerHTML = `<table class="tbl"><thead><tr><th>축</th>${OUT.map((o) => `<th>${esc(VW_OUT[o].t)}</th>`).join("")}</tr></thead><tbody>${corrRows.map((r) =>
    `<tr><td>${esc(r.ax)}</td>${OUT.map((o) => `<td style="text-align:right;${r[o] != null && Math.abs(r[o]) >= 0.2 ? "font-weight:700;color:var(--text)" : "color:var(--muted)"}">${r[o] == null ? "—" : (r[o] > 0 ? "+" : "") + fmt(r[o], 2)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;

  function binsOf(ax) {
    if (ax === "source") return [...new Set(d.items.map((r) => r.source))].sort().map((s) => ({ label: s, f: (r) => r.source === s }));
    return d.slices[ax].bins.map((b) => {
      const m = b.label.split(" ")[1].split("–").map(Number);
      const last = b === d.slices[ax].bins[d.slices[ax].bins.length - 1];
      return { label: b.label, f: (r) => r[ax] >= m[0] && (last ? r[ax] <= m[1] : r[ax] < m[1]) };
    });
  }
  function table() {
    const ax = $("vw_ax").value, S = d.slices[ax];
    // sortableTable 은 넘긴 배열을 제자리 정렬한다 — 원본(하·중·상 순서)을 막대·예시가 쓰므로 사본을 넘긴다.
    sortableTable("vw_tbl", [{ k: "label", t: "구간", cls: "" }, { k: "n", t: "장 수" }, ...OUT.map((o) => ({ k: o, t: VW_OUT[o].t, fmt: (v) => F(o, v) }))],
      S.bins.map((b, i) => ({ ...b, _i: i })), "_i", true);
    chart();
    const B = binsOf(ax);
    $("vw_bin").innerHTML = B.map((b, i) => `<option value="${i}"${i === B.length - 1 ? " selected" : ""}>${esc(b.label)}</option>`).join("");
    examples();
  }
  function chart() {
    const ax = $("vw_ax").value, o = $("vw_o").value, S = d.slices[ax];
    plot("vw_chart", [{ type: "bar", x: S.bins.map((b) => b.label), y: S.bins.map((b) => (b[o] == null ? null : VW_OUT[o].ratio ? b[o] : b[o] * 100)),
      text: S.bins.map((b) => F(o, b[o])), textposition: "outside", marker: { color: PALETTE.acc } }],
    { xaxis: { title: S.name, type: "category" }, yaxis: { title: VW_OUT[o].t + (VW_OUT[o].ratio ? "" : " (×100)") }, margin: { t: 20 } });
  }
  function examples() {
    const B = binsOf($("vw_ax").value)[+$("vw_bin").value], by = $("vw_by").value;
    const P = d.items.filter(B.f).filter((r) => val(r, by) != null).sort((a, b) => val(a, by) - val(b, by)).slice(0, 3);
    $("vw_ex").innerHTML = P.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:12px">${P.map((r) => `<div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><img src="${r.gt}" alt="정답" style="${img}">${r.pred ? `<img src="${r.pred}" alt="출력" style="${img}">` : `<div class="loading">렌더 실패${r.trunc ? " · 생성 상한 도달" : ""}</div>`}</div>
      <p class="sub" style="margin:.3rem 0 0">${esc(r.id)}<br>정답 도형 ${r.sc} · 글 ${r.n_text} · 화살표 ${r.n_arrow} · 코드 ${r.gt_tokens} 토큰 → 출력 도형 ${r.pred_sc} · 화살표 ${r.pred_arrow} · ${r.out_tokens} 토큰<br>${OUT.filter((o) => val(r, o) != null && !["render", "trunc"].includes(o)).map((o) => `${VW_OUT[o].t} ${F(o, val(r, o))}`).join(" · ")}</p></div>`).join("")}</div>`
      : `<div class="loading">이 구간에 해당 결과가 있는 샘플이 없다</div>`;
  }
  const JA = [["presence", "Presence"], ["layout", "Layout"], ["connectivity", "Connectivity"], ["details", "Details"]];
  const JK = Object.keys(d.axis || {});
  $("vw_j").innerHTML = JK.map((k) => `<option value="${k}">${esc(VW_OUT[k].t)}</option>`).join("");
  function axisCard() {
    const A = d.axis[$("vw_j").value]; if (!A) return;
    const rows = [{ label: `전체 (${A.n}장)`, ...A.mean }, ...A.by_sc.map((b) => ({ ...b, label: `도형 수 ${b.label} (${b.n}장)` }))];
    $("vw_axis").innerHTML = `<table class="tbl"><thead><tr><th></th>${JA.map(([, t]) => `<th>${t}</th>`).join("")}</tr></thead><tbody>${rows.map((r) =>
      `<tr><td>${esc(r.label)}</td>${JA.map(([k]) => `<td style="text-align:right">${fmt(r[k] * 100, 1)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    plot("vw_low", [{ type: "bar", x: JA.map(([, t]) => t), y: JA.map(([k]) => A.lowest[k]), text: JA.map(([k]) => fmt(A.lowest[k], 1)), textposition: "outside", marker: { color: PALETTE.acc2 } }],
      { yaxis: { title: `가장 낮은 축인 장 수 (만점 아님 ${A.n_imperfect}장)` }, margin: { t: 20 } });
  }
  $("vw_j").onchange = axisCard; if (JK.length) { $("vw_j").value = JK.includes("judge_gemini") ? "judge_gemini" : JK.includes("judge_gpt") ? "judge_gpt" : JK[0]; axisCard(); }
  $("vw_ax").onchange = table; $("vw_o").onchange = chart; $("vw_bin").onchange = examples; $("vw_by").onchange = examples;
  $("vw_o").value = OUT.includes("judge_gemini") ? "judge_gemini" : "lpips";
  $("vw_ax").value = "sc"; table();
}

// 기준선 RL 체크포인트 곡선 탭 — 스텝별 VFIG-Bench·VFIG-Bench-OOD 심사 종합 점수를 공개 VFIG-4B 참고선과 함께 그린다 (데이터 data/vfig_rl_ckpt.json)
async function render_vfig_rl_ckpt() {
  const el = document.getElementById("vfig_rl_ckpt");
  const d = await getJSON("data/vfig_rl_ckpt.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_rl_ckpt.json 없음 — _hub/envs/vfig-rl/bin/python -I _research/site/export_vfig_rl_ckpt.py</div>`; return; }
  const steps = [...new Set([...Object.keys(d.bench), ...Object.keys(d.ood)].map(Number))].sort((a, b) => a - b);
  const last = steps[steps.length - 1];
  el.innerHTML = `<div class="panel"><h3>기준선 RL 체크포인트 — VFIG-Bench · VFIG-Bench-OOD 종합 점수</h3>
      <p class="sub">바탕 VFIG-4B-SFT(스텝 0) + 스텝 N LoRA · GRPO 80스텝 중 ${last}까지 저장분 · 탐욕(T0) · 최대 8,192 토큰 · Qwen3.5-35B-A3B 심사 네 축 평균 · 렌더 실패 = 0점.
      VFIG-Bench 397장(학습과 같은 분포 · 정답 SVG 있음) · VFIG-Bench-OOD 198장(저명 논문 그림 · 이미지만). 점선 = 공개 VFIG-4B(저자 SFT+RL)를 같은 평가로 잰 값.</p>
      <div id="vrc_plot" class="chart chart-md"></div></div>
    <div class="panel"><h3>스텝별 값</h3>
      <p class="sub">종합 = 심사 네 축(요소 presence · 배치 layout · 연결 connectivity · 세부 details) 평균 · 렌더 = SVG 가 그림으로 렌더된 비율 · 잘림 = 8,192 토큰 한도 도달 비율.</p>
      <div id="vrc_tbl" class="tbl-wrap"></div></div>`;
  const C = { bench: PALETTE.acc, ood: PALETTE.blue };
  const L = { bench: "VFIG-Bench 397", ood: "VFIG-Bench-OOD 198" };
  const tr = [];
  for (const s of ["bench", "ood"]) {
    const xs = steps.filter((x) => d[s][x]);
    tr.push({ x: xs, y: xs.map((x) => d[s][x].score * 100), name: L[s], mode: "lines+markers", line: { color: C[s], width: 2 }, marker: { size: 7 },
      hovertemplate: `${L[s]} · 스텝 %{x}<br>종합 %{y:.1f}<extra></extra>` });
    tr.push({ x: [0, 80], y: [d.ref[s].score * 100, d.ref[s].score * 100], name: `공개 VFIG-4B · ${L[s]}`, mode: "lines", line: { color: C[s], dash: "dot", width: 1.5 },
      hovertemplate: `공개 VFIG-4B · ${L[s]}<br>종합 %{y:.1f}<extra></extra>` });
  }
  plot("vrc_plot", tr, { xaxis: { title: "RL 스텝", range: [-2, 82], dtick: 8 }, yaxis: { title: "종합 점수(×100)" }, legend: { orientation: "h", y: -0.25 } });
  const p = (v) => (v == null ? "—" : fmt(v * 100, 1));
  const rows = steps.map((x) => {
    const b = d.bench[x] || {}, o = d.ood[x] || {};
    return { st: x, sl: x === 0 ? "0 (VFIG-4B-SFT)" : String(x), bs: p(b.score), bc: p(b.connectivity), br: p(b.render), bt: p(b.trunc), os: p(o.score), oc: p(o.connectivity), or: p(o.render), ot: p(o.trunc) };
  });
  const rb = d.ref.bench, ro = d.ref.ood;
  sortableTable("vrc_tbl", [{ k: "sl", t: "스텝" }, { k: "bs", t: "Bench 종합" }, { k: "bc", t: "Bench 연결" }, { k: "br", t: "Bench 렌더 %" }, { k: "bt", t: "Bench 잘림 %" },
    { k: "os", t: "OOD 종합" }, { k: "oc", t: "OOD 연결" }, { k: "or", t: "OOD 렌더 %" }, { k: "ot", t: "OOD 잘림 %" }], rows, "st", true,
    { sl: "공개 VFIG-4B", bs: p(rb.score), bc: p(rb.connectivity), br: p(rb.render), bt: p(rb.trunc), os: p(ro.score), oc: p(ro.connectivity), or: p(ro.render), ot: p(ro.trunc) });
}

// Exp 01 보고 재현 탭 — 공개 궤적을 다시 채점한 값과 논문 값을 벤치마크별로 나란히 그린다 (데이터 data/exp01_report.json)
async function render_exp01_report() {
  const el = document.getElementById("exp01_report");
  const d = await getJSON("data/exp01_report.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/exp01_report.json 없음 — python3 -I _research/site/export_exp01.py</div>`; return; }
  const j = d.judge;
  el.innerHTML = `
    <div class="grid-2">
      <div class="panel"><h3>재채점 값과 논문 값</h3>
        <p class="sub">벤치마크마다 우리 계산(막대)과 논문 표 값(마름모). CC 는 저자 채점 파일, Lite BC+ 는 우리 판정(Qwen3.5-9B)으로 계산했다. 단위는 지표 열을 따른다.</p>
        <div id="e1r_chart" class="chart chart-md"></div></div>
      <div class="panel"><h3>벤치마크별 값</h3>
        <p class="sub">문항 = 채점된 문항 수. 채점 열 — 저자 = 저자 채점 파일 · 우리 = Qwen3.5-9B 판정. 데이터 생성 ${esc(d.generated_at)}.</p>
        <div id="e1r_tbl"></div>
        <p class="note">QA 6종 — 우리 계산은 저자 자동 채점 그대로, 논문 값은 저자가 일부 문항을 수작업으로 정정(false-case.txt)한 뒤의 값.</p></div>
    </div>
    <div class="panel"><h3>판정 모델 검증</h3>
      <p class="sub">Qwen3.5-9B 판정(논문 부록 C.3 프롬프트)을 CC BC+ 저자 채점 ${j.n}건과 대조했다. 파싱 실패는 불일치로 센다.</p>
      <div class="tbl-wrap"><table>
        <thead><tr><th>대조 문항</th><th>일치</th><th>일치율 %</th><th>우리만 정답</th><th>저자만 정답</th><th>파싱 실패</th></tr></thead>
        <tbody><tr><td class="num">${j.n}</td><td class="num">${j.agree}</td><td class="num">${fmt(100 * j.agree / j.n, 1)}</td>
          <td class="num">${j.ours_only}</td><td class="num">${j.author_only}</td><td class="num">${j.parse_fail}</td></tr></tbody>
      </table></div></div>`;
  const lab = d.rows.map((r) => `${r.agent} · ${r.bench}`);
  plot("e1r_chart", [
    { x: lab, y: d.rows.map((r) => r.ours), type: "bar", name: "우리 계산", marker: { color: PALETTE.blue },
      hovertemplate: "%{x}<br>우리 계산 %{y}<extra></extra>" },
    { x: lab, y: d.rows.map((r) => r.paper), mode: "markers", name: "논문", marker: { color: PALETTE.acc, size: 11, symbol: "diamond" },
      hovertemplate: "%{x}<br>논문 %{y}<extra></extra>" },
  ], { yaxis: { title: "정확도 % · NDCG@10", range: [0, 100] }, xaxis: { tickangle: -40 }, margin: { b: 130 }, legend: { orientation: "h", y: 1.08 } });
  sortableTable("e1r_tbl", [
    { k: "label", t: "에이전트 · 벤치마크" }, { k: "metric", t: "지표", cls: "" }, { k: "n", t: "문항" },
    { k: "ours", t: "우리 계산", fmt: (v) => fmt(v, 1) }, { k: "paper", t: "논문", fmt: (v) => fmt(v, 1) }, { k: "scored_by", t: "채점", cls: "" },
  ], d.rows.map((r, i) => ({ ...r, label: `${r.agent} · ${r.bench}`, _i: i })), "_i", true);
}

// VFIG 데이터 샘플 탭 — 학습·평가 데이터 유형표와 유형마다 고정 시드 샘플 그림을 보인다 (데이터 data/vfig_data.json · 그림 demo/vfig_data/)
async function render_vfig_data() {
  const el = document.getElementById("vfig_data");
  const d = await getJSON("data/vfig_data.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_data.json 없음 — _hub/envs/vfig-sft/bin/python -I _research/site/export_vfig_data.py</div>`; return; }
  const img = (s) => `<img src="${s.src}" title="${s.w}×${s.h}px" style="width:100%;height:180px;object-fit:contain;background:#fff;border-radius:6px">`;
  el.innerHTML = `<div class="panel"><h3>데이터 유형</h3>
      <p class="sub">학습 = SFT 학습 쌍(그림 ↔ 정답 SVG) · 평가 = 표 2 벤치마크. 건수 = 이 서버에 준비된 그림 수(정답 SVG 를 렌더하지 못한 것은 빠짐). 논문 값 = 표 1 최종 크기 · §5.1 평가 세트 크기.</p>
      <div id="vfd_tbl"></div></div>
    ${d.types.map((t) => `<div class="panel"><h3>${esc(t.name)} · ${t.use}</h3>
      <p class="sub">${esc(t.source)} · ${t.n.toLocaleString()}장 중 random.Random(${d.seed}).sample ${t.samples.length}장</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px">${t.samples.map(img).join("")}</div></div>`).join("")}`;
  sortableTable("vfd_tbl", [{ k: "name", t: "유형", cls: "" }, { k: "use", t: "용도", cls: "" }, { k: "source", t: "원천", cls: "" }, { k: "n", t: "건수(준비됨)" }, { k: "paper", t: "논문 값", cls: "" }],
    d.types.map((t, i) => ({ ...t, _i: i })), "_i", true);
}

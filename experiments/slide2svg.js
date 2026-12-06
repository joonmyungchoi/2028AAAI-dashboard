// Slide2SVG 데이터 탭 — 테스트 225장의 구성(요소 종류·개수)과 고정 시드 샘플 슬라이드·정답 SVG 를 보인다 (데이터 data/slide2svg.json · 그림 demo/slide2svg/)
async function render_slide2svg() {
  const el = document.getElementById("slide2svg");
  const d = await getJSON("data/slide2svg.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/slide2svg.json 없음 — _hub/envs/vfig-sft/bin/python -I _research/site/export_slide2svg.py</div>`; return; }
  el.innerHTML = `<div class="panel"><h3>구성</h3>
      <p class="sub">학회 발표 슬라이드 그림 ↔ 정답 SVG · 테스트 ${d.n_test}장(이 서버) · 학습 ${d.n_train_card.toLocaleString()}장(데이터 카드 값 · 받지 않음)</p>
      <p class="sub">정답 SVG = 배경 그림 1장 + 그림 조각(image) + 글상자(foreignObject). 도형·선·화살표 요소는 없다.</p>
      <div class="grid-2"><div><div id="s2s_stat"></div></div><div><div id="s2s_tags"></div></div></div>
      <p class="note">출처 — huggingface ahazimeh/slide2svg(CC-BY-4.0) · Hazimeh et al., arXiv 2511.13478</p></div>
    <div class="panel"><h3>샘플 ${d.samples.length}장</h3>
      <p class="sub">테스트 ${d.n_test}장 중 random.Random(${d.seed}).sample · 그림 아래 = 원본 크기 · 그림 조각 수(배경 제외) · 글상자 수</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px">${d.samples.map((s) => `<div>
        <img src="${s.src}" style="width:100%;height:190px;object-fit:contain;background:#fff;border-radius:6px">
        <div class="sub">${s.w}×${s.h}px · 그림 ${s.image} · 글상자 ${s.text}</div>
        <details><summary>정답 SVG (${s.chars.toLocaleString()}자)</summary><pre style="max-height:260px;overflow:auto;font-size:11px;white-space:pre-wrap">${esc(s.svg)}</pre></details></div>`).join("")}</div></div>`;
  sortableTable("s2s_stat", [{ k: "k", t: "장당", cls: "" }, { k: "min", t: "최소" }, { k: "med", t: "중앙값" }, { k: "max", t: "최대" }], d.stat.map((r, i) => ({ ...r, _i: i })), "_i", true);
  sortableTable("s2s_tags", [{ k: "tag", t: "SVG 태그", cls: "" }, { k: "n", t: `${d.n_test}장 합계` }], d.tags, "n", false);
}

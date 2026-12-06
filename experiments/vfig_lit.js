// image→SVG 문헌·디벨롭 방향 탭 — 대표 벤치 · 방향별 논문 표 · 디벨롭 방향 후보 우선순위 (data/vfig_lit.json ← lit/*.json)
async function render_vfig_lit() {
  const el = document.getElementById("vfig_lit");
  const d = await getJSON("data/vfig_lit.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_lit.json 없음 — python3 _research/site/export_vfig_lit.py</div>`; return; }
  const $ = (id) => document.getElementById(id);
  const E = (v) => esc(v ?? "");
  const ax = (id) => (/^\d{4}\.\d{4,5}$/.test(id) ? `<a href="https://arxiv.org/abs/${id}" target="_blank" rel="noopener">${id}</a>` : esc(id));
  const tagLegend = Object.entries(d.tags).map(([k, v]) => `${k} ${esc(v)}`).join(" · ");
  const OKC = { "O": "var(--good)", "△": "var(--acc2)", "X": "var(--bad)" };
  el.innerHTML = `
    <div class="panel"><h3>대표 벤치 — image→SVG 논문이 비교에 쓰는 평가 묶음</h3>
      <p class="sub">문헌 조사 35편이 실제로 결과를 보고한 벤치. «비교한 논문 수» = 35편 중 그 벤치 결과를 낸 논문 수(정렬 기준). 출처: ${esc(d.src)}.</p>
      <div id="vl_bench" class="tbl-wrap"></div></div>
    <div class="panel"><h3>방향별 논문</h3>
      <p class="sub">방향 태그 — ${tagLegend}. 한 논문이 여러 방향에 걸치면 태그를 여럿 달고, <b>첫 태그가 주 기여</b>다. 신뢰도 — 높음(독립 재현·널리 쓰는 벤치에서 검증) · 중간(단일 논문·표본 제한) · 낮음(초기 결과·코드 미공개).</p>
      <label class="sub">방향 <select id="vl_tag"><option value="">전체</option>${Object.entries(d.tags).map(([k, v]) => `<option value="${k}">${k} ${esc(v)}</option>`).join("")}</select></label>
      <label class="sub"><input type="checkbox" id="vl_main"> 주 태그만</label>
      <div id="vl_papers" class="tbl-wrap" style="margin-top:.5rem"></div></div>
    <div class="panel"><h3>디벨롭 방향 후보 — 우선순위</h3>
      <p class="sub">약점 분석(VFIG > 분석 > VFIG-4B 약점 분석)에서 측정된 약점과 위 문헌을 묶어 낸 제안. 우선순위 1 이 먼저이고, 효과는 검증하지 않았다.</p>
      <div id="vl_dirs" class="tbl-wrap"></div>
      <p class="note">범례 — 측정된 약점 직결: 이번 분석에서 수치로 확인한 약점을 겨냥하나 · 기존 자산 재사용: Exp 02·09 코드·결과를 쓰나 · 게재 패턴 부합: 문헌의 게재 패턴(«데이터+모델+벤치» 묶음 → 최상위 학회, 보상만 바꾼 2026 논문은 아직 arXiv)에 맞나 · O 충족 · △ 부분 · X 미충족 · 문헌 방향 태그는 위 표와 같다.</p></div>`;

  sortableTable("vl_bench", [
    { k: "name", t: "벤치", cls: "", fmt: E }, { k: "arxiv_id", t: "arXiv", cls: "", fmt: ax }, { k: "domain", t: "도메인", cls: "", fmt: E },
    { k: "test_samples", t: "평가 규모", cls: "", fmt: E }, { k: "metrics", t: "지표", cls: "", fmt: (v) => esc(v.join(" · ")) },
    { k: "n_reported", t: "비교한 논문 수" }, { k: "note", t: "비고", cls: "", fmt: E },
  ], d.benchmarks.slice(), "n_reported", false);

  function papers() {
    const t = $("vl_tag").value, main = $("vl_main").checked;
    const rows = d.papers.filter((p) => !t || (main ? p.direction_tags[0] === t : p.direction_tags.includes(t)))
      .map((p) => ({ ...p, tags: p.direction_tags.join("·"), code_t: p.code ? "공개" : "—" }));
    sortableTable("vl_papers", [
      { k: "year", t: "연도" }, { k: "arxiv_id", t: "arXiv", cls: "", fmt: ax }, { k: "title", t: "제목", cls: "", fmt: E },
      { k: "venue", t: "게재처", cls: "", fmt: E }, { k: "tags", t: "방향 태그", cls: "", fmt: E }, { k: "domain", t: "도메인", cls: "", fmt: E },
      { k: "headline_claim", t: "핵심 주장", cls: "", fmt: E }, { k: "reliability", t: "신뢰도", cls: "", fmt: E }, { k: "code_t", t: "코드", cls: "", fmt: E },
    ], rows, "year", false);
  }
  $("vl_tag").onchange = papers; $("vl_main").onchange = papers; papers();

  const ok = (v) => `<span style="color:${OKC[v] || "var(--muted)"};font-weight:700">${esc(v)}</span>`;
  sortableTable("vl_dirs", [
    { k: "priority", t: "우선순위" }, { k: "direction", t: "방향", cls: "", fmt: E }, { k: "target", t: "겨냥하는 약점", cls: "", fmt: E },
    { k: "method", t: "방법 개요", cls: "", fmt: E }, { k: "refs", t: "관련 문헌(arXiv)", cls: "", fmt: E }, { k: "tags", t: "문헌 방향 태그", cls: "", fmt: E },
    { k: "measured", t: "측정된 약점 직결", cls: "", fmt: ok }, { k: "reuse", t: "기존 자산 재사용", cls: "", fmt: ok },
    { k: "venue_fit", t: "게재 패턴 부합", cls: "", fmt: ok }, { k: "cost", t: "비용", cls: "", fmt: E },
  ], d.directions.slice(), "priority", true);
}

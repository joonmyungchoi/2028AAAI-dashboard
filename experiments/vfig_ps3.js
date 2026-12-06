// VFIG 계획 먼저 탐침 탭(Exp 12 2단계 P-S3) — 사전 등록 판정 · 397장 팔별 지표 · 바탕 모델 비교 · F4 장 갤러리(정답 | 같은 세션 기준선 | 계획 준 생성 + 계획 글) (data/vfig_ps3.json ← ps3_compare.py --export)
async function render_vfig_ps3() {
  const el = document.getElementById("vfig_ps3");
  const d = await getJSON("data/vfig_ps3.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_ps3.json 없음 — _hub/envs/ir4rl/bin/python -I _research/12_vfig_failure_analysis/scripts/ps3_compare.py --export</div>`; return; }
  const S = d.summary, E = (v) => esc(v ?? ""), $ = (id) => document.getElementById(id);
  const n1 = (v) => (v == null ? "—" : (+v).toFixed(1)), n2 = (v) => (v == null ? "—" : (+v).toFixed(2)), n3 = (v) => (v == null ? "—" : (+v).toFixed(3));
  const img = "width:100%;background:#fff;border-radius:6px;display:block";
  const LAB = { base: "기준선(1단계 출력)", base2: "같은 세션 기준선", ps3: "계획 준 생성(P-S3)", qbase: "바탕 모델 · 계획 없음", qps3: "바탕 모델 · 계획" };
  const ARM = (d.arms || ["base", "base2", "ps3"]).map((a) => [a, LAB[a] || a]);
  const NAME = { f4_conn_f1: `F4 장 ${d.n_f4p}장 — 연결 F1 평균`, nonf4_score: `F4 아닌 장 ${d.n_nonf4}장 — 종합 평균`, pairs_conn_f1: "정답 연결 있는 장 전체 — 연결 F1 평균" };

  el.innerHTML = `
    <div class="panel"><h3>P-S3 계획 먼저 탐침 — 사전 등록 판정</h3>
      <p class="sub">공개 VFIG-4B · VFIG-Bench ${d.n}장. 계획 준 생성 = 사용자 프롬프트 «Convert this figure into valid SVG code.» 뒤에 정답 SVG 에서 뽑은 계획 글(노드 글자 라벨 목록 + «A → B» 연결 줄 · 좌표 없음)을 덧붙여 다시 생성.
      같은 세션 기준선 = 프롬프트를 바꾸지 않고 같은 설정으로 다시 생성(생성 잡음 폭). F4 장 = 1단계 자동 태그 F4(심사 connectivity &lt; 0.7) 중 정답 연결이 있는 장.
      기준(돌리기 전에 적음) — F4 장 연결 F1 ≥ 기준선 + 0.10 그리고 F4 아닌 장 종합 ≥ 기준선 − 2 · 같은 세션 기준선이 기준선과 기준의 절반 이상(0.05 · 1점) 다르면 그 기준은 «못 가름» · 하나라도 미달이면 NO-GO.</p>
      <div id="ps3_crit"></div>
      <p class="sub">판정 <b>${E(d.verdict)}</b> · 계획 글이 있는 장 ${d.plan.has_plan}/${d.n} · 연결 줄이 있는 장 ${d.plan.has_edges}</p></div>
    ${d.qcriteria ? `<div class="panel"><h3>바탕 모델(Qwen3-VL-4B-Instruct) — 같은 두 프롬프트</h3>
      <p class="sub">VFIG-4B 의 바탕 모델로 계획 없음 · 계획 두 프롬프트를 같은 설정으로 생성. 기준(돌리기 전에 적음) — 정답 연결 있는 장 전체의 연결 F1 이 계획으로 +0.10 이상이면 «오름»(주) · F4 장은 보조 · 계획 없음 팔이 ${d.n}장 중 200장 미만 렌더면 «못 가름»(잴 장 부족).</p>
      <div id="ps3_qcrit"></div>
      <p class="sub">바닥 효과 확인 — 계획 없음 팔 렌더 ${S.qbase.render}장 · 잘림 ${S.qbase.trunc}장(렌더 200장 미만이면 두 지표 모두 «못 가름»)</p></div>` : ""}
    <div class="panel"><h3>전체 ${d.n}장 — 팔별 지표</h3>
      <p class="sub">종합·4축 = 심사(Qwen3.5-35B-A3B-GPTQ-Int4 · 업스트림 프롬프트) · 렌더 실패 = 0. 연결 F1 = 정답·출력 SVG 에서 같은 규칙으로 뽑은 화살표 쌍의 F1(정답 연결이 있는 장만).
      «Claude 가 연결 오류를 본 장» = 1단계 검토 90장 중 렌더된 장에서 Claude 태그(주된·덧붙은)에 F4 가 있고 정답 연결이 있는 ${d.n_cseen}장. «둘 다 렌더» = 표시한 두 팔이 모두 렌더된 장.</p>
      <div id="ps3_all"></div></div>
    <div class="panel"><h3>F4 장 ${d.n_f4p}장 — 정답 | 같은 세션 기준선 | 계획 준 생성</h3>
      <p class="sub">프롬프트만 다른 두 출력(같은 세션 · 같은 설정)을 나란히 둔다. 계획 글은 카드 아래 «계획 글»을 펼치면 보인다(모델에 그대로 준 글). 수치는 같은 세션 기준선 → 계획 준 생성 순 · 괄호는 기준선(1단계 출력).</p>
      <label class="sub">정렬 <select id="ps3_sort"><option value="b">같은 세션 기준선 연결 F1 낮은 순</option><option value="p">계획 준 생성 연결 F1 낮은 순</option><option value="e">연결 줄 많은 순</option></select></label>
      <div id="ps3_gal"></div></div>`;

  const crit = d.criteria.map((c) => ({ k: NAME[c.key] || c.key, base: c.base, base2: c.base2, ps3: c.ps3, need: c.base + c.need, state: c.state, f: c.key === "f4_conn_f1" ? n3 : n2 }));
  sortableTable("ps3_crit", [{ k: "k", t: "기준", fmt: E }, { k: "base", t: LAB.base, fmt: (v, r) => r.f(v) }, { k: "base2", t: LAB.base2, fmt: (v, r) => r.f(v) },
    { k: "ps3", t: LAB.ps3, fmt: (v, r) => r.f(v) }, { k: "need", t: "넘어야 할 값", fmt: (v, r) => "≥ " + r.f(v) }, { k: "state", t: "판정", fmt: E }], crit, null);
  if (d.qcriteria) {
    sortableTable("ps3_qcrit", [{ k: "k", t: "지표", fmt: E }, { k: "qbase", t: LAB.qbase, fmt: n3 }, { k: "qps3", t: LAB.qps3, fmt: n3 },
      { k: "need", t: "넘어야 할 값", fmt: (v) => "≥ " + n3(v) }, { k: "state", t: "판정", fmt: E }],
      d.qcriteria.map((c) => ({ k: NAME[c.key] || c.key, qbase: c.qbase, qps3: c.qps3, need: c.qbase + c.need, state: c.state })), null);
  }

  const R = [["종합(실패=0)", "score", n1], ["렌더된 장", "render", (v) => v], ["잘린 장(최대 8,192)", "trunc", (v) => v],
    ...["presence", "layout", "connectivity", "details"].map((a) => [`${a}(실패=0)`, a, n3]),
    ["정답 연결 있는 장 — 연결 F1", "pairs_conn_f1", n3], [`Claude 가 연결 오류를 본 장 ${d.n_cseen}장 — 연결 F1`, "cseen_conn_f1", n3],
    [`F4 장 ${d.n_f4}장 — connectivity(실패=0)`, "f4_connectivity_f0", n3], [`F4 장 ${d.n_f4}장 — 종합`, "f4_score", n1]];
  const val = (a, k) => (k in S[a] ? S[a][k] : S[a].axes_f0[k]);
  const rows = R.map(([t, k, f]) => ({ t, f, ...Object.fromEntries(ARM.map(([a]) => [a, val(a, k)])) }));
  const B1 = S.both_rendered, B2 = S.both_rendered_b2;
  rows.push({ t: `둘 다 렌더(기준선 · P-S3) ${B1.n}장 — 종합`, f: n1, base: B1.base.score, ps3: B1.ps3.score });
  rows.push({ t: `둘 다 렌더(기준선 · P-S3) F4 장 ${B1.n_f4p}장 — 연결 F1`, f: n3, base: B1.base.f4_conn_f1, ps3: B1.ps3.f4_conn_f1 });
  if (B2) {
    rows.push({ t: `둘 다 렌더(같은 세션 · P-S3) ${B2.n}장 — 종합`, f: n1, base2: B2.base2.score, ps3: B2.ps3.score });
    rows.push({ t: `둘 다 렌더(같은 세션 · P-S3) F4 장 ${B2.n_f4p}장 — 연결 F1`, f: n3, base2: B2.base2.f4_conn_f1, ps3: B2.ps3.f4_conn_f1 });
  }
  const BQ = S.both_rendered_q;
  if (BQ) {
    rows.push({ t: `둘 다 렌더(바탕 모델 두 팔) ${BQ.n}장 — 종합`, f: n1, qbase: BQ.qbase.score, qps3: BQ.qps3.score });
    rows.push({ t: `둘 다 렌더(바탕 모델 두 팔) 정답 연결 있는 ${BQ.n_pairs}장 — 연결 F1`, f: n3, qbase: BQ.qbase.pairs_conn_f1, qps3: BQ.qps3.pairs_conn_f1 });
  }
  sortableTable("ps3_all", [{ k: "t", t: "지표", fmt: E }, ...ARM.map(([a, t]) => ({ k: a, t, fmt: (v, r) => (v == null ? "—" : r.f(v)) }))], rows, null);

  const pic = (x, arm) => (x[`${arm}_render`] ? `<img loading="lazy" src="demo/vfig_ps3/${E(x.id)}_${arm}.jpg" style="${img}">` : `<div class="loading">렌더 실패</div>`);
  const card = (x) => `<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;padding:.6rem 0;border-top:1px solid var(--line, #333)">
      <div><div class="sub">정답</div><img loading="lazy" src="demo/vfig_t2_mlvgpu13/${E(x.id)}_gt.jpg" style="${img}"></div>
      <div><div class="sub">같은 세션 기준선</div>${pic(x, "base2")}</div>
      <div><div class="sub">계획 준 생성</div>${pic(x, "ps3")}</div>
      <div style="grid-column:1/-1" class="sub"><b>${E(x.id)}</b> · 연결 F1 ${n2(x.base2_conn_f1)} → ${n2(x.ps3_conn_f1)} (${n2(x.base_conn_f1)}) · connectivity ${n2(x.base2_connectivity)} → ${n2(x.ps3_connectivity)} (${n2(x.base_connectivity)})
        · 종합 ${n1(x.base2_score)} → ${n1(x.ps3_score)} (${n1(x.base_score)}) · 출력 연결 쌍 ${x.base2_pred_pairs ?? "—"} → ${x.ps3_pred_pairs ?? "—"}(정답 ${x.gt_pairs}) · 계획 노드 ${x.n_nodes} · 연결 줄 ${x.n_edges}
        <details><summary>계획 글</summary><pre style="white-space:pre-wrap;font-size:.8rem">${E(x.plan)}</pre></details></div></div>`;
  const draw = () => {
    const key = { b: (x) => x.base2_conn_f1, p: (x) => x.ps3_conn_f1, e: (x) => -x.n_edges }[$("ps3_sort").value];
    $("ps3_gal").innerHTML = [...d.rows].sort((a, b) => key(a) - key(b)).map(card).join("");
  };
  $("ps3_sort").onchange = draw; draw();
}
window.render_vfig_ps3 = render_vfig_ps3;

// Exp 05 문항 통계 탭 — 문항의 과제 유형·근거 파일 수·근거 모달리티·출처 데이터셋·요구 능력 라벨 분포를 그린다 (데이터 data/exp05_questions.json)
async function render_exp05_questions() {
  const el = document.getElementById("exp05_questions");
  const Q = await HC.load("exp05_questions");
  if (!Q) return HC.missing(el, "exp05_questions");
  let scope = "fullset", qa = "all";
  el.innerHTML = `
    <div class="controls">
      <label>범위</label>${HC.seg("hcq-scope", [["fullset", "풀셋"], ["subset", "서브셋"]], scope)}
      <label>과제 유형</label>${HC.seg("hcq-qa", [["all", "전체"], ["factual_retention", "factual retention"], ["profiling", "profiling"]], qa)}
      <span class="note" id="hcq_n"></span></div>
    <p class="note">factual retention = 파일에 적힌 사실을 찾아 답하는 문항 · profiling = 여러 파일에 흩어진 약한 단서를 모아 사용자 성향·일정 등을 추론하는 문항.</p>
    <p class="hc-tip">막대나 맨 아래 표의 수를 누르면 그 문항들이 문항 샘플에 걸러져 열린다(«조건» 칸에 남는다).</p>
    <div class="grid-2">
      <div class="panel"><h3>문항당 근거 파일 수</h3>
        <p class="sub">문항의 file_path(정답 근거로 표시된 경로 목록) 길이. 폴더 경로도 한 개로 센다.</p>
        <div id="hcq_nf" class="chart"></div></div>
      <div class="panel"><h3>근거 파일 모달리티</h3>
        <p class="sub">근거 경로 하나하나를 Gold 모달리티 라벨로 센다 — 경로가 여럿인 문항은 여러 번 센다.</p>
        <p class="hc-def">기타 = code·data·model·unknown·라벨 없음 · 폴더 = 파일이 아니라 폴더를 근거로 둔 경로 · 경로 대응 없음 = 그 경로의 원본 파일이 없음</p>
        <div id="hcq_mod" class="chart"></div></div>
    </div>
    <div class="grid-2">
      <div class="panel"><h3>출처 데이터셋</h3>
        <p class="sub">문항의 data_source — 기존 벤치마크(FinanceBench·LegalBench·Video-MMMU)에서 가져온 문항인지. 빈 값은 "표기 없음".</p>
        <div id="hcq_src" class="chart"></div></div>
      <div class="panel"><h3>profiling 하위 유형</h3>
        <p class="sub">profiling 문항의 profiling_type(저자가 붙인 추론 대상 분류).</p>
        <div id="hcq_pt" class="chart"></div></div>
    </div>
    <div class="panel"><h3>요구 능력 라벨</h3>
      <p class="sub">저자가 문항마다 붙인 agent_cap 라벨. 한 문항에 라벨이 여럿이면 각각 센다.</p>
      <p class="hc-def">search = 파일을 찾는 방식 · evidence_perception = 근거를 읽는 능력 · reasoning = 답을 내는 추론</p>
      <div id="hcq_cap" class="chart chart-md"></div></div>
    <div class="panel"><h3>프로필·범위별 문항 수</h3>
      <p class="sub">토글과 무관하게 두 범위를 모두 싣는다.</p>
      <div id="hcq_sum"></div></div>
    ${HC.prov(Q, "data/exp05_questions.json", "_research/site/export_exp05_data.py")}`;

  const BINS = HC.NF_BINS;   // 문항 샘플의 «근거 파일 수» 조건과 같은 구간
  const count = (arr) => arr.reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {});
  // 막대를 누르면 문항 샘플을 이 탭의 범위·과제 유형과 그 막대의 조건으로 거른다(고른 문항 hcq 는 지워 목록 첫 문항부터)
  const toS = (prof, cx) => HC.go("g_hc_samples", "hcqx", `${prof}:${scope}:${qa}:${cx}`, "hcq");
  // pairs = [[막대 이름, 문항 수, 조건]] — 세 프로필을 합친 막대라 프로필은 «전체»
  const hbarOne = (id, pairs, xTitle) => {
    plot(id, [{
      type: "bar", orientation: "h", y: pairs.map((p) => p[0]), x: pairs.map((p) => p[1]), customdata: pairs.map((p) => p[2]),
      marker: { color: HC.ONE, line: { color: HC.SURFACE, width: 2 } }, hovertemplate: `%{y}<br>%{x:,} 문항<extra></extra>`,
    }], { xaxis: { title: xTitle }, yaxis: { autorange: "reversed", type: "category", automargin: true }, showlegend: false });
    HC.onPick(id, (p) => toS("all", p.customdata));
  };

  const draw = () => {
    const rows = Q.rows.filter((r) => r.scope === scope && (qa === "all" || r.qa_type === qa));
    el.querySelector("#hcq_n").textContent = `문항 ${HC.nf(rows.length)}개`;
    // 근거 파일 수 히스토그램
    plot("hcq_nf", [{
      type: "bar", x: BINS.map((b) => b[0]), y: BINS.map(([, lo, hi]) => rows.filter((r) => r.n_files >= lo && r.n_files <= hi).length),
      customdata: BINS.map((b) => `nf:${b[0]}`),
      marker: { color: HC.ONE, line: { color: HC.SURFACE, width: 2 } }, hovertemplate: `근거 파일 %{x}개<br>%{y:,} 문항<extra></extra>`,
    }], { xaxis: { title: "근거 파일 수", type: "category" }, yaxis: { title: "문항 수" }, showlegend: false });
    HC.onPick("hcq_nf", (p) => toS("all", p.customdata));
    // 근거 파일 모달리티 — 프로필별 누적
    const mods = [...HC.MOD_ORDER, ...HC.NONFILE];
    const traces = mods.map((m) => ({
      type: "bar", orientation: "h", name: m, y: HC.PROFILES,
      x: HC.PROFILES.map((p) => rows.filter((r) => r.profile === p).reduce((a, r) => a + r.modalities.filter((x) => HC.modGroup(x) === m).length, 0)),
      customdata: HC.PROFILES.map((p) => rows.filter((r) => r.profile === p && HC.QX.mod.ok(r, m)).length),
      marker: { color: HC.MOD_COLOR[m], line: { color: HC.SURFACE, width: 2 } }, hovertemplate: `%{y} · ${m}<br>근거 경로 %{x:,}개 · 문항 %{customdata:,}개<extra></extra>`,
    })).filter((t) => t.x.some((v) => v > 0));
    plot("hcq_mod", traces, { barmode: "stack", xaxis: { title: "근거 파일 수(문항×파일)" }, yaxis: { autorange: "reversed", automargin: true },
      legend: { orientation: "h", y: -0.22, traceorder: "normal" } });
    HC.onPick("hcq_mod", (p) => toS(p.y, `mod:${p.data.name}`));
    // 출처 데이터셋
    const src = Object.entries(count(rows.map((r) => r.data_source || ""))).sort((a, b) => b[1] - a[1]).map(([v, n]) => [v || "표기 없음", n, `src:${v}`]);
    hbarOne("hcq_src", src, "문항 수");
    // profiling 하위 유형
    const pt = Object.entries(count(rows.filter((r) => r.qa_type === "profiling").map((r) => r.profiling_type || ""))).sort((a, b) => b[1] - a[1])
      .map(([v, n]) => [v || "표기 없음", n, `pt:${v}`]);
    if (pt.length) hbarOne("hcq_pt", pt, "문항 수");
    else { Plotly.purge("hcq_pt"); el.querySelector("#hcq_pt").innerHTML = `<div class="loading">고른 문항에 profiling 문항이 없다.</div>`; }
    // 요구 능력 라벨 — 묶음(search · evidence_perception · reasoning) 안에서 많은 순
    const cap = HC.CAP.flatMap(([k, name]) =>
      Object.entries(count(rows.flatMap((r) => r[k]))).sort((a, b) => b[1] - a[1]).map(([lab, n]) => [`${name} · ${lab}`, n, `cap:${k}/${lab}`]));
    hbarOne("hcq_cap", cap, "문항 수");
  };
  const byPS = {};
  Q.rows.forEach((r) => {
    const k = r.profile + "|" + r.scope;
    const o = byPS[k] || (byPS[k] = { profile: r.profile, scope: r.scope, scope_name: HC.SCOPE_NAME[r.scope], n: 0, factual: 0, profiling: 0 });
    o.n += 1;
    if (r.qa_type === "factual_retention") o.factual += 1;
    if (r.qa_type === "profiling") o.profiling += 1;
  });
  const lnk = (qaT) => (v, r) => HC.linkTo("g_hc_samples", "hcqx", `${r.profile}:${r.scope}:${qaT}:`, HC.nf(v), "문항 샘플에서 이 문항들 보기", "hcq");
  sortableTable("hcq_sum", [
    { k: "profile", t: "프로필", cls: "" }, { k: "scope_name", t: "범위", cls: "" }, { k: "n", t: "문항", fmt: lnk("all") },
    { k: "factual", t: "factual retention", fmt: lnk("factual_retention") }, { k: "profiling", t: "profiling", fmt: lnk("profiling") },
  ], Object.values(byPS), "n", false);
  HC.wireSeg(el, "hcq-scope", (v) => { scope = v; draw(); });
  HC.wireSeg(el, "hcq-qa", (v) => { qa = v; draw(); });
  draw();
}

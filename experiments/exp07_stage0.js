// Exp 07 HippoCamp 0단계 분석 탭 — 문항 연결 유형 구성·핵심 지표·사전 판정 기준 대조·근거 겹침·문항별 분류 표 (데이터 data/exp07_stage0.json)
async function render_exp07_stage0() {
  const el = document.getElementById("exp07_stage0");
  const D = await getJSON(`data/exp07_stage0.json?t=${Date.now()}`);
  if (!D) { el.innerHTML = `<div class="loading">data/exp07_stage0.json 없음 — python3 -I _research/site/export_exp07.py</div>`; return; }
  // 연결 유형 색 — 숨은 연결 불필요 둘은 무채색, 숨은 연결 다섯은 Exp 05 와 같은 검증된 다크 팔레트 슬롯 1~5(고정 순서)
  const CONN = ["one_to_one", "other", "latent_time", "latent_event", "latent_project", "latent_version", "aggregation"];
  const COLOR = { one_to_one: "#8b8b95", other: "#5f5b6e", latent_time: "#338ced", latent_event: "#e76624",
    latent_project: "#00a888", latent_version: "#d28e05", aggregation: "#e24d8b" };
  const LAT = new Set(["latent_time", "latent_event", "latent_project", "latent_version", "aggregation"]);
  const R = D.rows;
  const GROUPS = [["전체", () => true], ["Adam", (r) => r.profile === "Adam"], ["Bei", (r) => r.profile === "Bei"],
    ["Victoria", (r) => r.profile === "Victoria"], ["factual retention", (r) => r.task_type === "factual_retention"],
    ["profiling", (r) => r.task_type === "profiling"]];
  const cnt = (rs, f) => rs.filter(f).length;
  const pc = (rs, f) => (rs.length ? (100 * cnt(rs, f) / rs.length) : 0);
  const p1 = (v) => `${v.toFixed(1)}%`;
  const ov = D.overlap.split["전체"].share.split(" ")[0];
  // 분류 기준 원문의 `코드`·**강조** 표기를 화면 글자로 옮긴다(나머지는 이스케이프)
  const md = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  const kpi = (v, l, n) => `<div class="kpi"><b>${v}</b><span>${l}</span><span class="s0-n">${n}</span></div>`;
  const opt = (pairs) => pairs.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("");
  el.innerHTML = `
    <div class="s0-kpis">
      ${kpi(p1(pc(R, (r) => LAT.has(r.connection_type))), "숨은 연결 필요", `${cnt(R, (r) => LAT.has(r.connection_type))} / ${R.length}문항`)}
      ${kpi(p1(pc(R, (r) => r.slide_chart)), "PPT·차트 근거", `${cnt(R, (r) => r.slide_chart)} / ${R.length}문항`)}
      ${kpi(p1(pc(R, (r) => r.decomposable === "no")), "분해로 안 풀림", `${cnt(R, (r) => r.decomposable === "no")} / ${R.length}문항`)}
      ${kpi(`${ov}%`, "근거 겹침(반반 분할)", "무작위 분할 200회 평균")}
    </div>
    <p class="note">풀셋 581문항 · 숨은 연결 필요 = latent_* 다섯 + aggregation · LLM 분류는 JM 수동 검수 전 잠정</p>
    <div class="panel"><h3>연결 유형 구성</h3>
      <p class="sub">그룹마다 connection_type 이 차지하는 비율. 무채색 = 숨은 연결 불필요(one_to_one·other).</p>
      <div id="s0_conn" class="chart"></div>
      <dl class="s0-defs">${CONN.map((c) => `<dt><i style="background:${COLOR[c]}"></i>${c}</dt><dd>${md(D.labels.connection_type[c])}</dd>`).join("")}
        <dt>분해</dt><dd>${md(D.labels.decomposable_q)}<br>${["yes", "partial", "no"].map((k) => `<code>${k}</code> ${md(D.labels.decomposable[k])}`).join("<br>")}</dd></dl>
      <p class="hc-def">라벨 정의 = 분류 기준 원문(<code>${esc(D.labels.source)}</code>)</p></div>
    <div class="panel"><h3>사전 판정 기준 대조</h3>
      <p class="sub">분류 전에 커밋한 기준(result.md §0)에 값을 댄 것. ② 는 분류 기준 정의상 늘 충족된다(결함).</p>
      <div id="s0_crit"></div></div>
    <div class="panel"><h3>질문 간 근거 파일 겹침</h3>
      <p class="sub">반반 분할 = 문항을 스트림·평가로 200번 무작위 분할, 평가 문항이 스트림과 근거 파일을 공유하는 비율.</p>
      <div id="s0_ov"></div></div>
    <div class="panel"><h3>문항별 분류</h3>
      <p class="sub">LLM 분류 결과와 한 줄 근거. [경계] = 판단이 갈려 숨은 연결이 덜 필요한 쪽을 고른 문항. qid 를 누르면 문항 샘플에서 정답·근거 파일·원본을 연다.</p>
      <div class="controls s0-ctl">
        <label for="s0_prof">프로필</label><select id="s0_prof">${opt([["", "전체"], ...HC.PROFILES.map((p) => [p, p])])}</select>
        <label for="s0_task">과제 유형</label><select id="s0_task">${opt([["", "전체"], ["factual_retention", "factual retention"], ["profiling", "profiling"]])}</select>
        <label for="s0_conn_f">연결 유형</label><select id="s0_conn_f">${opt([["", "전체"], ["@lat", "숨은 연결 필요"], ["@non", "숨은 연결 불필요"], ...CONN.map((c) => [c, c])])}</select>
        <label for="s0_dec">분해</label><select id="s0_dec">${opt([["", "전체"], ["yes", "yes"], ["partial", "partial"], ["no", "no"]])}</select>
      </div>
      <div class="controls s0-ctl">
        <label for="s0_find">찾기</label><input id="s0_find" class="hc-find" type="search" placeholder="qid·질문·근거의 낱말 (예: [경계])" autocomplete="off">
        <span class="hc-cnt" id="s0_cnt"></span></div>
      <div id="s0_q" class="s0-scroll"></div></div>
    ${HC.prov(D, "data/exp07_stage0.json", "_research/site/export_exp07.py", ` · 분류 원본 <code>${esc(D.analysis_csv)}</code>`)}`;
  if (!document.getElementById("s0-style")) {
    const s = document.createElement("style"); s.id = "s0-style";
    // 전역 CSS 는 표 셀을 nowrap 으로 둔다 — 문항 표의 글 칸(근거·질문)만 줄바꿈을 허용한다
    s.textContent = `.s0-kpis{display:flex;gap:.8rem;flex-wrap:wrap;margin:0 0 .6rem} .s0-scroll{max-height:560px;overflow:auto}
      .s0-kpis .s0-n{display:block;margin-top:.15rem;font-family:var(--mono);font-size:.7rem;color:var(--muted)}
      #s0_q td:nth-child(n+6){white-space:normal;text-align:left;min-width:16rem;line-height:1.45}
      .s0-defs{display:grid;grid-template-columns:max-content 1fr;gap:.3rem .9rem;margin:.6rem 0 0;font-size:.78rem;line-height:1.5}
      .s0-defs dt{font-family:var(--mono);color:var(--text);white-space:nowrap}
      .s0-defs dt i{display:inline-block;width:.6rem;height:.6rem;border-radius:2px;margin-right:.4rem;vertical-align:-.04rem}
      .s0-defs dd{margin:0;color:var(--muted);max-width:90ch}
      .s0-defs code,.hc-def code{font-family:var(--mono);font-size:.92em;color:var(--text)}
      .s0-ctl{margin:.2rem 0 .6rem}
      .s0-err{color:var(--bad);font-size:.72rem;white-space:nowrap;cursor:help}
      @media (max-width:640px){.s0-defs{grid-template-columns:1fr;gap:.1rem}.s0-defs dd{margin-bottom:.4rem}}`;
    document.head.appendChild(s);
  }
  const names = GROUPS.map(([g, f]) => `${g} (n=${cnt(R, f)})`);
  const traces = CONN.map((c) => ({
    type: "bar", orientation: "h", name: c, y: names, x: GROUPS.map(([, f]) => pc(R.filter(f), (r) => r.connection_type === c)),
    customdata: GROUPS.map(([, f]) => cnt(R.filter(f), (r) => r.connection_type === c)),
    marker: { color: COLOR[c], line: { color: "#1a1a22", width: 2 } }, hovertemplate: `%{y} · ${c}<br>%{x:.1f}% (%{customdata}문항)<extra></extra>`,
  }));
  plot("s0_conn", traces, { barmode: "stack", xaxis: { title: "문항 비율 (%)", range: [0, 100] },
    yaxis: { autorange: "reversed", automargin: true }, legend: { orientation: "h", y: -0.22, traceorder: "normal" } });
  sortableTable("s0_crit", [{ k: "cond", t: "조건", cls: "" }, { k: "rule", t: "기준", cls: "" }, { k: "value", t: "값", cls: "" },
    { k: "okt", t: "충족", cls: "" }], D.criteria.map((c) => ({ ...c, okt: c.ok ? "예" : "아니오" })), "cond", true);
  const S = D.overlap.static, SP = D.overlap.split;
  const ovRows = [...Object.keys(S), "전체"].map((p) => ({ p, n_q: S[p] ? S[p].n_q : R.length, files_multi: S[p] ? S[p].files_multi : "—",
    q_shared: S[p] ? S[p].q_shared : "—", share: SP[p].share, share_f: SP[p].share_f, share_p: SP[p].share_p }));
  sortableTable("s0_ov", [{ k: "p", t: "프로필", cls: "" }, { k: "n_q", t: "문항" }, { k: "files_multi", t: "2문항 이상이 쓰는 파일 %" },
    { k: "q_shared", t: "공유 문항 %" }, { k: "share", t: "반반 분할 공유 %" }, { k: "share_f", t: "└ factual %" }, { k: "share_p", t: "└ profiling %" }],
  ovRows, "p", true);

  // 문항별 분류 표 — 축으로 거르고 낱말로 찾는다(루브릭 B2) · qid 는 문항 샘플로 가는 링크(B3·B4)
  const $ = (s) => el.querySelector(s);
  const qidCell = (v, r) => HC.linkTo("g_hc_samples", "hcq", `${r.profile}:fullset:${v.split("-").pop()}`, esc(v), "문항 샘플에서 열기", "hcqx")
    + (r.issue ? ` <span class="s0-err" title="${HC.attr(r.issue)}">⚠ 데이터 오류</span>` : "");
  const COLS = [{ k: "qid", t: "qid", cls: "", fmt: qidCell }, { k: "task_type", t: "task_type", cls: "" }, { k: "n", t: "근거 파일" },
    { k: "connection_type", t: "connection_type", cls: "" }, { k: "decomposable", t: "분해", cls: "" },
    { k: "connection_reason", t: "근거", cls: "", fmt: (v) => esc(v) }, { k: "question", t: "질문", cls: "", fmt: (v) => esc(v) }];
  const table = () => {
    const prof = $("#s0_prof").value, task = $("#s0_task").value, conn = $("#s0_conn_f").value, dec = $("#s0_dec").value;
    const n = $("#s0_find").value.trim().toLowerCase();
    const rows = R.filter((r) => (!prof || r.profile === prof) && (!task || r.task_type === task) && (!dec || r.decomposable === dec)
      && (!conn || (conn === "@lat" ? LAT.has(r.connection_type) : conn === "@non" ? !LAT.has(r.connection_type) : r.connection_type === conn))
      && (!n || [r.qid, r.question, r.connection_reason, r.decomposable_reason].some((x) => (x || "").toLowerCase().includes(n))));
    $("#s0_cnt").textContent = rows.length === R.length ? `${R.length}문항` : `일치 ${rows.length} / ${R.length}문항`;   // 다른 탭과 같은 표기
    if (!rows.length) { $("#s0_q").innerHTML = `<div class="loading">고른 조건에 맞는 문항이 없다.</div>`; return; }
    sortableTable("s0_q", COLS, rows, "qid", true);
  };
  ["#s0_prof", "#s0_task", "#s0_conn_f", "#s0_dec"].forEach((s) => $(s).addEventListener("change", table));
  $("#s0_find").addEventListener("input", table);
  table();
}

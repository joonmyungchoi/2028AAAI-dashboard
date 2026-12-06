// Exp 05 파일 구성 탭 — 프로필별 파일 수·용량을 모달리티로 나누고, 생성 월 분포와 확장자·요약 표를 그린다 (데이터 data/exp05_files.json)
async function render_exp05_files() {
  const el = document.getElementById("exp05_files");
  const F = await HC.load("exp05_files");
  if (!F) return HC.missing(el, "exp05_files");
  let scope = "fullset";
  el.innerHTML = `
    <div class="controls"><label>범위</label>${HC.seg("hcf-scope", [["fullset", "풀셋"], ["subset", "서브셋"]], scope)}
      <span class="note">풀셋 = 논문 표 2 의 파일 시스템 · 서브셋 = 저자가 따로 낸 작은 판(별도 폴더)</span></div>
    <p class="hc-tip">막대나 표의 수를 누르면 그 파일들이 파일 브라우저에 걸러져 열린다(«모달리티»·«조건» 칸에 남는다).</p>
    <div class="grid-2">
      <div class="panel"><h3>프로필별 파일 수</h3>
        <p class="sub">원본 파일을 모달리티(저자 Gold 의 file_modality 라벨)로 나눠 센다. 기타 = code·data·model·unknown·라벨 없음.</p>
        <div id="hcf_n" class="chart"></div></div>
      <div class="panel"><h3>프로필별 용량</h3>
        <p class="sub">같은 파일들의 디스크 크기 합(GiB).</p>
        <div id="hcf_b" class="chart"></div></div>
    </div>
    <div class="panel"><h3>생성 월 분포</h3>
      <p class="sub">Gold file_info.creation_date 의 연·월로 센다. <span id="hcf_m_note"></span></p>
      <div class="controls"><label for="hcf_prof">프로필</label><select id="hcf_prof">${HC.opts([["all", "전체"], ...HC.PROFILES.map((p) => [p, p])], "all")}</select></div>
      <div id="hcf_m" class="chart"></div></div>
    <div class="grid-2">
      <div class="panel"><h3>확장자</h3>
        <p class="sub">고른 범위의 프로필·확장자별 파일 수와 용량. 모달리티 열은 Gold 라벨 원문이다.</p>
        <div id="hcf_ext" style="max-height:560px;overflow:auto"></div></div>
      <div class="panel"><h3>프로필·범위 요약</h3>
        <p class="sub">근거로 쓰인 파일 = 같은 범위의 문항 하나 이상이 file_path 에 둔 파일.</p>
        <div id="hcf_sum"></div></div>
    </div>
    ${HC.prov(F, "data/exp05_files.json", "_research/site/export_exp05_data.py")}`;

  // 막대·표 수 → 파일 브라우저를 그 프로필·범위·모달리티·조건으로 거른다(고른 파일 hcf 는 지워 목록부터 보이게)
  const toB = (prof, mod, cx) => HC.go("g_hc_browser", "hcfx", `${prof}:${scope}:${mod}:${cx}`, "hcf");
  const lnk = (prof, sc, mod, cx, n) => HC.linkTo("g_hc_browser", "hcfx", `${prof}:${sc}:${mod}:${cx}`, HC.nf(n), "파일 브라우저에서 이 파일들 보기", "hcf");
  const hbar = (id, valOf, unit, digits) => {
    const rows = F.modality.filter((r) => r.scope === scope);
    const traces = HC.MOD_ORDER.map((m) => {
      const x = HC.PROFILES.map((p) => rows.filter((r) => r.profile === p && HC.modGroup(r.modality) === m).reduce((a, r) => a + valOf(r), 0));
      return { type: "bar", orientation: "h", name: m, y: HC.PROFILES, x, marker: { color: HC.MOD_COLOR[m], line: { color: HC.SURFACE, width: 2 } },
        hovertemplate: `%{y} · ${m}<br>%{x:,.${digits}f} ${unit}<extra></extra>` };
    }).filter((t) => t.x.some((v) => v > 0));
    plot(id, traces, { barmode: "stack", xaxis: { title: unit }, yaxis: { autorange: "reversed", automargin: true },
      legend: { orientation: "h", y: -0.22, traceorder: "normal" } });
    HC.onPick(id, (p) => toB(p.y, p.data.name, ""));
  };
  const monthChart = () => {
    const prof = el.querySelector("#hcf_prof").value;
    const rows = F.month.filter((r) => r.scope === scope && (prof === "all" || r.profile === prof));
    const noDate = rows.filter((r) => r.month === "날짜 없음").reduce((a, r) => a + r.n, 0);
    el.querySelector("#hcf_m_note").innerHTML = noDate ? `생성 날짜가 없는 파일 ${lnk(prof, scope, "all", "month:", noDate)}개는 뺐다.` : "";
    const months = [...new Set(rows.map((r) => r.month).filter((m) => m !== "날짜 없음"))].sort();
    const traces = HC.MOD_ORDER.map((m) => ({
      type: "bar", name: m, x: months.map((mo) => mo + "-01"), customdata: months,
      y: months.map((mo) => rows.filter((r) => r.month === mo && HC.modGroup(r.modality) === m).reduce((a, r) => a + r.n, 0)),
      marker: { color: HC.MOD_COLOR[m], line: { color: HC.SURFACE, width: 1 } },
      hovertemplate: `%{x|%Y-%m} · ${m}<br>%{y:,} 개<extra></extra>`,
    })).filter((t) => t.y.some((v) => v > 0));
    plot("hcf_m", traces, { barmode: "stack", xaxis: { type: "date", title: "생성 월" }, yaxis: { title: "파일 수" },
      legend: { orientation: "h", y: -0.22, traceorder: "normal" } });
    HC.onPick("hcf_m", (p) => toB(prof, p.data.name, `month:${p.customdata}`));
  };
  const draw = () => {
    hbar("hcf_n", (r) => r.n, "개", 0);
    hbar("hcf_b", (r) => HC.gib(r.bytes), "GiB", 2);
    monthChart();
    sortableTable("hcf_ext", [
      { k: "profile", t: "프로필", cls: "" }, { k: "ext", t: "확장자", cls: "" }, { k: "modality", t: "모달리티", cls: "" },
      { k: "n", t: "파일 수", fmt: (v, r) => lnk(r.profile, r.scope, "all", `ext:${r.ext}/${r.modality}`, v) }, { k: "mb", t: "용량 MB", fmt: (v) => fmt(v, 1) },
    ], F.ext.filter((r) => r.scope === scope).map((r) => ({ ...r, mb: r.bytes / 2 ** 20 })), "n", false);
  };
  // 요약 표는 범위 토글과 무관하게 두 범위를 한 표에 싣는다
  sortableTable("hcf_sum", [
    { k: "profile", t: "프로필", cls: "" }, { k: "scope_name", t: "범위", cls: "" }, { k: "n_files", t: "파일 수", fmt: (v, r) => lnk(r.profile, r.scope, "all", "", v) },
    { k: "gib", t: "용량 GiB", fmt: (v) => fmt(v, 2) }, { k: "n_cited", t: "근거로 쓰인 파일", fmt: (v, r) => lnk(r.profile, r.scope, "all", "cited:1", v) },
    { k: "n_uncited", t: "근거로 안 쓰인 파일", fmt: (v, r) => lnk(r.profile, r.scope, "all", "cited:0", v) },
  ], F.summary.map((s) => ({ ...s, scope_name: HC.SCOPE_NAME[s.scope], gib: HC.gib(s.bytes) })), "n_files", false);
  HC.wireSeg(el, "hcf-scope", (v) => { scope = v; draw(); });
  el.querySelector("#hcf_prof").addEventListener("change", monthChart);
  draw();
}

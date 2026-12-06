// Exp 10 HippoCamp 약점 분석 탭 — r1(Qwen3.5-4B) 오답을 처리 단계별 수(막대)와 문항 속성별 Acc(표)로 보인다 (데이터 data/exp10_stage.json)
async function render_exp10_stage() {
  const el = document.getElementById("exp10_stage");
  const d = await getJSON("data/exp10_stage.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/exp10_stage.json 없음 — python3 -I _research/10_hippocamp_weakness/scripts/stage_breakdown.py</div>`; return; }
  const ST = ["X", "L", "S", "P", "E", "W"];
  const F = d.by_qa.factual_retention, P = d.by_qa.profiling, A = d.attrs.factual_retention;
  el.innerHTML = `
    <div class="panel"><h3>오답 — 처음 실패한 단계</h3>
      <p class="sub">Exp 05 r1(Qwen3.5-4B 터미널 에이전트 · 판정 Qwen3.5-9B)의 오답을 도구 호출 기록으로 처음 실패한 단계 하나에 배정한 수 — 사실 기억 ${F.wrong}/${F.n} · 프로파일링 ${P.wrong}/${P.n}.
        X 끊김(궤적 없음) · L 못 봄(근거 파일 경로가 어떤 도구 출력에도 안 나옴) · S 봤는데 안 엶 · P 근거 파일 일부만 엶 · E 다 열고 20스텝 소진 · W 다 열고 답했는데 틀림.
        «열었다» = return_txt·return_img·return_ori·return_metadata 를 그 경로로 불러 오류 없이 받음.</p>
      <div id="e10_st" class="chart chart-md"></div></div>
    <div class="panel"><h3>문항 속성별 Acc — 사실 기억</h3>
      <p class="sub">속성 값마다 문항 수 · 맞음 · Acc(%). 판정 = 표본 20 이상이고 Acc 의 95% 윌슨 구간이 사실 기억 전체 Acc ${fmt(A.base_acc, 1)}(${F.ok}/${F.n}) 보다 통째로 위면 강점 · 아래면 약점(plan 사전 기준). 모달·요구 능력은 한 문항이 값 여러 개를 가질 수 있다. 연결 유형·분해 가능·요구 능력 = Exp 07 문항 분류.</p>
      <div id="e10_attr"></div></div>`;
  const NAME = d.stage_name;
  plot("e10_st", [
    { x: ST.map((s) => `${s}<br>${NAME[s]}`), y: ST.map((s) => F.stages[s].n), name: "사실 기억", type: "bar", marker: { color: PALETTE.blue },
      customdata: ST.map((s) => fmt(F.stages[s].share, 1)), hovertemplate: "사실 기억 %{y}문항 · 오답의 %{customdata}%<extra></extra>" },
    { x: ST.map((s) => `${s}<br>${NAME[s]}`), y: ST.map((s) => P.stages[s].n), name: "프로파일링", type: "bar", marker: { color: PALETTE.violet },
      customdata: ST.map((s) => fmt(P.stages[s].share, 1)), hovertemplate: "프로파일링 %{y}문항 · 오답의 %{customdata}%<extra></extra>" }],
    { barmode: "group", yaxis: { title: "오답 문항 수" }, xaxis: { tickangle: 0 }, legend: { orientation: "h", y: 1.12 } });
  const LABEL = { prof: "프로필", mods_any: "근거 모달(묶음)", mods: "근거 모달", n_ground: "근거 파일 수", conn: "연결 유형", decomp: "분해 가능", search: "요구 능력 · 검색", perc: "요구 능력 · 지각", reas: "요구 능력 · 추론", source: "출처" };
  const rows = [];
  Object.keys(LABEL).forEach((k) => (A[k] || []).forEach((t) => rows.push({ attr: LABEL[k], val: t.v || "(빈칸 · 저자 작성)", n: t.n, ok: t.ok, acc: t.acc, verdict: t.verdict, _i: rows.length })));
  sortableTable("e10_attr", [{ k: "attr", t: "속성", cls: "" }, { k: "val", t: "값", cls: "" }, { k: "n", t: "문항" }, { k: "ok", t: "맞음" },
    { k: "acc", t: "Acc", fmt: (v) => fmt(v, 1) }, { k: "verdict", t: "판정", cls: "" }], rows, "_i", true);
}

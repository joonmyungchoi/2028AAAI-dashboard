// Exp 06 DocAtlas 약점 분석 탭 — 4B 재평가 오답을 처리 단계별 수(막대)와 문항 속성별 Acc(표)로 보인다 (데이터 data/exp06_stage.json)
async function render_exp06_stage() {
  const el = document.getElementById("exp06_stage");
  const d = await getJSON("data/exp06_stage.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/exp06_stage.json 없음 — DocAtlas-Harness/.venv/bin/python -I _research/06_docatlas_weakness/scripts/stage_breakdown.py</div>`; return; }
  const ST = [["L", "찾기 실패", "찾기 실패"], ["R", "띄웠는데 안 읽음", "안 읽음"], ["A", "다 읽고 Not answerable", "답 없음이라 답함"], ["V", "시각 근거인데 이미지 못 받음", "이미지 없음"],
    ["P", "다 읽고(이미지도 받고) 틀림", "읽고 틀림"], ["근거 쪽 없음", "근거 쪽 메타데이터 없음", "메타데이터 없음"], ["H", "답 없는 문항에 답을 지어냄", "답을 지어냄"]];
  el.innerHTML = `
    <div class="panel"><h3>오답 — 처음 실패한 단계</h3>
      <p class="sub">Exp 04 수정 11 재평가(Qwen3.5-4B · ${d.n}문항)의 오답 ${d.wrong}개(점수 0.5 미만)를 도구 호출 기록으로 처음 실패한 단계 하나에 배정한 수. 찾기 = search 가 고른 노드 쪽 범위 · 읽기 = 성공한 read · 시각 근거 = 근거 종류에 Chart·Figure. H 만 답 없는 문항.</p>
      <div id="e6_st" class="chart chart-md"></div></div>
    <div class="panel"><h3>문항 속성별 Acc</h3>
      <p class="sub">속성 값마다 문항 수 · Acc(점수 0.5 이상 비율 %) · 오답 수. 근거 종류·근거 쪽 수·개수 세기(질문이 «how many» 로 시작)는 답 있는 문항만. 문서 쪽수 4분위 경계 ${d.len_quartiles.join(" · ")}쪽.</p>
      <div id="e6_attr"></div></div>
    <div class="panel"><h3>라운드 2 — 찾기 오라클(근거 쪽 힌트)</h3>
      <p class="sub">답 있고 근거 쪽이 있는 847문항에서 질문 뒤에 정답 메타데이터의 근거 쪽 번호 한 줄을 붙여(로컬 수정 12) r4 와 같은 설정으로 다시 푼 결과. 막대 = r4 에서 그 단계였던 문항 수와 그중 오라클에서 맞은 수(점수 ≥0.5). 단계는 위 카드와 같은 규칙.</p>
      <div id="e6_or" class="chart chart-md"></div><div id="e6_or_t"></div></div>`;
  plot("e6_st", [{ x: ST.map((s) => `${s[0]}<br>${s[2]}`), y: ST.map((s) => d.stage[s[0]] || 0), customdata: ST.map((s) => s[1]), type: "bar", marker: { color: PALETTE.blue },
    hovertemplate: "%{customdata}<br>오답 %{y}<extra></extra>" }], { yaxis: { title: "오답 문항 수" }, xaxis: { tickangle: 0 } });
  const rows = [];
  Object.entries(d.tables).forEach(([t, tb]) => Object.entries(tb).forEach(([k, v]) => rows.push({ attr: t, val: k, ...v, _i: rows.length })));
  sortableTable("e6_attr", [{ k: "attr", t: "속성", cls: "" }, { k: "val", t: "값", cls: "" }, { k: "n", t: "문항" }, { k: "acc", t: "Acc", fmt: (v) => fmt(v, 1) }, { k: "wrong", t: "오답" }],
    rows, "_i", true);
  const o = await getJSON("data/exp06_oracle.json?t=" + Date.now());
  if (!o) { document.getElementById("e6_or").innerHTML = `<div class="loading">data/exp06_oracle.json 없음 — DocAtlas-Harness/.venv/bin/python -I _research/06_docatlas_weakness/scripts/oracle_compare.py</div>`; return; }
  const OS = [["OK", "r4 맞음"], ["L", "찾기 실패"], ["R", "안 읽음"], ["A", "답 없음이라 답함"], ["V", "이미지 없음"], ["P", "읽고 틀림"]];
  const xs = OS.map((s) => `${s[0]}<br>${s[1]}`);
  plot("e6_or", [
    { x: xs, y: OS.map((s) => o.by_base_stage[s[0]].n), name: "r4 문항 수", type: "bar", marker: { color: PALETTE.muted }, hovertemplate: "r4 문항 %{y}<extra></extra>" },
    { x: xs, y: OS.map((s) => o.by_base_stage[s[0]].oracle_ok), name: "오라클에서 맞음", type: "bar", marker: { color: PALETTE.blue }, hovertemplate: "오라클 맞음 %{y}<extra></extra>" }],
    { barmode: "group", yaxis: { title: "문항 수" }, xaxis: { tickangle: 0 }, legend: { orientation: "h", y: 1.12 } });
  const f1 = o.flip_r1_r4, f2 = o.flip_r4_oracle;
  sortableTable("e6_or_t", [{ k: "m", t: "같은 847문항", cls: "" }, { k: "b", t: "r4 기준선", cls: "" }, { k: "o", t: "찾기 오라클", cls: "" }], [
    { m: "맞음 (점수 ≥0.5)", b: o.base_correct, o: o.oracle_correct, _i: 0 },
    { m: "Acc (≥0.5)", b: fmt(o.base_acc, 1), o: fmt(o.oracle_acc, 1), _i: 1 },
    { m: "채점기 평균", b: fmt(o.base_mean, 1), o: fmt(o.oracle_mean, 1), _i: 2 },
    { m: "근거 쪽을 다 read 한 문항 %", b: fmt(o.base_all_ev_read_pct, 1), o: fmt(o.all_ev_read_pct, 1), _i: 3 },
    { m: "문항당 성공한 read", b: fmt(o.reads_per_q.base, 2), o: fmt(o.reads_per_q.oracle, 2), _i: 4 },
    { m: "앞 실행 맞음 → 틀림", b: `${f1.right_to_wrong} / ${f1.right_n} (첫 본 평가→r4)`, o: `${f2.right_to_wrong} / ${f2.right_n} (r4→오라클)`, _i: 5 },
    { m: "앞 실행 틀림 → 맞음", b: `${f1.wrong_to_right} / ${f1.wrong_n} (첫 본 평가→r4)`, o: `${f2.wrong_to_right} / ${f2.wrong_n} (r4→오라클)`, _i: 6 }], "_i", true);
}

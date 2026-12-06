// Exp 04 DocAtlas 재현 탭 — 본 평가·수정 11 재평가(Qwen3.5-4B · 학습 없음)의 근거 종류별 Acc 를 논문 Table 1 두 행과 나란히, 몫별 Acc·오답 단계를 표로 (데이터 data/exp04_report.json)
async function render_exp04_report() {
  const el = document.getElementById("exp04_report");
  const d = await getJSON("data/exp04_report.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/exp04_report.json 없음 — DocAtlas-Harness/.venv/bin/python -I _research/site/export_exp04.py</div>`; return; }
  el.innerHTML = `
    <div class="panel"><h3>MMLongBench-Doc Acc — 근거 종류별</h3>
      <p class="sub">막대 = 이 실험(정책 Qwen3.5-4B · 보조·트리·답 추출 Qwen3.5-35B-A3B · ${d.n}문항) — 첫 본 평가 / 수정 11 재평가(read 가 쪽 번호의 따옴표·대괄호를 지움 · 바뀐 것은 이것 하나). 마름모 = 논문 Table 1 DocAtlas w/ Qwen3.5-4B(보조 GPT-5.4) · 원 = 논문 Table 1 직접 입력 Qwen3.5-4B. TXT 본문 · LAY 레이아웃 · CHA 차트 · TAB 표 · FIG 그림 · UNA 답 없는 문항 · Acc 전체 정확도 · F1 답 있음/없음 F1(%).</p>
      <div id="e4r_acc" class="chart chart-md"></div></div>
    <div class="grid-2">
      <div class="panel"><h3>몫별 Acc</h3>
        <p class="sub">본 평가를 고유 (문서, 질문) 순서로 4몫에 나눠 돌린 각 몫의 Acc(%) — 첫 본 평가 / 수정 11 재평가(같은 몫 나눔). 데이터 생성 ${esc(d.generated_at)}.</p>
        <div id="e4r_sh"></div></div>
      <div class="panel"><h3>답 있는 문항 — 근거 쪽을 읽었나</h3>
        <p class="sub">정답 근거 쪽(evidence_pages)이 read 로 성공해 읽은 쪽에 모두/일부/전혀 들어 있었는지별 문항 수. read 가 인자를 거절한 호출은 읽은 것으로 세지 않는다. 첫 본 평가 — read ${d.ends.reads}회 중 거절 ${d.ends.bad_reads}회 · 빈 최종 답 ${d.ends.empty}문항(50턴 소진 ${d.ends.max_turns}). 수정 11 재평가 — read ${d.ends_r4.reads}회 중 거절 ${d.ends_r4.bad_reads}회 · 빈 최종 답 ${d.ends_r4.empty}문항(50턴 소진 ${d.ends_r4.max_turns}).</p>
        <div id="e4r_stage"></div></div>
    </div>`;
  const x = d.rows.map((r) => r.k);
  plot("e4r_acc", [
    { x, y: d.rows.map((r) => r.ours), type: "bar", name: "첫 본 평가", marker: { color: PALETTE.muted }, hovertemplate: "%{x}<br>첫 본 평가 %{y}<extra></extra>" },
    { x, y: d.rows.map((r) => r.ours_r4), type: "bar", name: "수정 11 재평가", marker: { color: PALETTE.blue }, hovertemplate: "%{x}<br>수정 11 재평가 %{y}<extra></extra>" },
    { x, y: d.rows.map((r) => r.paper), mode: "markers", name: "논문 DocAtlas 4B", marker: { color: PALETTE.acc, size: 11, symbol: "diamond" }, hovertemplate: "%{x}<br>논문 DocAtlas %{y}<extra></extra>" },
    { x, y: d.rows.map((r) => r.direct), mode: "markers", name: "논문 직접 입력 4B", marker: { color: PALETTE.violet, size: 9 }, hovertemplate: "%{x}<br>논문 직접 입력 %{y}<extra></extra>" },
  ], { barmode: "group", yaxis: { title: "%", range: [0, 85] }, legend: { orientation: "h", y: 1.12 } });
  sortableTable("e4r_sh", [{ k: "shard", t: "몫" }, { k: "n", t: "문항" }, { k: "acc", t: "첫 본 평가 Acc", fmt: (v) => fmt(v, 1) }, { k: "acc_r4", t: "수정 11 재평가 Acc", fmt: (v) => fmt(v, 1) }],
    d.shards, "shard", true);
  sortableTable("e4r_stage", [{ k: "stage", t: "근거 쪽", cls: "" }, { k: "right", t: "첫 본 평가 맞음" }, { k: "wrong", t: "첫 본 평가 틀림" }, { k: "right_r4", t: "재평가 맞음" }, { k: "wrong_r4", t: "재평가 틀림" }],
    d.stage.map((r, i) => ({ ...r, _i: i })), "_i", true);
}

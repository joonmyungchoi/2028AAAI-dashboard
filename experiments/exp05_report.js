// Exp 05 HippoCamp 재현 탭 — 풀셋 r1(Qwen3.5-4B)의 Acc·근거 파일 F1 을 표 2 Terminal Agent(Qwen3-VL-8B) 값과 나란히, 종료 사유를 표로 (데이터 data/exp05_report.json)
async function render_exp05_report() {
  const el = document.getElementById("exp05_report");
  const d = await getJSON("data/exp05_report.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/exp05_report.json 없음 — python3 -I _research/site/export_exp05.py</div>`; return; }
  el.innerHTML = `
    <div class="grid-2">
      <div class="panel"><h3>정확도 Acc</h3>
        <p class="sub">프로필·질문 유형마다 r1(막대)과 표 2 Terminal Agent · Qwen3-VL-8B(마름모). Acc = 판정 모델(Qwen3.5-9B)이 정답과 같은 뜻이라고 본 문항 비율(%). Overall = 세 프로필 단순 평균(표 2 방식).</p>
        <div id="e5r_acc" class="chart chart-md"></div></div>
      <div class="panel"><h3>근거 파일 F1</h3>
        <p class="sub">에이전트가 명령에 쓴 파일과 정답 근거 파일의 파일 단위 F1(%) — 저자 evaluate.py 계산 그대로. 끊긴 문항은 0.</p>
        <div id="e5r_f1" class="chart chart-md"></div></div>
    </div>
    <div class="panel"><h3>프로필·유형별 값</h3>
      <p class="sub">문항 = 그 칸의 문항 수. 사실 기억 = 파일에 적힌 사실 찾기 · 프로파일링 = 여러 파일의 단서로 사용자 성향·일정 추론. 데이터 생성 ${esc(d.generated_at)}.</p>
      <div id="e5r_tbl"></div></div>
    <div class="panel"><h3>종료 사유</h3>
      <p class="sub">문항 수. 20스텝 소진 = 최대 스텝까지 답을 안 냄 · 문맥 초과 = 대화가 131,072토큰을 넘어 API 오류 · 미디어 디코딩 상한 = 동영상 원본이 vLLM 요청당 상한을 넘음. 끊긴 문항(뒤 둘)은 저자 래퍼가 답·연 파일을 비워 저장한다. 형식 오류 문항 = 도구 호출 JSON 이 한 번이라도 깨진 문항.</p>
      <div id="e5r_end"></div></div>`;
  const types = ["사실 기억", "프로파일링"];
  const draw = (div, key, ytitle) => {
    const tr = [];
    types.forEach((t, i) => {
      const rs = d.rows.filter((r) => r.qa === t);
      const x = rs.map((r) => `${t} · ${r.prof}`);
      tr.push({ x, y: rs.map((r) => r[key]), type: "bar", name: `r1 · ${t}`, marker: { color: i ? PALETTE.violet : PALETTE.blue },
        hovertemplate: "%{x}<br>r1 %{y}<extra></extra>" });
      tr.push({ x, y: rs.map((r) => r[key + "_paper"]), mode: "markers", name: i ? "표 2 Qwen3-VL-8B" : "표 2 Qwen3-VL-8B ",
        showlegend: i === 0, marker: { color: PALETTE.acc, size: 11, symbol: "diamond" }, hovertemplate: "%{x}<br>표 2 %{y}<extra></extra>" });
    });
    plot(div, tr, { yaxis: { title: ytitle, range: [0, 70] }, xaxis: { tickangle: -35 }, margin: { b: 110 }, legend: { orientation: "h", y: 1.1 } });
  };
  draw("e5r_acc", "acc", "Acc %");
  draw("e5r_f1", "f1", "F1 %");
  sortableTable("e5r_tbl", [
    { k: "qa", t: "유형", cls: "" }, { k: "prof", t: "프로필", cls: "" }, { k: "n", t: "문항" },
    { k: "acc", t: "Acc · r1", fmt: (v) => fmt(v, 1) }, { k: "acc_paper", t: "Acc · 표 2", fmt: (v) => fmt(v, 1) },
    { k: "f1", t: "F1 · r1", fmt: (v) => fmt(v, 1) }, { k: "f1_paper", t: "F1 · 표 2", fmt: (v) => fmt(v, 1) },
  ], d.rows.map((r, i) => ({ ...r, _i: i })), "_i", true);
  sortableTable("e5r_end", [
    { k: "prof", t: "프로필", cls: "" }, { k: "n", t: "문항" },
    ...d.end_keys.map((e) => ({ k: e, t: e === "답" ? "답 냄" : e })), { k: "fmt_q", t: "형식 오류 문항" },
  ], d.ends.map((r, i) => ({ ...r, _i: i })), "_i", true);
}

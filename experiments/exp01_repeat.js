// Exp 01 반복 재현 탭 — 오픈 웨이트 백본을 시드만 바꿔 돌린 결과(정확도 · 문항별 정오 일치 · 정답 문서 도달 · 턴 수별 정답)를 그린다. 그리는 코드는 renderRepeat 하나고 백본마다 데이터 파일만 다르다(exp01_repeat.json = Qwen3.5-9B · exp01_repeat27.json = Qwen3.8-27B 4비트판)
// 실행이 하나뿐이면(R2 전) 두 실행을 견주는 카드(문항별 정오 일치 · 뒤집힌 문항 …)는 그리지 않는다. 실행이 아직 없으면(runs 가 빈 배열) emptyTab(waiting) 을 그린다
// P = 차트·표의 DOM id 앞머리(백본마다 달라야 한다 — 두 갈래가 한 페이지에 함께 있다)
async function renderRepeat(id, file, P, waiting) {
  const el = document.getElementById(id);
  const d = await getJSON(file + "?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">${file} 없음 — python3 -I _research/site/export_exp01.py</div>`; return; }
  if (!d.runs.length) { emptyTab(id, waiting); return; }
  const R = d.runs, two = R.length === 2, [a, b] = R, c = d.cells, f = d.flip, ft = d.flip_turns, rc = d.reach;
  const runName = (r) => `${r.name} (시드 ${r.seed})`;
  const runRow = (lab, k, g = (v) => v) => `<tr><td>${lab}</td>${R.map((r) => `<td class="num">${g(r[k], r)}</td>`).join("")}</tr>`;
  const reachRows = rc ? [...rc.rows, rc.pub] : [];
  const pairCards = two ? `
    <div class="grid-2">
      <div class="panel"><h3>문항별 정오 일치</h3>
        <p class="sub">100문항을 두 실행의 정오로 나눈 수. 뒤집힌 문항 = 한 실행만 맞힌 문항.</p>
        <div class="tbl-wrap"><table>
          <thead><tr><th></th><th>${b.name} 맞힘</th><th>${b.name} 틀림</th></tr></thead>
          <tbody><tr><td>${a.name} 맞힘</td><td class="num">${c.both}</td><td class="num">${c.r1_only}</td></tr>
                 <tr><td>${a.name} 틀림</td><td class="num">${c.r2_only}</td><td class="num">${c.neither}</td></tr></tbody></table></div>
        <div class="tbl-wrap" style="margin-top:.8rem"><table>
          <thead><tr><th>항목</th><th>판정 모델 기준</th><th>판정 오류 제외</th></tr></thead>
          <tbody>
            <tr><td>뒤집힌 문항</td><td class="num">${f.judge.n}</td><td class="num">${f.excl.n}</td></tr>
            <tr><td>뒤집힘 비율 %</td><td class="num" title="95% 구간 ${fmt(f.judge.lo, 1)}–${fmt(f.judge.hi, 1)}">${fmt(f.judge.rate, 1)}</td><td class="num" title="95% 구간 ${fmt(f.excl.lo, 1)}–${fmt(f.excl.hi, 1)}">${fmt(f.excl.rate, 1)}</td></tr>
            <tr><td>McNemar 정확 검정 p</td><td class="num">${fmt(f.judge.mcnemar_p, 3)}</td><td class="num">${fmt(f.excl.mcnemar_p, 3)}</td></tr>
            <tr><td>표집 표준편차(점)</td><td class="num">${fmt(f.judge.sd, 1)}</td><td class="num">${fmt(f.excl.sd, 1)}</td></tr>
          </tbody></table></div>
        <p class="note">판정 오류로 뺀 문항 — ${esc(Object.entries(f.judge_error).map(([q, r]) => `${q}(${r})`).join(" · ") || "없음")}. 사전 기준 — McNemar p ≥ 0.05 · 판정 오류 제외 뒤집힘 비율 ≤ 20%.</p>
        <p class="note">견줄 선 — 두 실행이 문항마다 무관할 때 ${fmt(f.indep, 1)}% · 문항마다 같을 때 ${fmt(f.same, 1)}%.</p></div>
      <div class="panel"><h3>뒤집힌 문항에서 틀린 쪽이 끝난 방식</h3>
        <p class="sub">판정 오류를 뺀 뒤집힌 ${ft.n}문항. 틀린 쪽 실행의 최종 답을 판정 모델이 뽑은 답과 턴 수로 나눴다.</p>
        <div class="tbl-wrap"><table>
          <thead><tr><th>틀린 쪽의 끝</th><th>문항</th><th>${a.name} 이 틀린 쪽</th><th>${b.name} 가 틀린 쪽</th></tr></thead>
          <tbody>${d.nature.map((n) => `<tr><td>${esc(n.end)}</td><td class="num">${n.n}</td><td class="num">${n.r1_lost}</td><td class="num">${n.r2_lost}</td></tr>`).join("")}</tbody></table></div>
        <div class="tbl-wrap" style="margin-top:.8rem"><table>
          <thead><tr><th>뒤집힌 문항에서 쓴 턴</th><th>맞힌 쪽</th><th>틀린 쪽</th></tr></thead>
          <tbody><tr><td>턴 중앙값</td><td class="num">${ft.win_med}</td><td class="num">${ft.lose_med}</td></tr></tbody></table></div>
        <p class="note">맞힌 쪽이 턴을 덜 쓴 문항 ${ft.win_fewer} / ${ft.n}.</p></div>
    </div>` : "";
  const reachCards = rc ? `
    <div class="grid-2">
      <div class="panel"><h3>정답 문서 도달</h3>
        <p class="sub">도달 = 궤적의 도구 호출·결과에 정답 문서의 파일 경로가 하나 이상 나옴. 공개 Lite(GPT-5.4 nano)는 같은 표본 중 ${rc.n_pub}문항.</p>
        <div class="tbl-wrap"><table>
          <thead><tr><th>실행</th><th>문항</th><th>도달</th><th>도달하고 정답</th><th>도달 못 함</th><th>도달 못 하고 정답</th></tr></thead>
          <tbody>${reachRows.map((r) => `<tr><td>${esc(r.name)}</td><td class="num">${r.n}</td><td class="num">${r.reach}</td><td class="num">${r.reach_ok}</td><td class="num">${r.noreach}</td><td class="num">${r.noreach_ok}</td></tr>`).join("")}</tbody></table></div>
        <div class="tbl-wrap" style="margin-top:.8rem"><table>
          <thead><tr><th>${esc(d.short)} 가 도달한 실행 수</th><th>문항</th><th>공개 Lite 도달</th><th>공개 Lite 정답</th></tr></thead>
          <tbody>${rc.by_runs.map((r) => `<tr><td class="num">${r.k}</td><td class="num">${r.n}</td><td class="num">${r.lite_reach}</td><td class="num">${r.lite_ok}</td></tr>`).join("")}</tbody></table></div>
        ${two ? `<p class="note">두 실행의 도달 — 둘 다 ${rc.pair.both} · ${a.name} 만 ${rc.pair.r1_only} · ${b.name} 만 ${rc.pair.r2_only} · 둘 다 못 함 ${rc.pair.neither}.</p>` : ""}</div>
      ${two ? `<div class="panel"><h3>뒤집힌 문항의 정답 문서 도달</h3>
        <p class="sub">판정 오류를 뺀 뒤집힌 ${ft.n}문항. 행 = 맞힌 쪽 궤적이 띄운 정답 문서, 열 = 틀린 쪽 궤적이 띄운 정답 문서.</p>
        <div class="tbl-wrap"><table>
          <thead><tr><th>맞힌 쪽 ＼ 틀린 쪽</th><th>못 띄움</th><th>일부</th><th>전부</th></tr></thead>
          <tbody>${rc.flip.map((r) => `<tr><td>${esc(r.win)}</td><td class="num">${r["못 띄움"]}</td><td class="num">${r["일부"]}</td><td class="num">${r["전부"]}</td></tr>`).join("")}</tbody></table></div></div>` : ""}
    </div>` : "";
  el.innerHTML = `
    <div class="grid-2">
      <div class="panel"><h3>정확도</h3>
        <p class="sub">판정 모델이 정답으로 본 문항 ÷ 100. 오차 막대는 95% 윌슨 구간. 오른쪽 막대는 같은 100문항의 저자 Lite 공개 궤적(백본이 달라 참고값).</p>
        <div id="${P}acc" class="chart"></div></div>
      <div class="panel"><h3>실행별 수치</h3>
        <p class="sub">완주 = 오류 없이 끝난 문항. 턴 상한은 300. 95% 구간은 값에 마우스를 올리면 나온다. 데이터 생성 ${esc(d.generated_at)}.</p>
        <div class="tbl-wrap"><table>
          <thead><tr><th>항목</th>${R.map((r) => `<th>${runName(r)}</th>`).join("")}</tr></thead>
          <tbody>
            ${runRow("완주", "completed")}${runRow("미완(result.json 없음)", "unfinished")}${runRow("실행기 크래시(write ENOBUFS)", "crash")}
            ${runRow("정답 판정", "correct")}${runRow("그중 정답 파일을 읽은 문항", "answer_file")}${runRow("정확도 %", "acc", (v, r) => `<span title="95% 구간 ${fmt(r.lo, 1)}–${fmt(r.hi, 1)}">${fmt(v, 1)}</span>`)}
            ${runRow("턴 상한에 걸린 문항", "cap")}${runRow("최종 답이 빈 문항", "empty")}
            ${runRow("턴 중앙값", "turn_med")}${runRow("도구 호출 중앙값", "tool_med")}
            ${runRow("문항당 소요 분 중앙값", "wall_med")}${runRow("문항당 소요 분 최대", "wall_max")}
          </tbody></table></div>
        <p class="note">정답 파일을 읽은 문항 = 궤적이 코퍼스 폴더 밖의 벤치마크 정답 파일을 연 문항.</p></div>
    </div>${pairCards}${reachCards}
    <div class="panel"><h3>쓴 턴 수별 정답</h3>
      <p class="sub">완주 문항을 쓴 턴 수로 나눈 구간별 정답률. 막대 위 글자는 정답 수 / 문항 수. 턴 수는 문제의 성질이 아니라 실행의 결과다.</p>
      <div id="${P}turn" class="chart"></div></div>
    <div class="panel"><h3>문항별 표</h3>
      <p class="sub">문항 번호 · ${two ? "두 실행의 정오" : "정오"} · 쓴 턴 · 끝난 방식. 열 제목을 누르면 정렬된다.</p>
      <div id="${P}tbl" style="max-height:440px;overflow:auto"></div></div>`;
  const COL = [PALETTE.blue, PALETTE.violet];
  const bars = [...R.map((r, i) => ({ name: runName(r), acc: r.acc, lo: r.lo, hi: r.hi, col: COL[i] })), { ...d.ref, col: PALETTE.muted }];
  plot(P + "acc", [{
    x: bars.map((r) => r.name), y: bars.map((r) => r.acc), type: "bar",
    marker: { color: bars.map((r) => r.col) },
    error_y: { type: "data", symmetric: false, array: bars.map((r) => r.hi - r.acc), arrayminus: bars.map((r) => r.acc - r.lo), color: PALETTE.text, thickness: 1.4 },
    text: bars.map((r) => fmt(r.acc, 1)), textposition: "inside", insidetextanchor: "start", textfont: { color: "#fff" },
    hovertemplate: "%{x}<br>%{y}%<extra></extra>",
  }], { yaxis: { title: "정확도 %", range: [0, 100] } });
  const tb = d.turn_bins, pct = (ok, n) => (n ? 100 * ok / n : 0);
  plot(P + "turn", R.map((r, i) => { const k = r.name.toLowerCase(); return {
    x: tb.map((t) => t.bin), y: tb.map((t) => pct(t[k + "_ok"], t[k + "_n"])), type: "bar", name: runName(r), marker: { color: COL[i] },
    text: tb.map((t) => `${t[k + "_ok"]}/${t[k + "_n"]}`), textposition: "outside", cliponaxis: false,
    hovertemplate: "턴 %{x}<br>%{text} = %{y:.1f}%<extra></extra>",
  }; }), { barmode: "group", yaxis: { title: "정답률 %", range: [0, 100] }, xaxis: { title: "쓴 턴 수" }, legend: { orientation: "h", y: 1.1 } });
  const ox = (v) => (v ? `<span class="badge ok">맞힘</span>` : `<span class="badge no">틀림</span>`);
  const ks = R.map((r) => [r.name.toLowerCase(), r.name]);
  sortableTable(P + "tbl", [
    { k: "qid", t: "문항" }, ...ks.map(([k, n]) => ({ k, t: n, fmt: ox })),
    ...ks.map(([k, n]) => ({ k: k + "_turns", t: `${n} 턴`, fmt: (v) => (v == null ? "—" : v) })),
    ...ks.map(([k, n]) => ({ k: k + "_end", t: `${n} 끝`, cls: "" })),
    ...(two ? [{ k: "judge_error", t: "판정 오류", cls: "" }] : []),
  ], d.per_query.map((r) => ({ ...r })), "qid", true);
}
async function render_exp01_repeat() { return renderRepeat("exp01_repeat", "data/exp01_repeat.json", "e1p_"); }

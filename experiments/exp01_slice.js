// Exp 01 유형 분할 탭 — 저자 공개 궤적(BC+)의 정확도를 문제 성질 축으로 나눈 값과 Lite·CC 갈림 문항의 정답 문서 도달을 그린다 (데이터 data/exp01_slice.json)
async function render_exp01_slice() {
  const el = document.getElementById("exp01_slice");
  const d = await getJSON("data/exp01_slice.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/exp01_slice.json 없음 — python3 -I _research/site/export_exp01.py</div>`; return; }
  const cap = { "증거 문서 수": "BC+ 가 답에 이르는 데 필요하다고 표시한 문서 수.", "정답 문서 수": "BC+ 가 정답이 들어 있다고 표시한 문서 수.",
    "질의 길이": "질의의 단어 수(CC 문항의 사분위 경계).", "도구 호출 수": "그 문항에서 에이전트가 쓴 도구 호출 수 — 문제의 성질이 아니라 실행의 결과다." };
  const axPanel = (x, i) => `
      <div class="panel"><h3>${esc(x.axis)}</h3>
        <p class="sub">${esc(cap[x.axis] || "")} 구간별 정확도와 95% 윌슨 구간. CC 는 저자 채점, Lite 는 우리 판정.</p>
        <div id="e1s_ax${i}" class="chart"></div></div>`;
  const pairs = d.axes.reduce((rows, x, i) => (i % 2 ? rows[rows.length - 1].push([x, i]) : rows.push([[x, i]]), rows), []);
  el.innerHTML = `
    ${pairs.map((row) => `<div class="grid-2">${row.map(([x, i]) => axPanel(x, i)).join("")}</div>`).join("")}
    <div class="panel"><h3>구간별 값</h3>
      <p class="sub">위 네 축의 수치. 괄호는 문항 수. 데이터 생성 ${esc(d.generated_at)}.</p>
      <div class="tbl-wrap"><table>
        <thead><tr><th>축</th><th>구간</th><th>CC 정확도 % (문항)</th><th>Lite 정확도 % (문항)</th></tr></thead>
        <tbody>${d.axes.map((x) => x.bins.map((b, i) => `<tr><td>${i ? "" : esc(x.axis)}</td><td class="num">${esc(b.bin)}</td>
          <td class="num">${fmt(b.cc.acc, 1)} (${b.cc.n})</td><td class="num">${fmt(b.lite.acc, 1)} (${b.lite.n})</td></tr>`).join("")).join("")}</tbody>
      </table></div></div>
    <div class="panel"><h3>Lite·CC 갈림과 정답 문서 도달</h3>
      <p class="sub">두 공개 궤적이 모두 있는 ${d.n_common}문항을 정오로 나눈 칸마다, 궤적이 정답 문서 경로를 띄운 정도(못 띄움 · 일부 · 전부)와 답 없이 끝난 문항 수.</p>
      <div id="e1s_cells"></div></div>`;
  d.axes.forEach((x, i) => {
    const tr = (k, name, col) => ({
      x: x.bins.map((b) => b.bin), y: x.bins.map((b) => b[k].acc), type: "bar", name, marker: { color: col },
      error_y: { type: "data", symmetric: false, array: x.bins.map((b) => b[k].hi - b[k].acc), arrayminus: x.bins.map((b) => b[k].acc - b[k].lo), color: PALETTE.text, thickness: 1.2 },
      customdata: x.bins.map((b) => b[k].n), hovertemplate: `${name} · %{x}<br>%{y}% (문항 %{customdata})<extra></extra>`,
    });
    plot("e1s_ax" + i, [tr("cc", "CC", PALETTE.acc), tr("lite", "Lite", PALETTE.blue)],
      { barmode: "group", yaxis: { title: "정확도 %", range: [0, 100] }, xaxis: { title: x.axis, type: "category" }, legend: { orientation: "h", y: 1.1 } });
  });
  sortableTable("e1s_cells", [
    { k: "cell", t: "칸" }, { k: "n", t: "문항" },
    { k: "lite_none", t: "Lite 못 띄움" }, { k: "lite_part", t: "Lite 일부" }, { k: "lite_all", t: "Lite 전부" }, { k: "lite_no_answer", t: "Lite 답 없음" },
    { k: "cc_none", t: "CC 못 띄움" }, { k: "cc_part", t: "CC 일부" }, { k: "cc_all", t: "CC 전부" }, { k: "cc_no_answer", t: "CC 답 없음" },
  ], d.cells.map((r, i) => ({ ...r, _i: i })), "n", false);
}

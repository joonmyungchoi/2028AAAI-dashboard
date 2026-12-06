// VFIG 표 1 지표 탭 — SC·EC·Clean·PD 가 무엇을 세는지와, 값 30·40·…처럼 수치마다 실제 그림이 어떤 모습인지 VFIG-Data 정답 SVG 로 보인다 (데이터 data/vfig_t1.json · 그림 demo/vfig_t1/)
const VT1_DEF = {
  SC: { t: "Structural Complexity (SC)", f: "SC = N = B + K + C", d: "도형 요소 개수(글자 제외). 그려야 할 도형이 몇 개인가." },
  EC: { t: "Element Complexity (EC)", f: "EC = ln(1 + N + T)", d: "도형 + 글자 요소 수의 자연로그. 3.0 ≈ 19개 · 4.0 ≈ 54개 · 5.0 ≈ 147개." },
  Clean: { t: "SVG Cleanliness (Clean)", f: "Clean = (B + K) / N", d: "도형 중 기본 도형·연결선의 비율. 1 에 가까울수록 rect·line 같은 편집하기 쉬운 요소로 그렸다." },
  PD: { t: "Path Dominance (PD)", f: "PD = C / N = 1 − Clean", d: "도형 중 path·polygon(자유 곡선·다각형) 비율. 높을수록 따라 그린(tracing) 꼴." },
};
const VT1_SRC = [{ k: "complex", c: PALETTE.acc, n: "VFIG-DATA-Complex-Diagrams" }, { k: "shapes", c: PALETTE.blue, n: "VFIG-DATA-Shapes-and-Arrows" }];
const VT1_SHOW = 3;   // 수치마다 보이는 그림 수(JM 보완 2026-11-30 — 1장은 오해를 부른다)

async function render_vfig_t1() {
  const el = document.getElementById("vfig_t1");
  const d = await getJSON("data/vfig_t1.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_t1.json 없음 — _hub/envs/ir4rl/bin/python -I _research/site/export_vfig_t1.py</div>`; return; }
  const cx = d.sources.complex, sh = d.sources.shapes;
  el.innerHTML = `
    <div class="panel"><h3>네 지표는 무엇을 세나</h3>
      <p class="sub">그림이 아니라 <b>정답 SVG 코드</b>의 요소를 센다(VFIG 부록 A.6). B 기본 도형 = rect·circle·ellipse · K 연결선 = line·polyline · C 복잡 도형 = path·polygon · T 글자 = text · N = B + K + C(도형만 — 글자·화살표 수·코드 길이는 SC 에 안 들어간다).</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:.5rem">${Object.entries(VT1_DEF).map(([k, v]) =>
        `<div style="border:1px solid var(--line);border-radius:8px;padding:.5rem .6rem"><div style="font-weight:700">${v.t}</div>
         <div style="font-family:var(--mono,monospace);font-size:.82rem;margin:.2rem 0">${v.f}</div><div style="font-size:.8rem">${v.d}</div></div>`).join("")}</div>
      <p class="sub" style="margin-top:.6rem">표 1 의 값은 데이터 원천마다의 <b>평균</b>이다. «다시 셈» 행은 공개 VFIG-Data 를 VFIG 공식 코드의 셈(${esc(d.src.count)})으로 다시 센 평균이다. 글자·화살표·토큰은 표 1 에 없는 열로, 같은 샘플에서 함께 셌다.</p>
      <div id="vt1_tbl"></div>
      <p class="note">정의 — 화살표: ${esc(d.src.arrow_def)}. 토큰: 정답 SVG 코드를 VFIG-4B 토크나이저(${esc(d.src.tokenizer)})로 센 길이.
        SC 평균이 논문과 다르다 — 공식 코드로 세어도 Complex ${cx.mean.SC}(논문 55.3) · Shapes ${sh.mean.SC}(논문 22.2)이고, 정규식 셈(${cx.mean_sc_regex} · ${sh.mean_sc_regex})과도 거의 같다. 셈법이 원인은 아니다. 공개 데이터가 표 1 을 계산한 판과 다를 수 있으나 확인하지 못했다. EC·Clean·PD 는 논문과 가깝다. SVG-Diagrams·Molmo2-Diagram 은 이 서버에 받지 않아 논문 값만 있다.</p></div>
    <div class="panel"><h3>분포 — 평균이 분포의 어디인가</h3>
      <p class="sub">원천마다 그 원천 안의 비율(%)로 그렸다(Complex n=${cx.n.toLocaleString()} · Shapes n=${sh.n.toLocaleString()}). 굵은 실선 = 논문 표 1 평균 · 가는 실선 = 다시 센 평균 · 점선 = 아래 사다리 단계.</p>
      <label class="sub">지표 <select id="vt1_mh">${Object.keys(VT1_DEF).map((k) => `<option value="${k}">${k}</option>`).join("")}</select></label>
      <div id="vt1_hist" class="chart chart-md"></div><div id="vt1_pct"></div></div>
    <div class="panel"><h3>수치 사다리 — 이 값이면 이런 그림</h3>
      <p class="sub">VFIG-DATA-Complex-Diagrams(표 1 의 주 원천)에서 그 값을 가진 그림을 random.Random(0) 로 섞어 앞에서 ${VT1_SHOW}장. SC 는 정확히 그 값, EC 는 ±0.03, Clean·PD 는 ±0.02 안. 같은 값이라도 그림 종류가 달라 여러 장을 나란히 둔다.</p>
      <label class="sub">지표 <select id="vt1_m">${Object.keys(VT1_DEF).map((k) => `<option value="${k}">${k}</option>`).join("")}</select></label>
      <div id="vt1_lad" style="margin-top:.5rem"></div>
      <p class="note">원천 — ${esc(d.src.data)} · 논문 ${esc(d.src.paper)} · 생성 ${esc(d.src.generated)} · ${esc(d.src.script)}</p></div>`;
  const $ = (id) => document.getElementById(id);
  const P = d.paper.map((r) => ({ who: `${r.source} · 논문 표 1`, n: r.size, ...r, T: null, arrows: null, tokens: null }));
  const ours = VT1_SRC.map((s) => ({ who: `${s.n} · 다시 셈`, n: d.sources[s.k].n.toLocaleString(), ...d.sources[s.k].mean, ...d.sources[s.k].mean_extra }));
  sortableTable("vt1_tbl", [{ k: "who", t: "원천 · 출처", cls: "" }, { k: "n", t: "n" },
    { k: "SC", t: "SC", fmt: (v) => fmt(v, 1) }, { k: "EC", t: "EC", fmt: (v) => fmt(v, 2) },
    { k: "Clean", t: "Clean", fmt: (v) => fmt(v, 2) }, { k: "PD", t: "PD", fmt: (v) => fmt(v, 2) },
    { k: "T", t: "글자 T 평균", fmt: (v) => fmt(v, 1) }, { k: "arrows", t: "화살표 평균", fmt: (v) => fmt(v, 1) },
    { k: "tokens", t: "토큰 평균", fmt: (v) => (v == null ? "—" : Math.round(v).toLocaleString()) }], [...P, ...ours], "who", true);

  function ladder() {
    const k = $("vt1_m").value;
    $("vt1_lad").innerHTML = cx.examples[k].map((e) => {
      const C = e.cands.slice(0, VT1_SHOW);
      const fig = (c) => `<div>
          <div style="background:#fff;border-radius:6px;display:flex;align-items:center;justify-content:center;height:240px">
            <a href="${c.img}" target="_blank" rel="noopener" style="display:contents"><img src="${c.img}" alt="${k} ${e.level} 예시" style="max-width:100%;max-height:236px;object-fit:contain"></a></div>
          <p class="sub" style="margin:.3rem 0 0">B ${c.B} · K ${c.K} · C ${c.C} → SC ${c.SC} · EC ${fmt(c.EC, 2)} · Clean ${fmt(c.Clean, 2)}</p>
          <p class="sub" style="margin:0">글자 ${c.T} · 화살표 ${c.arrows} · 토큰 ${c.tokens.toLocaleString()}</p>
          <p class="sub" style="margin:0;word-break:break-all;opacity:.8">${esc(c.f)}</p></div>`;
      return `<div class="panel" style="margin:0 0 10px"><h3>${k} = ${e.level}</h3>
        <p class="sub">Complex 안에서 이 값보다 작은 그림 ${e.pct_below}% · 이 값인 그림 ${e.n_pool.toLocaleString()}장</p>
        ${C.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px">${C.map(fig).join("")}</div>` : `<div class="loading">이 값의 그림이 없다</div>`}</div>`;
    }).join("");
  }
  function hist() {
    const k = $("vt1_mh").value;
    const tr = VT1_SRC.map((s) => {
      const h = d.sources[s.k].hist[k], tot = h.counts.reduce((a, b) => a + b, 0);
      const x = h.edges.slice(0, -1).map((e, i) => (e + h.edges[i + 1]) / 2);
      return { type: "bar", name: s.n, x, y: h.counts.map((c) => (100 * c) / tot), marker: { color: s.c }, opacity: 0.6,
        hovertemplate: `${k} %{x:.2f} · %{y:.1f}%<extra>${s.n}</extra>` };
    });
    const shapes = d.ladder[k].map((v) => ({ type: "line", x0: v, x1: v, yref: "paper", y0: 0, y1: 1, line: { color: PALETTE.muted, dash: "dot", width: 1 } }));
    const rows = [];
    VT1_SRC.forEach((s) => {
      const r = d.paper.find((x) => x.source === s.n), src = d.sources[s.k], h = src.hist[k];
      if (r) shapes.push({ type: "line", x0: r[k], x1: r[k], yref: "paper", y0: 0, y1: 1, line: { color: s.c, width: 3 } });
      shapes.push({ type: "line", x0: src.mean[k], x1: src.mean[k], yref: "paper", y0: 0, y1: 1, line: { color: s.c, width: 1 } });
      // 논문 평균이 다시 센 분포에서 몇 분위인가 — 히스토그램 누적으로 어림
      let below = null;
      if (r) { const tot = h.counts.reduce((a, b) => a + b, 0); let acc = 0;
        h.counts.forEach((c, i) => { const lo = h.edges[i], hi = h.edges[i + 1]; if (hi <= r[k]) acc += c; else if (lo < r[k]) acc += c * (r[k] - lo) / (hi - lo); });
        below = (100 * acc) / tot; }
      const p = src.pct[k];
      rows.push({ who: s.n, n: src.n.toLocaleString(), p5: p[0], p25: p[1], p50: p[2], p75: p[3], p95: p[4], mean: src.mean[k], paper: r ? r[k] : null, below });
    });
    plot("vt1_hist", tr, { barmode: "overlay", shapes, xaxis: { title: k }, yaxis: { title: "원천 안 비율 (%)" } });
    const f = (v) => (v == null ? "—" : fmt(v, k === "SC" ? 1 : 2));
    sortableTable("vt1_pct", [{ k: "who", t: "원천", cls: "" }, { k: "n", t: "n" }, { k: "p5", t: "5%", fmt: f }, { k: "p25", t: "25%", fmt: f },
      { k: "p50", t: "중앙값", fmt: f }, { k: "p75", t: "75%", fmt: f }, { k: "p95", t: "95%", fmt: f }, { k: "mean", t: "다시 센 평균", fmt: f },
      { k: "paper", t: "논문 평균", fmt: f }, { k: "below", t: "논문 평균보다 작은 그림(%)", fmt: (v) => (v == null ? "—" : fmt(v, 1)) }], rows, "who", true);
  }
  $("vt1_m").onchange = ladder; $("vt1_mh").onchange = hist;
  ladder(); hist();
}

// 후보 벤치마크 탭 공용 렌더러 — 벤치마크 설정(cfg) 하나로 개요·구성·문항 통계·문항 샘플·브라우저 다섯 탭을 그린다 (HC.require 로 읽힌다)
// 데이터 bench/<key>/{items,questions}.json · 원본 bench/<key>/raw — 공개 주소에서는 원본 인증 게이트 뒤(serve_nocache.py GATED «bench»)
// 막대 값과 내려간 목록 개수가 같도록(루브릭 B3) 막대를 세는 식과 목록을 거르는 식을 같은 차원 정의(cfg.itemDims · cfg.qDims)에서 꺼낸다
window.BV = (() => {
  const nf = HC.nf, cut = HC.cut, attr = HC.attr;
  HC.css("bv-style", `
    .bv-blk{margin:0 0 .9rem}
    .bv-blk h4{margin:0 0 .3rem;font-size:.78rem;font-weight:700;color:var(--muted)}
    .bv-txt{white-space:pre-wrap;line-height:1.55;font-size:.9rem;margin:0}
    .bv-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 .9rem}
    .bv-chips .chip{cursor:default}
    .bv-item{border:1px solid var(--line);border-radius:10px;margin:0 0 .6rem;padding:.45rem .7rem;background:var(--bg-2)}
    .bv-item summary{cursor:pointer;font-family:var(--mono);font-size:.8rem;line-height:1.5;word-break:break-all}
    .bv-dot{display:inline-block;width:.6rem;height:.6rem;border-radius:2px;margin-right:.35rem;vertical-align:-.04rem}
    .bv-meta{color:var(--muted);font-size:.74rem;font-family:var(--mono);margin:.45rem 0 .2rem}
    .bv-pre{white-space:pre-wrap;word-break:break-word;font-family:var(--mono);font-size:.76rem;line-height:1.5;max-height:320px;overflow:auto;
      background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:.6rem .7rem;margin:.2rem 0 .4rem}
    .bv-list{max-height:680px;overflow:auto;font-family:var(--mono);font-size:.8rem;line-height:1.6;padding-right:.3rem}
    .bv-list .bv-f{display:block;width:100%;text-align:left;background:none;border:none;border-radius:6px;color:var(--muted);
      font:inherit;padding:.05rem .4rem;cursor:pointer;word-break:break-all}
    .bv-list .bv-f:hover{color:var(--text);background:var(--surface-2)}
    .bv-list .bv-f.sel{color:var(--text);background:var(--surface-2);outline:1px solid var(--acc)}
    .bv-list .bv-more{margin:.5rem 0 .2rem}
    .bv-kv{display:grid;grid-template-columns:auto 1fr;gap:.25rem .9rem;font-size:.84rem;margin:0 0 .8rem}
    .bv-kv dt{color:var(--muted);font-size:.78rem}
    .bv-kv dd{margin:0;font-family:var(--mono);word-break:break-word}
    .bv-kpis{display:flex;gap:.8rem;flex-wrap:wrap;margin:0 0 1rem}
    .bv-card{display:flex;flex-direction:column;gap:.55rem}
    .grid-2 > .panel.bv-card:not([style*="width"]){flex:1 1 calc(50% - .5rem)}   /* 개요 카드 2×2 */
    .bv-card .bv-d{color:var(--muted);font-size:.85rem;margin:0;line-height:1.5}
    .bv-card .btn-ghost{align-self:flex-start;margin:auto 0 .5rem;padding:.4rem .8rem;border-radius:9px;cursor:pointer;font-size:.82rem}
    .bv-share{display:flex;height:10px;border-radius:5px;overflow:hidden;gap:2px;margin-top:.1rem}
    .bv-share span{display:block;min-width:3px}
    .bv-leg{display:flex;flex-wrap:wrap;gap:.2rem .9rem;font-size:.74rem;color:var(--muted)}
    .bv-open{display:inline-block;font-size:.78rem;color:var(--acc);text-decoration:none;margin:.3rem 0 .5rem}
    .bv-open:hover{text-decoration:underline}`);

  // ── 데이터 ───────────────────────────────────────────────────────────
  const _c = {};
  async function get(url) {
    const r = await fetch(`${url}?t=${Date.now()}`, { cache: "no-store" });
    if (r.status === 403) throw Object.assign(new Error("gate"), { gate: true });
    if (!r.ok) throw new Error(`${url} → ${r.status}`);
    return r.json();
  }
  // 문항의 근거 id → 항목. 항목마다 그것을 근거로 둔 문항(q)을 여기서 센다 — 집계와 목록이 같은 연결에서 나온다
  function load(cfg) {
    return _c[cfg.key] || (_c[cfg.key] = (async () => {
      const [I, Q] = await Promise.all([get(`bench/${cfg.key}/items.json`), get(`bench/${cfg.key}/questions.json`)]);
      const byId = new Map(I.items.map((it) => [it.id, it]));
      I.items.forEach((it) => { it.q = []; it.month = (it.t || "").slice(0, 7); });
      Q.rows.forEach((r) => {
        r.evi = [...new Set(r.ev)].map((id) => byId.get(id)).filter(Boolean);
        r.miss = new Set(r.ev).size - r.evi.length;
        r.evi.forEach((it) => it.q.push(r.id));
        r.mods = [...new Set(r.evi.map((it) => it.mod))];
        const ts = r.evi.map((it) => it.t).filter(Boolean).sort();
        r.span = ts.length > 1 ? Math.round((Date.parse(ts[ts.length - 1].replace(" ", "T")) - Date.parse(ts[0].replace(" ", "T"))) / 864e5) : null;
      });
      return { I, Q, byId, qById: new Map(Q.rows.map((r) => [r.id, r])) };
    })());
  }
  async function boot(cfg, el) {
    try { return await load(cfg); } catch (e) {
      el.innerHTML = e.gate
        ? `<div class="loading">이 탭의 데이터(원본·문항 원문)는 원본 인증 링크로 들어온 브라우저에서만 열린다 — ${HC.attr(cfg.gateWhy)}. 서버 안이나 SSH 포워딩(localhost)으로 열면 인증 없이 보인다.</div>`
        : `<div class="loading">bench/${cfg.key}/ 데이터를 읽지 못했다(${HC.attr(e.message)}) — ${HC.attr(cfg.exportCmd)}</div>`;
      return null;
    }
  }

  // ── 차원 — 막대·조건 칸·목록 거르기가 모두 이것을 쓴다 ─────────────────
  const valOf = (d, row) => { const x = d.val(row); return Array.isArray(x) ? x.map(String) : [String(x ?? "")]; };
  const hit = (d, row, v) => valOf(d, row).includes(v);
  const lab = (d, v) => (d.label ? d.label(v) : (v === "" ? "없음" : v));
  // 값 목록 — 고정 순서(order) → 시간순(time) → 많은 순(top 이면 위에서 n개)
  function values(d, rows) {
    const c = new Map();
    rows.forEach((r) => valOf(d, r).forEach((v) => c.set(v, (c.get(v) || 0) + 1)));
    let vs = [...c.keys()];
    if (d.order) vs = d.order.filter((v) => c.has(v)).concat(vs.filter((v) => !d.order.includes(v)).sort());
    else if (d.time) vs.sort((a, b) => (a === "") - (b === "") || a.localeCompare(b));
    else vs.sort((a, b) => c.get(b) - c.get(a) || a.localeCompare(b));
    if (d.top) vs = vs.slice(0, d.top);
    return { vs, c };
  }
  const vocab = (dims) => Object.fromEntries(dims.map((d) => [d.k, { g: d.name, t: (v) => `${d.name} · ${lab(d, v)}` }]));
  const cond = (dims, cx) => { const [k, v] = cut(cx, ":"); const d = dims.find((x) => x.k === k); return d ? (row) => hit(d, row, v) : () => true; };
  const color = (cfg, m) => (cfg.modColor || {})[m] || HC.ONE;
  const modName = (cfg, m) => (cfg.modName || {})[m] || m;
  const host = (cfg, tab) => document.getElementById(`${cfg.key}_${tab}`);
  const gid = (cfg, tab) => `g_${cfg.key}_${tab}`;
  const P = (cfg) => ({ q: `${cfg.key}q`, i: `${cfg.key}i`, qx: `${cfg.key}qx`, ix: `${cfg.key}ix` });   // URL 쿼리 이름
  const prov = (cfg, D, extra = "") => HC.prov(D.I, `bench/${cfg.key}/items.json · questions.json`, cfg.script, extra);
  const opts = HC.opts;
  const sel = (id, label, pairs, cur, cls = "") => `<span class="hc-pair"><label for="${id}">${label}</label><select id="${id}"${cls ? ` class="${cls}"` : ""}>${opts(pairs, cur)}</select></span>`;
  // 막대 위 클릭 → 목록. 같은 창 이동은 HC.go(목록 쿼리 · 고른 항목 쿼리는 지운다)
  const toS = (cfg, split, grp, cx) => HC.go(gid(cfg, "samples"), P(cfg).qx, `${split}:${grp}:${cx}`, P(cfg).q);
  const toB = (cfg, grp, mod, cx) => HC.go(gid(cfg, "browser"), P(cfg).ix, `${grp}:${mod}:${cx}`, P(cfg).i);
  const lnkS = (cfg, split, grp, cx, n) => HC.linkTo(gid(cfg, "samples"), P(cfg).qx, `${split}:${grp}:${cx}`, nf(n), "문항 샘플에서 이 문항들 보기", P(cfg).q);
  const lnkB = (cfg, grp, mod, cx, n) => HC.linkTo(gid(cfg, "browser"), P(cfg).ix, `${grp}:${mod}:${cx}`, nf(n), "브라우저에서 이 항목들 보기", P(cfg).i);
  const hbarPlot = (id, ys, xs, cds, colors, xTitle, hover) => {
    plot(id, [{ type: "bar", orientation: "h", y: ys, x: xs, customdata: cds, marker: { color: colors, line: { color: HC.SURFACE, width: 2 } }, hovertemplate: hover }],
      { xaxis: { title: xTitle }, yaxis: { autorange: "reversed", type: "category", automargin: true }, showlegend: false });
  };

  // ── 개요 ────────────────────────────────────────────────────────────
  async function overview(cfg) {
    const el = host(cfg, "overview"); const D = await boot(cfg, el); if (!D) return;
    const items = D.I.items, rows = D.Q.rows;
    const mods = values({ val: (it) => it.mod, order: cfg.modOrder }, items);
    const splits = values({ val: (r) => r.split, order: cfg.splitOrder }, rows);
    const ts = items.map((it) => it.t).filter(Boolean).sort();
    const kpi = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
    const cards = [
      ["comp", cfg.tabName.comp, cfg.cardText.comp], ["qstats", "문항 통계", cfg.cardText.qstats],
      ["samples", "문항 샘플", cfg.cardText.samples], ["browser", cfg.tabName.browser, cfg.cardText.browser]];
    el.innerHTML = `
      <div class="bv-kpis">
        ${kpi(nf(items.length), cfg.itemNoun)}
        ${splits.vs.map((s) => kpi(nf(splits.c.get(s)), `${cfg.splitName[s] || s} 문항`)).join("")}
        ${cfg.grpName ? kpi(nf(values({ val: (it) => it.grp }, items).vs.length), cfg.grpName) : ""}
        ${ts.length ? kpi(`${ts[0].slice(0, 7)} ~ ${ts[ts.length - 1].slice(0, 7)}`, "기록 기간") : ""}
      </div>
      <div class="panel"><h3>${cfg.itemNoun} 모달리티</h3>
        <div class="bv-share">${mods.vs.map((m) => `<span style="flex:${mods.c.get(m)};background:${color(cfg, m)}" title="${attr(modName(cfg, m))} ${nf(mods.c.get(m))}"></span>`).join("")}</div>
        <div class="bv-leg">${mods.vs.map((m) => `<span><i class="bv-dot" style="background:${color(cfg, m)}"></i>${HC.attr(modName(cfg, m))} ${nf(mods.c.get(m))}</span>`).join("")}</div>
        <p class="hc-def">${cfg.modDef}</p></div>
      <div class="grid-2">${cards.map(([t, name, d]) => `
        <div class="panel bv-card"><h3>${name}</h3><p class="bv-d">${d}</p>
          <button type="button" class="btn-ghost" data-goto="${gid(cfg, t)}">${name} 열기 →</button></div>`).join("")}
      </div>
      ${prov(cfg, D, cfg.provExtra || "")}`;
    el.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => gotoTab(b.dataset.goto)));
  }

  // ── 구성 — 항목(기억·파일)을 모달리티·그룹·월·범주로 센다 ──────────────
  async function composition(cfg) {
    const el = host(cfg, "comp"); const D = await boot(cfg, el); if (!D) return;
    const items = D.I.items;
    const hasT = items.some((it) => it.t), G = !!cfg.grpName;
    const catDims = cfg.itemDims.filter((d) => d.chart);
    el.innerHTML = `
      <p class="hc-tip">막대나 표의 수를 누르면 그 ${cfg.itemNoun}이 ${cfg.tabName.browser}에 걸러져 열린다(«모달리티»·«조건» 칸에 남는다).</p>
      <div class="grid-2">
        <div class="panel"><h3>${G ? `${cfg.grpName}별 ` : ""}${cfg.itemNoun} 수</h3><p class="sub">모달리티로 나눠 센다.</p><div id="${cfg.key}_c_n" class="chart"></div></div>
        <div class="panel"><h3>${G ? `${cfg.grpName}별 ` : ""}용량</h3><p class="sub">같은 ${cfg.itemNoun}의 파일 크기 합(MB).${cfg.noFileNote ? ` 원본 파일이 없는 항목(${HC.attr(cfg.noFileNote)})은 0 이다.` : ""}</p><div id="${cfg.key}_c_b" class="chart"></div></div>
      </div>
      ${hasT ? `<div class="panel"><h3>월별 분포</h3><p class="sub">${cfg.timeDef} <span id="${cfg.key}_c_mnote"></span></p><div id="${cfg.key}_c_m" class="chart"></div></div>` : ""}
      ${catDims.map((d) => `<div class="panel"><h3>${d.name}</h3><p class="sub">${d.desc || ""}</p><div id="${cfg.key}_c_${d.k}" class="chart chart-md"></div></div>`).join("")}
      <div class="panel"><h3>${G ? `${cfg.grpName}·` : ""}모달리티 표</h3><p class="sub">근거로 쓰인 ${cfg.itemNoun} = 문항 하나 이상이 근거로 둔 것.</p><div id="${cfg.key}_c_tbl"></div></div>
      ${prov(cfg, D)}`;
    const modD = { val: (it) => it.mod, order: cfg.modOrder };
    const mods = values(modD, items).vs;
    const grps = G ? values({ val: (it) => it.grp, order: cfg.grpOrder }, items).vs : ["all"];
    const inG = (it, g) => g === "all" || it.grp === g;
    const stack = (id, valFn, unit, digits) => {
      const traces = mods.map((m) => ({
        type: "bar", orientation: "h", name: modName(cfg, m), y: grps.map((g) => (g === "all" ? "전체" : cfg.grpLabel ? cfg.grpLabel(g) : g)),
        x: grps.map((g) => items.filter((it) => inG(it, g) && it.mod === m).reduce((a, it) => a + valFn(it), 0)),
        customdata: grps.map((g) => [g, m]), marker: { color: color(cfg, m), line: { color: HC.SURFACE, width: 2 } },
        hovertemplate: `%{y} · ${modName(cfg, m)}<br>%{x:,.${digits}f} ${unit}<extra></extra>`,
      })).filter((t) => t.x.some((v) => v > 0));
      plot(id, traces, { barmode: "stack", xaxis: { title: unit }, yaxis: { autorange: "reversed", automargin: true }, legend: { orientation: "h", y: -0.22, traceorder: "normal" } });
      HC.onPick(id, (p) => toB(cfg, p.customdata[0], p.customdata[1], ""));
    };
    stack(`${cfg.key}_c_n`, () => 1, "개", 0);
    stack(`${cfg.key}_c_b`, (it) => (it.bytes || 0) / 2 ** 20, "MB", 1);
    if (hasT) {
      const nodate = items.filter((it) => !it.t).length;
      el.querySelector(`#${cfg.key}_c_mnote`).innerHTML = nodate ? `시각이 없는 ${cfg.itemNoun} ${lnkB(cfg, "all", "all", "month:", nodate)}개는 뺐다.` : "";
      const months = [...new Set(items.map((it) => it.month).filter(Boolean))].sort();
      const traces = mods.map((m) => ({
        type: "bar", name: modName(cfg, m), x: months.map((mo) => `${mo}-01`), customdata: months.map((mo) => [mo, m]),
        y: months.map((mo) => items.filter((it) => it.month === mo && it.mod === m).length),
        marker: { color: color(cfg, m), line: { color: HC.SURFACE, width: 1 } }, hovertemplate: `%{x|%Y-%m} · ${modName(cfg, m)}<br>%{y:,} 개<extra></extra>`,
      })).filter((t) => t.y.some((v) => v > 0));
      plot(`${cfg.key}_c_m`, traces, { barmode: "stack", xaxis: { type: "date", title: "월" }, yaxis: { title: `${cfg.itemNoun} 수` }, legend: { orientation: "h", y: -0.22, traceorder: "normal" } });
      HC.onPick(`${cfg.key}_c_m`, (p) => toB(cfg, "all", p.customdata[1], `month:${p.customdata[0]}`));
    }
    catDims.forEach((d) => {
      const { vs, c } = values(d, items);
      hbarPlot(`${cfg.key}_c_${d.k}`, vs.map((v) => lab(d, v)), vs.map((v) => c.get(v)), vs.map((v) => `${d.k}:${v}`), HC.ONE, `${cfg.itemNoun} 수`, `%{y}<br>%{x:,} 개<extra></extra>`);
      HC.onPick(`${cfg.key}_c_${d.k}`, (p) => toB(cfg, "all", "all", p.customdata));
    });
    // 표 — 행 = 그룹(없으면 «전체») · 열 = 모달리티별 수 · 합 · 근거로 쓰인/안 쓰인. 수마다 브라우저로 가는 링크
    const rowsT = grps.map((g) => {
      const its = items.filter((it) => inG(it, g)), o = { g, name: g === "all" ? "전체" : cfg.grpLabel ? cfg.grpLabel(g) : g, all: its.length };
      mods.forEach((m) => { o[`m_${m}`] = its.filter((it) => it.mod === m).length; });
      o.cited = its.filter((it) => it.q.length).length; o.uncited = o.all - o.cited;
      return o;
    });
    sortableTable(`${cfg.key}_c_tbl`, [
      { k: "name", t: G ? cfg.grpName : "범위", cls: "", fmt: (v) => HC.attr(v) },
      ...mods.map((m) => ({ k: `m_${m}`, t: modName(cfg, m), fmt: (v, r) => lnkB(cfg, r.g, m, "", v) })),
      { k: "all", t: "합", fmt: (v, r) => lnkB(cfg, r.g, "all", "", v) },
      { k: "cited", t: "근거로 쓰인", fmt: (v, r) => lnkB(cfg, r.g, "all", "cited:1", v) },
      { k: "uncited", t: "근거로 안 쓰인", fmt: (v, r) => lnkB(cfg, r.g, "all", "cited:0", v) },
    ], rowsT, "all", false);
  }

  // ── 문항 통계 ────────────────────────────────────────────────────────
  async function qstats(cfg) {
    const el = host(cfg, "qstats"); const D = await boot(cfg, el); if (!D) return;
    const G = !!cfg.grpName, all = D.Q.rows;
    const splitV = values({ val: (r) => r.split, order: cfg.splitOrder }, all).vs;
    const grpV = G ? values({ val: (r) => r.grp, order: cfg.grpOrder }, all).vs : [];
    const qd = cfg.qDims.filter((d) => d.chart);
    el.innerHTML = `
      <div class="controls">
        ${sel(`${cfg.key}_qs_split`, cfg.splitLabel, [["all", "전체"], ...splitV.map((s) => [s, cfg.splitName[s] || s])], "all")}
        ${G ? sel(`${cfg.key}_qs_grp`, cfg.grpName, [["all", "전체"], ...grpV.map((g) => [g, cfg.grpLabel ? cfg.grpLabel(g) : g])], "all") : ""}
        <span class="hc-cnt" id="${cfg.key}_qs_n"></span></div>
      <p class="hc-tip">막대나 표의 수를 누르면 그 문항들이 문항 샘플에 걸러져 열린다(«조건» 칸에 남는다).</p>
      <p class="hc-def">${cfg.qDef}</p>
      <div class="grid-2">${qd.map((d) => `<div class="panel"><h3>${d.name}</h3><p class="sub">${d.desc || ""}</p><div id="${cfg.key}_qs_${d.k}" class="chart"></div></div>`).join("")}</div>
      <div class="panel"><h3>${G ? `${cfg.grpName}·` : ""}${cfg.splitLabel}별 문항 수</h3><p class="sub">위 조작과 무관하게 전부 싣는다.</p><div id="${cfg.key}_qs_tbl"></div></div>
      ${prov(cfg, D)}`;
    const $ = (s) => el.querySelector(s);
    const draw = () => {
      const sp = $(`#${cfg.key}_qs_split`).value, gp = G ? $(`#${cfg.key}_qs_grp`).value : "all";
      const rows = all.filter((r) => (sp === "all" || r.split === sp) && (gp === "all" || r.grp === gp));
      $(`#${cfg.key}_qs_n`).textContent = `문항 ${nf(rows.length)}개`;
      qd.forEach((d) => {
        const { vs, c } = values(d, rows), id = `${cfg.key}_qs_${d.k}`;
        if (!vs.length) { Plotly.purge(id); el.querySelector(`#${id}`).innerHTML = `<div class="loading">고른 문항에 값이 없다.</div>`; return; }
        if (d.vbar) {
          plot(id, [{ type: "bar", x: vs.map((v) => lab(d, v)), y: vs.map((v) => c.get(v)), customdata: vs.map((v) => `${d.k}:${v}`),
            marker: { color: HC.ONE, line: { color: HC.SURFACE, width: 2 } }, hovertemplate: `${d.name} %{x}<br>%{y:,} 문항<extra></extra>` }],
          { xaxis: { title: d.name, type: "category" }, yaxis: { title: "문항 수" }, showlegend: false });
        } else {
          hbarPlot(id, vs.map((v) => lab(d, v)), vs.map((v) => c.get(v)), vs.map((v) => `${d.k}:${v}`),
            vs.map((v) => (d.colorBy === "mod" ? color(cfg, v) : HC.ONE)), "문항 수", `%{y}<br>%{x:,} 문항<extra></extra>`);
        }
        HC.onPick(id, (p) => toS(cfg, sp, gp, p.customdata));
      });
    };
    // 표 — 행 = 그룹(없으면 답 유형) · 열 = 분할(과제)별 수
    const rowKey = G ? (r) => r.grp : (r) => r.type;
    const rowVals = G ? grpV : values({ val: (r) => r.type, order: cfg.typeOrder }, all).vs;
    const tbl = rowVals.map((v) => {
      const o = { v, name: G ? (cfg.grpLabel ? cfg.grpLabel(v) : v) : (cfg.typeName[v] || v), all: all.filter((r) => rowKey(r) === v).length };
      splitV.forEach((s) => { o[`s_${s}`] = all.filter((r) => rowKey(r) === v && r.split === s).length; });
      return o;
    });
    const cxOfRow = (r) => (G ? "" : `type:${r.v}`), grpOfRow = (r) => (G ? r.v : "all");
    sortableTable(`${cfg.key}_qs_tbl`, [
      { k: "name", t: G ? cfg.grpName : "답 유형", cls: "", fmt: (v) => HC.attr(v) },
      ...splitV.map((s) => ({ k: `s_${s}`, t: cfg.splitName[s] || s, fmt: (v, r) => lnkS(cfg, s, grpOfRow(r), cxOfRow(r), v) })),
      { k: "all", t: "합", fmt: (v, r) => lnkS(cfg, "all", grpOfRow(r), cxOfRow(r), v) },
    ], tbl, "all", false);
    $(`#${cfg.key}_qs_split`).addEventListener("change", draw);
    if (G) $(`#${cfg.key}_qs_grp`).addEventListener("change", draw);
    draw();
  }

  // ── 원본 한 개 — 이미지·영상·오디오·PDF 는 띄우고, 글 항목은 글을 싣는다 ─────────
  const rawUrl = (cfg, D, it) => (it.path ? HC.rawUrl(D.I.raw_base, it.path) : null);
  const TEXT_EXT = ["txt", "md", "json", "csv", "log", "jsonl"];
  const isText = (it) => !!it.path && TEXT_EXT.includes(HC.extOf(it.path));
  const openLink = (cfg, D, it) => `<a class="bv-open" href="${attr(rawUrl(cfg, D, it))}" target="_blank" rel="noopener">원본 열기 ↗</a>`;
  const mediaDiv = (cfg, D, it) => (isText(it) ? openLink(cfg, D, it) : it.path
    ? `<div class="hc-media" data-u="${attr(rawUrl(cfg, D, it))}" data-e="${attr(HC.extOf(it.path))}"${it.vc ? ` data-vc="${attr(it.vc)}"` : ""}${it.ac ? ` data-ac="${attr(it.ac)}"` : ""}${it.tc ? ` data-tc="${attr(it.tc)}"` : ""}></div>`
    : "");
  const kv = (rows) => `<dl class="bv-kv">${rows.filter((r) => r[1] != null && r[1] !== "").map(([k, v, html]) => `<dt>${HC.attr(k)}</dt><dd>${html ? v : HC.attr(v)}</dd>`).join("")}</dl>`;
  const itemRows = (cfg, it) => [["id", it.id], ["모달리티", modName(cfg, it.mod)], cfg.grpName ? [cfg.grpName, cfg.grpLabel ? cfg.grpLabel(it.grp) : it.grp] : null,
    ["시각", it.t], ["크기", it.bytes ? (it.bytes >= 2 ** 20 ? `${fmt(it.bytes / 2 ** 20, 2)} MB` : `${fmt(it.bytes / 2 ** 10, 1)} KB`) : null], ...(it.meta || [])].filter(Boolean);

  // ── 문항 샘플 ────────────────────────────────────────────────────────
  async function samples(cfg) {
    const el = host(cfg, "samples"); const D = await boot(cfg, el); if (!D) return;
    const G = !!cfg.grpName, all = D.Q.rows, p = P(cfg), K = cfg.key;
    const splitV = values({ val: (r) => r.split, order: cfg.splitOrder }, all).vs;
    const grpV = G ? values({ val: (r) => r.grp, order: cfg.grpOrder }, all).vs : [];
    const cdims = cfg.qDims.filter((d) => d.cond !== false);
    const CXV = cdims.map((d) => [d.k, values(d, all).vs]);
    el.innerHTML = `
      <div class="controls">
        ${sel(`${K}_s_split`, cfg.splitLabel, [["all", "전체"], ...splitV.map((s) => [s, cfg.splitName[s] || s])], "all")}
        ${G ? sel(`${K}_s_grp`, cfg.grpName, [["all", "전체"], ...grpV.map((g) => [g, cfg.grpLabel ? cfg.grpLabel(g) : g])], "all") : ""}
        <span class="hc-pair"><label for="${K}_s_cx">조건</label><select id="${K}_s_cx" class="hc-cx">${HC.cxOpts(vocab(cdims), CXV, "")}</select></span></div>
      <div class="controls"><label for="${K}_s_find">찾기</label><input id="${K}_s_find" class="hc-find" type="search" placeholder="문항 id·질문·정답의 낱말" autocomplete="off">
        <span class="hc-cnt" id="${K}_s_cnt"></span></div>
      <div class="controls"><label for="${K}_s_q">문항</label><select id="${K}_s_q" style="max-width:100%;min-width:0;flex:1 1 320px"></select></div>
      <div class="grid-2">
        <div class="panel"><h3>문항</h3><div id="${K}_s_qbox"></div></div>
        <div class="panel"><h3 id="${K}_s_eh">근거</h3><p class="sub">${cfg.evDef}</p><div id="${K}_s_ev"></div></div>
      </div>
      ${prov(cfg, D)}`;
    const $ = (s) => el.querySelector(s);
    const base_ = () => {
      const sp = $(`#${K}_s_split`).value, gp = G ? $(`#${K}_s_grp`).value : "all", f = cond(cdims, $(`#${K}_s_cx`).value);
      return all.filter((r) => (sp === "all" || r.split === sp) && (gp === "all" || r.grp === gp) && f(r));
    };
    const cur = () => {
      const n = $(`#${K}_s_find`).value.trim().toLowerCase();
      return base_().filter((r) => !n || r.id.toLowerCase() === n || r.question.toLowerCase().includes(n) || String(r.answer).toLowerCase().includes(n));
    };
    const syncX = () => {
      const sp = $(`#${K}_s_split`).value, gp = G ? $(`#${K}_s_grp`).value : "all", cx = $(`#${K}_s_cx`).value;
      HC.qset(p.qx, sp !== "all" || gp !== "all" || cx ? `${sp}:${gp}:${cx}` : null);
    };
    const fill = (keep) => {
      const rows = cur(), prev = keep === undefined ? $(`#${K}_s_q`).value : keep;
      $(`#${K}_s_q`).innerHTML = rows.map((r) => `<option value="${attr(r.id)}">${HC.attr(`[${cfg.splitName[r.split] || r.split}${G ? ` · ${cfg.grpLabel ? cfg.grpLabel(r.grp) : r.grp}` : ""}] ${r.question.slice(0, 90)}`)}</option>`).join("");
      if (rows.some((r) => r.id === prev)) $(`#${K}_s_q`).value = prev;
      const b = base_().length;
      $(`#${K}_s_cnt`).textContent = rows.length === b ? `${nf(b)}문항` : `일치 ${nf(rows.length)} / ${nf(b)}문항`;
      syncX(); show();
    };
    const show = () => {
      const rows = cur(), r = rows.find((x) => x.id === $(`#${K}_s_q`).value) || rows[0];
      if (!r) { $(`#${K}_s_qbox`).innerHTML = `<div class="loading">고른 조건에 문항이 없다.</div>`; $(`#${K}_s_ev`).innerHTML = ""; return; }
      HC.qset(p.q, r.id);
      const chips = [cfg.splitName[r.split] || r.split, cfg.typeName[r.type] || r.type, G ? (cfg.grpLabel ? cfg.grpLabel(r.grp) : r.grp) : null, `근거 ${nf(r.evi.length)}개`].filter(Boolean);
      $(`#${K}_s_qbox`).innerHTML = `
        <div class="bv-chips">${chips.map((c) => `<span class="chip">${HC.attr(c)}</span>`).join("")}</div>
        <div class="bv-blk"><h4>질문</h4><p class="bv-txt">${HC.attr(r.question)}</p></div>
        <div class="bv-blk"><h4>정답</h4><p class="bv-txt">${HC.attr(r.answer)}</p></div>
        ${r.notes ? `<div class="bv-blk"><h4>저자 메모 (notes)</h4><p class="bv-txt">${HC.attr(r.notes)}</p></div>` : ""}
        ${(r.extra || []).length ? `<div class="bv-blk"><h4>문항 정보</h4>${kv(r.extra)}</div>` : ""}
        ${r.miss ? `<div class="hc-issue"><b>대응 없음</b> — 근거 id ${nf(r.miss)}개는 데이터에 그 항목이 없다.</div>` : ""}
        <div class="bv-meta">문항 id ${HC.attr(r.id)}</div>`;
      $(`#${K}_s_eh`).textContent = `근거 ${nf(r.evi.length)}개`;
      $(`#${K}_s_ev`).innerHTML = r.evi.length ? r.evi.map((it, i) => `<details class="bv-item"${i < 3 ? " open" : ""}>
          <summary><i class="bv-dot" style="background:${color(cfg, it.mod)}"></i>${HC.attr(it.label || it.id)} · ${HC.attr(modName(cfg, it.mod))}</summary>${mediaDiv(cfg, D, it)}
          <div class="bv-meta">${HC.linkTo(gid(cfg, "browser"), p.i, it.id, `${cfg.tabName.browser}에서 메타데이터·다른 근거 문항 보기 →`, "", p.ix)}</div>
          ${kv(itemRows(cfg, it).slice(1))}
          ${it.text ? `<div class="bv-meta">${HC.attr(cfg.textName[it.mod] || "내용")}</div><div class="bv-pre">${HC.attr(it.text)}</div>` : ""}</details>`).join("")
        : `<div class="loading">이 문항은 근거 항목이 없다${r.miss ? "(근거 id 가 데이터와 대응하지 않음)" : ""}.</div>`;
      HC.lazyMedia($(`#${K}_s_ev`));
    };
    const apply = (v) => {   // 문항 하나(p.q) — 거르기를 풀고 그 문항을 연다
      const r = D.qById.get(v); if (!r) return false;
      $(`#${K}_s_split`).value = "all"; if (G) $(`#${K}_s_grp`).value = "all"; $(`#${K}_s_cx`).value = ""; $(`#${K}_s_find`).value = "";
      fill(r.id); return true;
    };
    const applyX = (v, keep = null) => {   // 목록(p.qx = 분할|all:그룹|all:조건)
      if (!v) return false;
      const [sp, rest] = cut(v, ":"), [gp, cx] = cut(rest, ":");
      $(`#${K}_s_split`).value = splitV.includes(sp) ? sp : "all";
      if (G) $(`#${K}_s_grp`).value = grpV.includes(gp) ? gp : "all";
      $(`#${K}_s_cx`).value = cx; if ($(`#${K}_s_cx`).value !== cx) $(`#${K}_s_cx`).value = "";
      $(`#${K}_s_find`).value = "";
      fill(keep); return true;
    };
    [`#${K}_s_split`, `#${K}_s_cx`].concat(G ? [`#${K}_s_grp`] : []).forEach((s) => $(s).addEventListener("change", () => fill()));
    $(`#${K}_s_find`).addEventListener("input", () => fill());
    $(`#${K}_s_q`).addEventListener("change", show);
    window.addEventListener("hc-state", (e) => { if (e.detail.k === p.q) apply(e.detail.v); else if (e.detail.k === p.qx) applyX(e.detail.v); });
    if (!applyX(HC.qget(p.qx), HC.qget(p.q)) && !apply(HC.qget(p.q))) fill();
  }

  // ── 브라우저 ─────────────────────────────────────────────────────────
  async function browser(cfg) {
    const el = host(cfg, "browser"); const D = await boot(cfg, el); if (!D) return;
    const G = !!cfg.grpName, items = D.I.items, p = P(cfg), K = cfg.key, PAGE = 400;
    const modV = values({ val: (it) => it.mod, order: cfg.modOrder }, items).vs;
    const grpV = G ? values({ val: (it) => it.grp, order: cfg.grpOrder }, items).vs : [];
    const cdims = cfg.itemDims.filter((d) => d.cond !== false);
    const CXV = cdims.map((d) => [d.k, values({ ...d, top: 0 }, items).vs]);
    el.innerHTML = `
      <div class="controls">
        ${G ? sel(`${K}_b_grp`, cfg.grpName, [["all", "전체"], ...grpV.map((g) => [g, cfg.grpLabel ? cfg.grpLabel(g) : g])], "all") : ""}
        ${sel(`${K}_b_mod`, "모달리티", [["all", "전체"], ...modV.map((m) => [m, modName(cfg, m)])], "all")}
        <span class="hc-pair"><label for="${K}_b_cx">조건</label><select id="${K}_b_cx" class="hc-cx">${HC.cxOpts(vocab(cdims), CXV, "")}</select></span></div>
      <div class="controls"><label for="${K}_b_find">찾기</label><input id="${K}_b_find" class="hc-find" type="search" placeholder="${HC.attr(cfg.findHint)}" autocomplete="off">
        <span class="hc-cnt" id="${K}_b_n"></span></div>
      <div class="grid-2">
        <div class="panel"><h3>${cfg.itemNoun} 목록</h3><p class="sub">${cfg.listDef} 색 = 모달리티.</p><div id="${K}_b_list" class="bv-list"></div></div>
        <div class="panel"><h3>${cfg.itemNoun} 정보</h3><p class="sub">${cfg.infoDef}</p>${cfg.infoNote ? `<p class="hc-def">${cfg.infoNote}</p>` : ""}<div id="${K}_b_info"><div class="loading">왼쪽에서 고른다.</div></div></div>
      </div>
      ${prov(cfg, D)}`;
    const $ = (s) => el.querySelector(s);
    let hit_ = [], shown = 0, cur = null;
    const btn = (it) => `<button type="button" class="bv-f${cur === it.id ? " sel" : ""}" data-id="${attr(it.id)}"><i class="bv-dot" style="background:${color(cfg, it.mod)}"></i>${HC.attr(it.label || it.id)}</button>`;
    const more = () => {
      const next = hit_.slice(shown, shown + PAGE); shown += next.length;
      $(`#${K}_b_list .bv-more`)?.remove();
      $(`#${K}_b_list`).insertAdjacentHTML("beforeend", next.map(btn).join("") + (shown < hit_.length ? `<button type="button" class="btn-ghost bv-more">더 보기 (${nf(shown)} / ${nf(hit_.length)})</button>` : ""));
    };
    const list = () => {
      const gp = G ? $(`#${K}_b_grp`).value : "all", md = $(`#${K}_b_mod`).value, f = cond(cdims, $(`#${K}_b_cx`).value), n = $(`#${K}_b_find`).value.trim().toLowerCase();
      hit_ = items.filter((it) => (gp === "all" || it.grp === gp) && (md === "all" || it.mod === md) && f(it)
        && (!n || it.id.toLowerCase().includes(n) || (it.label || "").toLowerCase().includes(n) || (it.text || "").toLowerCase().includes(n)));
      shown = 0; $(`#${K}_b_list`).innerHTML = hit_.length ? "" : `<div class="loading">고른 조건에 맞는 ${cfg.itemNoun}이 없다.</div>`;
      if (hit_.length) more();
      $(`#${K}_b_n`).textContent = hit_.length === items.length ? `${cfg.itemNoun} ${nf(items.length)}개` : `일치 ${nf(hit_.length)} / ${cfg.itemNoun} ${nf(items.length)}개`;
    };
    const syncX = () => {
      const gp = G ? $(`#${K}_b_grp`).value : "all", md = $(`#${K}_b_mod`).value, cx = $(`#${K}_b_cx`).value;
      HC.qset(p.ix, gp !== "all" || md !== "all" || cx ? `${gp}:${md}:${cx}` : null);
    };
    const info = (it) => {
      const qs = it.q.map((id) => HC.linkTo(gid(cfg, "samples"), p.q, id, HC.attr(cfg.qShort(D.qById.get(id))), "문항 샘플에서 열기", p.qx)).join(" ");
      $(`#${K}_b_info`).innerHTML = `${isText(it) ? openLink(cfg, D, it) : it.path ? HC.media(rawUrl(cfg, D, it), HC.extOf(it.path), { vc: it.vc, ac: it.ac, tc: it.tc }) : ""}
        ${kv([...itemRows(cfg, it), ["근거로 둔 문항", qs || "없음", true]])}
        ${it.text ? `<div class="bv-meta">${HC.attr(cfg.textName[it.mod] || "내용")}</div><div class="bv-pre">${HC.attr(it.text)}</div>` : ""}`;
    };
    const select = (id, reveal) => {
      const it = D.byId.get(id); if (!it) return false;
      cur = id;
      el.querySelectorAll(`#${K}_b_list .bv-f.sel`).forEach((x) => x.classList.remove("sel"));
      let b = el.querySelector(`#${K}_b_list .bv-f[data-id="${CSS.escape(id)}"]`);
      while (!b && reveal && shown < hit_.length && hit_.some((x) => x.id === id)) { more(); b = el.querySelector(`#${K}_b_list .bv-f[data-id="${CSS.escape(id)}"]`); }
      if (b) { b.classList.add("sel"); if (reveal) b.scrollIntoView({ block: "nearest" }); }
      info(it); HC.qset(p.i, id); return true;
    };
    const apply = (v) => {   // 항목 하나(p.i) — 거르기를 풀고 그 항목을 연다
      if (!D.byId.get(v)) return false;
      if (G) $(`#${K}_b_grp`).value = "all"; $(`#${K}_b_mod`).value = "all"; $(`#${K}_b_cx`).value = ""; $(`#${K}_b_find`).value = "";
      list(); syncX(); return select(v, true);
    };
    const applyX = (v, keep = null) => {   // 목록(p.ix = 그룹|all:모달리티|all:조건)
      if (!v) return false;
      const [gp, rest] = cut(v, ":"), [md, cx] = cut(rest, ":");
      if (G) $(`#${K}_b_grp`).value = grpV.includes(gp) ? gp : "all";
      $(`#${K}_b_mod`).value = modV.includes(md) ? md : "all";
      $(`#${K}_b_cx`).value = cx; if ($(`#${K}_b_cx`).value !== cx) $(`#${K}_b_cx`).value = "";
      $(`#${K}_b_find`).value = ""; cur = null;
      list(); syncX(); HC.qset(p.i, null);
      $(`#${K}_b_info`).innerHTML = `<div class="loading">왼쪽에서 고른다.</div>`;
      if (keep && hit_.some((x) => x.id === keep)) select(keep, true);
      return true;
    };
    $(`#${K}_b_list`).addEventListener("click", (e) => {
      if (e.target.closest(".bv-more")) return more();
      const b = e.target.closest(".bv-f"); if (b) select(b.dataset.id, false);
    });
    [`#${K}_b_mod`, `#${K}_b_cx`].concat(G ? [`#${K}_b_grp`] : []).forEach((s) => $(s).addEventListener("change", () => { list(); syncX(); }));
    $(`#${K}_b_find`).addEventListener("input", list);
    window.addEventListener("hc-state", (e) => { if (e.detail.k === p.i) apply(e.detail.v); else if (e.detail.k === p.ix) applyX(e.detail.v); });
    if (!applyX(HC.qget(p.ix), HC.qget(p.i)) && !apply(HC.qget(p.i))) list();
  }

  return { overview, composition, qstats, samples, browser, load, values, hit };
})();

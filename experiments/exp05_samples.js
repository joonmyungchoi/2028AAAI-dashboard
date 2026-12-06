// Exp 05 문항 샘플 탭 — 문항 하나를 골라 질문·정답·풀이 단계와 근거 파일의 원본·저자 근거 설명·Gold 텍스트를 나란히 보여 준다 (데이터 data/exp05_samples.json · 원본 raw/)
async function render_exp05_samples() {
  const el = document.getElementById("exp05_samples");
  const [S, Q] = await Promise.all([HC.load("exp05_samples"), HC.load("exp05_questions")]);
  if (!S) return HC.missing(el, "exp05_samples");
  if (!Q) return HC.missing(el, "exp05_questions");
  HC.css("hc-s-style", `
    .hc-blk{margin:0 0 .9rem}
    .hc-blk h4{margin:0 0 .3rem;font-size:.78rem;font-weight:700;color:var(--muted)}
    .hc-txt{white-space:pre-wrap;line-height:1.55;font-size:.9rem;margin:0}
    .hc-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:0 0 .9rem}
    .hc-chips .chip{cursor:default}
    .hc-steps{margin:0;padding-left:1.3rem;font-size:.86rem;line-height:1.55}
    .hc-steps li{margin:0 0 .45rem}
    .hc-steps .hc-ev{color:var(--muted);font-family:var(--mono);font-size:.74rem}
    .hc-file{border:1px solid var(--line);border-radius:10px;margin:0 0 .6rem;padding:.45rem .7rem;background:var(--bg-2)}
    .hc-file summary{cursor:pointer;font-family:var(--mono);font-size:.8rem;line-height:1.5;word-break:break-all}
    .hc-file summary i{display:inline-block;width:.6rem;height:.6rem;border-radius:2px;margin-right:.35rem;vertical-align:-.04rem}
    .hc-file .hc-meta{color:var(--muted);font-size:.74rem;font-family:var(--mono);margin:.45rem 0 .2rem}
    .hc-pre{white-space:pre-wrap;word-break:break-word;font-family:var(--mono);font-size:.76rem;line-height:1.5;max-height:320px;overflow:auto;
      background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:.6rem .7rem;margin:.2rem 0 .4rem}`);
  let scope = "fullset";
  // «조건»(근거 파일 수·근거 모달리티·출처·profiling 하위 유형·요구 능력)은 문항 통계가 센 그 행(exp05_questions.json)에 건다 — 막대 값과 목록 개수가 같다
  const QI = {};
  Q.rows.forEach((q) => { QI[`${q.profile}|${q.scope}|${q.id}`] = q; });
  const byN = (arr) => Object.entries(arr.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {})).sort((a, b) => b[1] - a[1]).map((e) => e[0]);
  const CXV = [   // 선택지 — 두 범위·세 프로필을 합쳐 만들어 범위·프로필을 바꿔도 그대로다. 순서는 문항 통계 막대와 같다
    ["nf", HC.NF_BINS.map((b) => b[0])],
    ["mod", [...HC.MOD_ORDER, ...HC.NONFILE].filter((m) => Q.rows.some((q) => HC.QX.mod.ok(q, m)))],
    ["src", byN(Q.rows.map((q) => q.data_source || ""))],
    ["pt", byN(Q.rows.filter((q) => q.qa_type === "profiling").map((q) => q.profiling_type || ""))],
    ["cap", HC.CAP.flatMap(([k]) => byN(Q.rows.flatMap((q) => q[k])).map((l) => `${k}/${l}`))],
  ];
  el.innerHTML = `
    <div class="controls">
      <label>범위</label>${HC.seg("hcs-scope", [["fullset", "풀셋"], ["subset", "서브셋"]], scope)}
      <label for="hcs_prof">프로필</label><select id="hcs_prof">${HC.opts([["all", "전체"], ...HC.PROFILES.map((p) => [p, p])], "Adam")}</select>
      <label for="hcs_qa">과제 유형</label><select id="hcs_qa">${HC.opts([["all", "전체"], ["factual_retention", "factual retention"], ["profiling", "profiling"]], "all")}</select>
      <span class="hc-pair"><label for="hcs_cx">조건</label><select id="hcs_cx" class="hc-cx">${HC.cxOpts(HC.QX, CXV, "")}</select></span>
    </div>
    <div class="controls">
      <label for="hcs_find">찾기</label><input id="hcs_find" class="hc-find" type="search" placeholder="문항 번호·질문·정답의 낱말" autocomplete="off">
      <span class="hc-cnt" id="hcs_cnt"></span></div>
    <div class="controls"><label for="hcs_q">문항</label><select id="hcs_q" style="max-width:100%;min-width:0;flex:1 1 320px"></select></div>
    <div class="grid-2">
      <div class="panel"><h3 id="hcs_qh">문항</h3><div id="hcs_qbox"></div></div>
      <div class="panel"><h3 id="hcs_fh">근거 파일</h3>
        <p class="sub">파일마다 원본 · 저자 근거 설명(evidence_text) · Gold(저자가 만든 파싱 텍스트) 앞 ${HC.nf(S.head_chars)}자. 영상·오디오·PDF 는 첫 근거 시각·쪽부터 열린다.</p>
        <div id="hcs_files"></div></div>
    </div>
    ${HC.prov(S, "data/exp05_samples.json", "_research/site/export_exp05_data.py")}`;
  const $ = (s) => el.querySelector(s);
  const key = (r) => `${r.profile}:${r.id}`;   // 문항 칸의 값 — 프로필 «전체»면 문항 번호가 프로필끼리 겹친다
  const base_ = () => {
    const p = $("#hcs_prof").value, qa = $("#hcs_qa").value, [k, v] = HC.cut($("#hcs_cx").value, ":");
    return S.rows.filter((r) => r.scope === scope && (p === "all" || r.profile === p) && (qa === "all" || r.qa_type === qa)
      && (!k || HC.QX[k].ok(QI[`${r.profile}|${r.scope}|${r.id}`], v)));
  };
  // 찾기 — 문항 번호(#생략 가능)는 정확히, 질문·정답은 낱말이 들어 있으면 남긴다
  const cur = () => {
    const n = $("#hcs_find").value.trim().toLowerCase();
    return base_().filter((r) => !n || r.id === n.replace(/^#/, "") || (r.question || "").toLowerCase().includes(n) || (r.answer || "").toLowerCase().includes(n));
  };
  // keep = 남길 문항(프로필:id). 안 주면 지금 고른 문항을 남기고, null 이면 목록 첫 문항을 연다
  const fillQ = (keep) => {
    const rows = cur(), prev = keep === undefined ? $("#hcs_q").value : keep, allP = $("#hcs_prof").value === "all";
    $("#hcs_q").innerHTML = rows.map((r) => `<option value="${HC.attr(key(r))}">${allP ? `${r.profile} ` : ""}#${esc(r.id)} · ${esc((r.question || "").slice(0, 90))}</option>`).join("");
    if (rows.some((r) => key(r) === prev)) $("#hcs_q").value = prev;
    const all = base_().length;
    $("#hcs_cnt").textContent = rows.length === all ? `${HC.nf(all)}문항` : `일치 ${HC.nf(rows.length)} / ${HC.nf(all)}문항`;
    syncX();
    show();
  };
  // 프로필 «전체»·과제 유형·조건은 hcqx 에 남긴다 — 링크 복사·새로 고침으로 같은 목록이 열린다(고른 문항 하나는 hcq). 기본 상태면 지운다
  const syncX = () => {
    const p = $("#hcs_prof").value, qa = $("#hcs_qa").value, cx = $("#hcs_cx").value;
    HC.qset("hcqx", p === "all" || qa !== "all" || cx ? `${p}:${scope}:${qa}:${cx}` : null);
  };
  const show = () => {
    const rows = cur();
    const r = rows.find((x) => key(x) === $("#hcs_q").value) || rows[0];
    if (!r) { $("#hcs_qbox").innerHTML = `<div class="loading">고른 조건에 문항이 없다.</div>`; $("#hcs_files").innerHTML = ""; return; }
    HC.qset("hcq", `${r.profile}:${r.scope}:${r.id}`);   // 고른 문항을 URL 에 남긴다 — 링크 복사·새로 고침으로 같은 문항이 열린다
    const chips = [HC.QA_NAME[r.qa_type] || r.qa_type, r.profiling_type, r.data_source || "출처 표기 없음", `근거 파일 ${r.files.length}개`].filter(Boolean);
    $("#hcs_qbox").innerHTML = `
      ${r.issue ? `<div class="hc-issue"><b>확인된 데이터 오류</b> — ${esc(r.issue)}</div>` : ""}
      <div class="hc-chips">${chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("")}</div>
      <div class="hc-blk"><h4>질문</h4><p class="hc-txt">${esc(r.question)}</p></div>
      <div class="hc-blk"><h4>정답</h4><p class="hc-txt">${esc(r.answer)}</p></div>
      <div class="hc-blk"><h4>풀이 단계 (rationale)</h4>
        <ol class="hc-steps">${r.rationale.map((s) => `<li>${esc(s.text)}${s.evidence.length ? ` <span class="hc-ev">근거 #${s.evidence.map(esc).join(", #")}</span>` : ""}</li>`).join("")}</ol></div>`;
    $("#hcs_fh").textContent = `근거 파일 ${r.files.length}개`;
    const base = S.raw_base[`${r.profile}_${r.scope}`];
    $("#hcs_files").innerHTML = r.files.length ? r.files.map((f, i) => {
      const ev = r.evidence.filter((e) => e.path === f.path);
      const g = f.gold ? S.gold[f.gold] : null;
      const st = HC.startAt(ev.flatMap((e) => e.locator));
      // 원본이 있는 경로만(폴더·경로 대응 없음 제외) — 실제 태그는 펼칠 때 HC.lazyMedia 가 붙인다
      const mediaDiv = HC.NONFILE.includes(f.modality) ? "" : `<div class="hc-media" data-u="${esc(HC.rawUrl(base, f.path))}" data-e="${esc(HC.extOf(f.path))}"${
        st.t != null ? ` data-t="${st.t}"` : ""}${st.page ? ` data-p="${st.page}"` : ""}${f.vc ? ` data-vc="${esc(f.vc)}"` : ""}${f.ac ? ` data-ac="${esc(f.ac)}"` : ""}${f.tc ? ` data-tc="${esc(f.tc)}"` : ""}></div>`;
      const body = g ? `${g.summary ? `<div class="hc-meta">Gold 요약</div><div class="hc-pre">${esc(g.summary)}</div>` : ""}
          <div class="hc-meta">Gold 텍스트 · 앞 ${HC.nf(Math.min(g.n_chars, S.head_chars))}자 / 전체 ${HC.nf(g.n_chars)}자 · 세그먼트 ${HC.nf(g.n_seg)}개</div>
          <div class="hc-pre">${esc(g.head) || "(빈 텍스트)"}</div>`
        : `<div class="hc-meta">${f.modality === "폴더" ? "폴더 경로 — 문항이 파일이 아니라 폴더 자체를 근거로 든다(Gold 없음)."
            : "Gold 없음 — 원본에 이 경로의 파일이 없다."}</div>`;
      return `<details class="hc-file"${i < 3 ? " open" : ""}>
        <summary><i style="background:${HC.MOD_COLOR[HC.modGroup(f.modality)]}"></i>${esc(f.path)} · ${esc(f.modality)}${ev.length ? ` · 근거 #${ev.map((e) => esc(e.id)).join(", #")}` : ""}</summary>${mediaDiv}
        ${HC.NONFILE.includes(f.modality) ? "" : `<div class="hc-meta">${HC.linkTo("g_hc_browser", "hcf", `${r.profile}:${r.scope}:${f.path}`, "파일 브라우저에서 메타데이터·다른 근거 문항 보기 →", "", "hcfx")}</div>`}
        ${ev.map((e) => `<div class="hc-meta">저자 근거 설명 #${esc(e.id)} · ${esc(e.modality)}${e.locator.length ? ` · ${esc(e.locator.join(", "))}` : ""}</div>
          <p class="hc-txt" style="font-size:.84rem">${esc(e.text)}</p>`).join("")}
        ${body}</details>`;
    }).join("") : `<div class="loading">이 문항은 근거 파일 목록(file_path)이 비어 있다.</div>`;
    HC.lazyMedia($("#hcs_files"));
  };
  // 딥링크(hcq = 프로필:범위:문항id)로 온 문항을 연다 — 범위·프로필을 맞추고 다른 거르기(조건 포함)는 푼다
  const apply = (v) => {
    const q = HC.qparse(v);
    const r = q && S.rows.find((x) => x.profile === q.profile && x.scope === q.scope && x.id === q.rest);
    if (!r) return false;
    scope = r.scope; HC.pickSeg(el, "hcs-scope", scope);
    $("#hcs_prof").value = r.profile; $("#hcs_qa").value = "all"; $("#hcs_cx").value = ""; $("#hcs_find").value = "";
    fillQ(key(r));
    return true;
  };
  // 목록 딥링크(hcqx = 프로필|all:범위:과제 유형|all:조건) — 문항 통계의 막대·표 수가 보낸 목록을 연다. keep = 같이 온 hcq(같은 범위일 때)
  const applyX = (v, keep = null) => {
    const q = HC.qparse(v);
    if (!q || !(q.profile === "all" || HC.PROFILES.includes(q.profile)) || !HC.SCOPE_NAME[q.scope]) return false;
    const [qa, cx] = HC.cut(q.rest, ":");
    scope = q.scope; HC.pickSeg(el, "hcs-scope", scope);
    $("#hcs_prof").value = q.profile;
    $("#hcs_qa").value = HC.QA_NAME[qa] ? qa : "all";
    $("#hcs_cx").value = cx;
    if ($("#hcs_cx").value !== cx) $("#hcs_cx").value = "";   // 선택지에 없는 조건은 버린다
    $("#hcs_find").value = "";
    fillQ(keep);
    return true;
  };
  HC.wireSeg(el, "hcs-scope", (v) => { scope = v; fillQ(); });
  $("#hcs_prof").addEventListener("change", () => fillQ());
  $("#hcs_qa").addEventListener("change", () => fillQ());
  $("#hcs_cx").addEventListener("change", () => fillQ());
  $("#hcs_find").addEventListener("input", () => fillQ());
  $("#hcs_q").addEventListener("change", show);
  window.addEventListener("hc-state", (e) => {
    if (e.detail.k === "hcq") apply(e.detail.v);
    else if (e.detail.k === "hcqx") applyX(e.detail.v);
  });
  const X = HC.qparse(HC.qget("hcqx")), K = HC.qparse(HC.qget("hcq"));
  if (!applyX(HC.qget("hcqx"), X && K && K.scope === X.scope ? `${K.profile}:${K.rest}` : null) && !apply(HC.qget("hcq"))) fillQ();
}

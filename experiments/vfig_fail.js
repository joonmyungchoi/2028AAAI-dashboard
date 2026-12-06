// VFIG 실패 유형 탭(Exp 12) — 유형별 손실 몫(자동 태그) · 심사 상한 · 검토 90장 자동 vs Claude 태그 · 장별 갤러리(Claude 태그 · JM 검수 저장) (data/vfig_fail.json ← fail_table.py)
async function render_vfig_fail() {
  const el = document.getElementById("vfig_fail");
  const d = await getJSON("data/vfig_fail.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_fail.json 없음 — _hub/envs/ir4rl/bin/python -I _research/12_vfig_failure_analysis/scripts/fail_table.py</div>`; return; }
  const H = (await getJSON("data/vfig_fail_tags.json?t=" + Date.now())) || {};
  H.items = H.items || {}; H.check = H.check || {};
  const S = d.summary, C = S.claude, TN = d.tag_names, $ = (id) => document.getElementById(id), E = (v) => esc(v ?? "");
  const pct = (v) => (v == null ? "—" : (100 * v).toFixed(1) + "%"), n1 = (v) => (v == null ? "—" : (+v).toFixed(1)), n2 = (v) => (v == null ? "—" : (+v).toFixed(2));
  const hasPred = new Set(d.pred_img);
  const img = "width:100%;background:#fff;border-radius:6px;display:block";
  const LABELS = ["F1", "F2", "F3", "F4", "F5", "F6", "F7", "기타", "정답 오류", "OK"];
  const SPLITS = [["S1", "구간별"], ["S2", "도형 유형별"], ["S3", "계획 먼저"], ["S4", "거친→세밀"], ["S5", "의미 묶음별"], ["없음", "없음"]];
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => fetch("/api/vfig-fail-tags", { method: "POST", body: JSON.stringify(H) })
    .then((r) => { $("vf_saved").textContent = r.ok ? `저장됨 ${new Date().toLocaleTimeString()}` : "저장 실패"; }), 300); };
  const tagLabel = (t) => (/^F\d$/.test(t) ? `${t} ${TN[t] || ""}` : t);
  const PLAIN = { F1: "같은 코드를 되풀이하다 잘림", F2: "그림이 길어 끝까지 못 씀", F3: "코드 문법 오류", F4: "화살표·연결선이 틀림", F5: "글자·모양·색이 틀림",
    F6: "상자·도형 개수가 틀림", F7: "위치·배치가 틀림", 기타: "기타", OK: "큰 차이 없음", "정답 오류": "정답 그림이 깨짐" };
  const plainLabel = (t) => `${PLAIN[t] || t}${/^F\d$/.test(t) ? ` (${t})` : ""}`;
  const checkIds = new Set(C ? C.check.ids : []), review = new Set(S.review_ids);
  const SPLIT_NOTE = "분해 방식(쪼개기) = SVG 를 한 번에 다 쓰지 않고 단계로 나눠 쓰는 방법 · 2단계에서 시험할 후보다 — S1 구간별(왼쪽·오른쪽 패널을 따로) · S2 도형 유형별(상자 → 선 → 화살표 → 글자) · S3 계획 먼저(상자·연결 목록을 먼저 쓰고 코드) · S4 거친 것 → 세밀한 것(위치 먼저, 색·글꼴 나중) · S5 의미 묶음별(Encoder 블록 → Decoder 블록 → 사이 연결).";

  el.innerHTML = `
    <div class="panel"><h3>실패 유형별 손실 몫 — 자동 태그 기준 (${S.n}장)</h3>
      <p class="sub">공개 VFIG-4B · VFIG-Bench ${S.n}장 · 탐욕(최대 8,192) · 심사 ${E(S.judge)}. 점수 = 4축 평균 ×100(렌더 실패 = 0) · 손실 = 그 장의 심사 상한(정답 vs 정답) − 점수.
      «몫(나눔)» = 장의 손실을 그 장 태그 수로 나눠 더함(합 100%) · «몫(포함)» = 태그마다 장 손실 전부(합 > 100%). 「맞는 쪼개기」는 앱 가설(plan §3-4)이다.</p>
      <p class="sub">종합(실패=0) <b>${n1(S.score_f0)}</b> · 렌더 ${pct(S.render_rate)} · 전체 손실 ${n1(S.by_tag.total_loss)} · 잘림 폭주 ${S.trunc["폭주"]} · 예산 부족 ${S.trunc["예산 부족"]}</p>
      <div id="vf_tags" class="tbl-wrap"></div>
      <p class="note">태그 — F1 폭주(잘림 · 정답 &lt; 7,000 토큰) · F2 길이 초과(잘림 · 정답 ≥ 7,000) · F3 문법·누출(잘림 없이 렌더 실패 또는 SVG 안 자연어) · F4 연결(심사 connectivity 축 &lt; 0.7 — 연결 F1 사람 확인을 생략해 plan §3-1 대체 기준) · F5 글자·세부(글자 재현율 &lt; 0.8 또는 details &lt; 0.7) · F6 개수(종류별 요소 개수 차 &gt; 0.2) · F7 배치(layout &lt; 0.7 · F4~F6 아님) · OK(점수 ≥ 상한 − 5) · 기타(어디에도 안 듦 · 손실 &gt; 5). 한 장에 태그가 여럿 붙을 수 있다.</p></div>
    <div class="panel"><h3>심사 상한 — 같은 심사로 «정답 vs 정답»</h3>
      <p class="sub">상한이 100 에서 멀면 그 축의 낮은 점수는 모델이 아니라 심사 한계일 수 있다. «출력» = 렌더된 ${Math.round(S.render_rate * S.n)}장의 평균, «상한» = ${S.upper.n}장의 평균.</p>
      <div id="vf_upper" class="tbl-wrap"></div></div>
    ${C ? `<div class="panel"><h3>검토 90장 — 자동 태그 vs Claude 태그</h3>
      <p class="sub">검토 90장 = 손실 상위 60 + 나머지에서 무작위 30(seed 0) · 이 90장이 전체 손실의 ${pct(C.coverage)}.
      Claude 태그 = 정답·출력 그림만 보고(자동 태그·점수는 안 보고) 고른 «주된 실패» 하나(기준표 _research/12_vfig_failure_analysis/scripts/claude_tag_rubric.md) · JM 이 검수에서 «반대»하고 고친 장은 고친 유형.
      «Claude 몫» = 90장 안에서 Claude 가 고른 유형에 그 장 손실 전부(한 장에 하나) · «Claude 397장 추정 몫» = 상위 60장 전수 + 무작위 30장 × ${((S.n - 60) / 30).toFixed(1)} 가중(층화 추정 · 셀에 마우스를 올리면 95% 구간).
      같은 식으로 자동 태그를 추정하면 F6 ${pct(C.strat.auto_est.F6)}(실제 397장 ${pct(S.by_tag.rows.find((x) => x.tag === "F6").share_split)}) — 무작위 30장뿐이라 추정 오차가 이만큼 크다.</p>
      <p class="sub">장 단위 일치(Claude 주된 실패가 그 장의 자동 태그 안에 있음 · 정답 오류 제외) <b>${C.agree}/${C.n_eval} = ${pct(C.agree / C.n_eval)}</b> — 기준 ≥ 70%(plan §4) ·
      렌더된 장만 ${C.agree_render}/${C.n_eval_render} = ${pct(C.agree_render / C.n_eval_render)} · 손실 상위 60장 ${C.agree_top[0]}/${C.agree_top[1]} · 무작위 30장 ${C.agree_rnd[0]}/${C.agree_rnd[1]} ·
      우연 수준(라벨을 장 사이에서 섞었을 때) ${pct(C.chance)} · JM 검수 ${C.check.done}/20 · 동의 ${C.check.agree}(집계 시점)</p>
      <div id="vf_cmp" class="tbl-wrap"></div>
      <h3 style="margin-top:1rem">Claude 쪼개기 의견 — 주된 실패 × 쪼개기 (장 수)</h3>
      <p class="sub">${SPLIT_NOTE} «앱 가설» = plan §3-4 의 맞는 쪼개기.</p>
      <div id="vf_split" class="tbl-wrap"></div></div>` : ""}
    <div class="panel"><h3>장별 갤러리 — 정답 | 출력 · Claude 태그 · JM 검수</h3>
      <p class="sub">검수 — 카드마다 Claude 설명이 그림에서 보이고 그게 정답과 가장 크게 다른 점이면 <b>동의</b>, 아니면 <b>반대</b>를 누르고 가장 큰 차이의 유형을 고른다. 누르면 바로 저장된다(<span id="vf_saved">—</span>).
      JM 검수 20장 = 검토 90장 중 렌더된 장에서 무작위(seed 0). 분해 방식 칸은 Claude 의견이 미리 골라져 있다(안 건드려도 된다). ${SPLIT_NOTE}</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
        <label class="sub">보기 <select id="vf_view"><option value="check">JM 검수 20장</option><option value="review">검토 90장</option><option value="all">전체 ${S.n}장</option></select></label>
        <label class="sub">자동 태그 <select id="vf_tag"><option value="">전체</option>${Object.keys(TN).map((t) => `<option value="${t}">${E(tagLabel(t))}</option>`).join("")}</select></label>
        <label class="sub">SC 구간 <select id="vf_sc"><option value="">전체</option>${["0–30", "30–60", "60–90", "90–120", "120–150", "150+"].map((b) => `<option>${b}</option>`).join("")}</select></label>
        <label class="sub">정렬 <select id="vf_sort"><option value="loss">손실 큰 순</option><option value="score">점수 낮은 순</option><option value="sc">SC 큰 순</option></select></label>
        <label class="sub"><input type="checkbox" id="vf_todo"> 검수 안 한 것만</label>
        <span class="sub" id="vf_cnt"></span></div>
      <div id="vf_gal" style="margin-top:.6rem"></div>
      <div style="display:flex;gap:8px;justify-content:center;margin-top:.6rem"><button id="vf_prev">이전</button><span class="sub" id="vf_page"></span><button id="vf_next">다음</button></div></div>`;

  // 1. 유형 표(자동 태그 · 397장)
  const ex = (ids) => ids.map((i) => `<a href="#" data-goto="${E(i)}" style="color:var(--acc)">${E(i.replace(/^(arxiv_svg__|paper2fig_svg__)/, "").slice(0, 28))}</a>`).join("<br>");
  sortableTable("vf_tags", [
    { k: "tag", t: "유형", cls: "", fmt: (v) => E(tagLabel(v)) }, { k: "n", t: "장 수" },
    { k: "share_split", t: "손실 몫(나눔)", fmt: pct }, { k: "share_incl", t: "손실 몫(포함)", fmt: pct },
    { k: "sc_bins", t: "SC 구간 분포(0–30·30–60·60–90·90–120·120–150·150+)", cls: "", fmt: (v) => Object.values(v).join(" · ") },
    { k: "examples", t: "대표 예(손실 큰 3장)", cls: "", fmt: ex }, { k: "split_hyp", t: "맞는 쪼개기(앱 가설)", cls: "", fmt: E },
  ], S.by_tag.rows.slice(), "share_split", false);
  el.querySelectorAll("[data-goto]").forEach((a) => a.onclick = (e) => { e.preventDefault(); goto(a.dataset.goto); });

  // 2. 상한
  sortableTable("vf_upper", [{ k: "ax", t: "축", cls: "", fmt: E }, { k: "o", t: "출력", fmt: n1 }, { k: "u", t: "상한", fmt: n1 }],
    [{ ax: "종합(4축 평균)", o: S.score_f0, u: S.upper.score }, ...["presence", "layout", "connectivity", "details"].map((a) => ({ ax: a, o: S.axes[a], u: S.upper[a] }))], "ax", true);

  // 3. 검토 90장 — 자동 vs Claude · 쪼개기 교차표
  if (C) {
    const auto = Object.fromEntries(C.auto90.rows.map((x) => [x.tag, x]));
    sortableTable("vf_cmp", [
      { k: "tag", t: "유형", cls: "", fmt: (v) => E(tagLabel(v)) },
      { k: "a_n", t: "자동 태그 장 수" }, { k: "a_share", t: "자동 태그 몫(나눔)", fmt: pct },
      { k: "n", t: "Claude 장 수" }, { k: "share", t: "Claude 몫", fmt: pct }, { k: "n_in_auto", t: "Claude 장 중 자동 태그에도 있는 장" },
      { k: "est", t: "Claude 397장 추정 몫", fmt: (v, r) => `<span title="95% 구간 ${pct(C.strat.lo[r.tag])} – ${pct(C.strat.hi[r.tag])}">${pct(v)}</span>` },
    ], C.rows.map((x) => ({ ...x, a_n: (auto[x.tag] || {}).n || 0, a_share: (auto[x.tag] || {}).share_split || 0, est: C.strat.claude[x.tag] })), "est", false);
    const sc = SPLITS.map(([k]) => k);
    sortableTable("vf_split", [{ k: "tag", t: "주된 실패(Claude)", cls: "", fmt: (v) => E(tagLabel(v)) }, ...sc.map((s) => ({ k: s, t: s })), { k: "hyp", t: "앱 가설", cls: "", fmt: E }],
      C.rows.filter((x) => x.n).map((x) => ({ tag: x.tag, ...C.split_x[x.tag], hyp: x.split_hyp })), "tag", true, { tag: "합계", ...C.split_tot, hyp: "" });
  }

  // 4. 갤러리
  const PER = 20; let page = 0, only = null;
  const inView = (x) => { const v = $("vf_view").value; return v === "all" || (v === "review" ? review.has(x.id) : checkIds.has(x.id)); };
  const rowsF = () => {
    const r = d.rows.filter((x) => (only ? x.id === only : inView(x) && (!$("vf_tag").value || x.tags.includes($("vf_tag").value))
      && (!$("vf_sc").value || x.sc_bin === $("vf_sc").value) && (!$("vf_todo").checked || (checkIds.has(x.id) && !(H.check[x.id] || {}).ok))));
    const k = $("vf_sort").value; return r.sort((a, b) => (k === "loss" ? b.loss - a.loss : k === "score" ? a.score - b.score : b.sc - a.sc));
  };
  const claudeBox = (x) => {
    if (!x.c_main) return "";
    const ck = H.check[x.id] || {}, sp = (H.items[x.id] || {}).split || x.c_split, id = E(x.id);
    const desc = x.c_gt ? `<div style="margin-top:.25rem">정답 — ${E(x.c_gt)}</div><div>출력 — ${E(x.c_out)}</div>` : `<div style="margin-top:.25rem">${E(x.c_reason)}</div>`;
    const chk = checkIds.has(x.id) ? `<div style="margin-top:.45rem"><b>이 설명이 그림에서 보이고, 가장 큰 차이인가요?</b><br>
        ${["동의", "반대"].map((v) => `<label><input type="radio" name="ck_${id}" value="${v}" data-ck="${id}" ${ck.ok === v ? "checked" : ""}> ${v}</label>`).join(" ")}
        <span data-fixwrap="${id}" style="display:${ck.ok === "반대" ? "inline" : "none"}"> · 가장 큰 차이 <select data-fix="${id}"><option value="">—</option>${LABELS.map((f) => `<option value="${f}" ${ck.fix === f ? "selected" : ""}>${E(plainLabel(f))}</option>`).join("")}</select></span></div>` : "";
    return `<div style="padding:.45rem .55rem;border:1px solid var(--acc);border-radius:6px;margin-bottom:.45rem">
      Claude 판단 — <b>${E(plainLabel(x.c_main))}</b>${desc}${chk}
      <div style="margin-top:.35rem">도울 분해 방식(쪼개기 · 안 건드려도 됨) <select data-hs="${id}">${SPLITS.map(([k, v]) => `<option value="${k}" ${sp === k ? "selected" : ""}>${k === "없음" ? "없음" : k + " " + v}</option>`).join("")}</select></div></div>`;
  };
  const card = (x) => { const cd = Object.entries(x.count_diff || {}).filter(([, v]) => v != null).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(" · ");
    return `<div style="display:grid;grid-template-columns:1fr 1fr 1.1fr;gap:10px;padding:.6rem 0;border-top:1px solid var(--line, #333)">
      <div><div class="sub">정답</div><img src="demo/vfig_t2_mlvgpu13/${E(x.id)}_gt.jpg" style="${img}"></div>
      <div><div class="sub">출력</div>${hasPred.has(x.id) ? `<img src="demo/vfig_t2_mlvgpu13/${E(x.id)}_pred.jpg" style="${img}">` : `<div class="loading">렌더 실패${x.trunc_kind ? " · " + E(x.trunc_kind) : ""}</div>`}</div>
      <div class="sub" style="font-size:.82rem;line-height:1.5">${claudeBox(x)}<b>${E(x.id)}</b><br>
        점수 <b>${n1(x.score)}</b> · 상한 ${n1(x.upper)} · 손실 <b>${n1(x.loss)}</b> · 자동 태그 <b>${E(x.tags.join(" "))}</b><br>
        presence ${n2(x.presence)} · layout ${n2(x.layout)} · connectivity ${n2(x.connectivity)} · details ${n2(x.details)}<br>
        SC ${x.sc} · 정답 ${x.gt_tokens} 토큰 · 출력 ${x.out_tokens} 토큰${x.trunc_kind ? " · 잘림 " + E(x.trunc_kind) : ""}<br>
        연결 F1 ${n2(x.conn_f1)}(정답 쌍 ${x.gt_pairs ?? "—"} · 출력 쌍 ${x.pred_pairs ?? "—"}) · 글자 재현율 ${n2(x.word_recall)}<br>
        요소 개수 차 ${E(cd) || "—"} · 반복률 ${n2(x.rep_exact)}(틀 ${n2(x.rep_tmpl)})${x.leak ? " · 누출 «" + E(x.leak) + "»" : ""}<br>
        <details><summary>심사 이유</summary>${E(x.reasoning)}</details></div></div>`; };
  const countLine = () => { const done = [...checkIds].filter((i) => (H.check[i] || {}).ok), ok = done.filter((i) => H.check[i].ok === "동의");
    return `검수 ${done.length}/${checkIds.size} · 동의 ${ok.length}`; };
  function draw() {
    const r = rowsF(), np = Math.max(1, Math.ceil(r.length / PER)); page = Math.min(page, np - 1);
    $("vf_cnt").textContent = `${r.length}장 · ${countLine()}`;
    $("vf_page").textContent = `${page + 1} / ${np}`;
    $("vf_gal").innerHTML = r.slice(page * PER, (page + 1) * PER).map(card).join("") || `<div class="loading">해당 장 없음</div>`;
    const G = $("vf_gal"), upd = () => { $("vf_cnt").textContent = `${r.length}장 · ${countLine()}`; save(); };
    G.querySelectorAll("[data-ck]").forEach((b) => b.onchange = () => { const i = b.dataset.ck, c = H.check[i] = H.check[i] || {};
      c.ok = b.value; if (b.value === "동의") delete c.fix;
      G.querySelector(`[data-fixwrap="${CSS.escape(i)}"]`).style.display = b.value === "반대" ? "inline" : "none"; upd(); });
    G.querySelectorAll("[data-fix]").forEach((s) => s.onchange = () => { (H.check[s.dataset.fix] = H.check[s.dataset.fix] || { ok: "반대" }).fix = s.value; upd(); });
    G.querySelectorAll("[data-hs]").forEach((s) => s.onchange = () => { (H.items[s.dataset.hs] = H.items[s.dataset.hs] || {}).split = s.value; upd(); });
  }
  function goto(id) { only = id; page = 0; draw(); $("vf_gal").scrollIntoView({ behavior: "smooth" }); $("vf_cnt").innerHTML += ` · <a href="#" id="vf_clear">필터로 돌아가기</a>`; $("vf_clear").onclick = (e) => { e.preventDefault(); only = null; draw(); }; }
  ["vf_view", "vf_tag", "vf_sc", "vf_sort", "vf_todo"].forEach((k) => $(k).onchange = () => { only = null; page = 0; draw(); });
  $("vf_prev").onclick = () => { page = Math.max(0, page - 1); draw(); };
  $("vf_next").onclick = () => { page += 1; draw(); };
  draw();
}

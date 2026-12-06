// Exp 05 HippoCamp 개요 탭 — 데이터 규모와 네 분석 탭(파일 구성·문항 통계·문항 샘플·파일 브라우저)을 카드로 보여 주고 이동시킨다 · HippoCamp 탭 공용 헬퍼 window.HC 도 여기서 정의한다
window.HC = (() => {
  // 모달리티 = 저자 Gold 의 file_info.file_modality 라벨. 파일이 적은 라벨(code·data·model·unknown·라벨 없음)은 "기타"로 묶는다.
  const MOD_ORDER = ["document", "image", "video", "audio", "text", "기타"];
  // dataviz 기준 팔레트 다크 단계 슬롯 1~6(고정 순서) — validate_palette.js --mode dark --surface #1a1a22 전 항목 통과
  // 폴더·경로 대응 없음 = 문항 근거 목록에만 나오는 비파일 항목 — 무채색 두 단계
  const MOD_COLOR = { document: "#338ced", image: "#e76624", video: "#00a888", audio: "#d28e05", text: "#e24d8b", "기타": "#0aac23", "폴더": "#8b8b95", "경로 대응 없음": "#5f5b6e" };
  const NONFILE = ["폴더", "경로 대응 없음"];
  const ONE = "#a29db3";          // 정체성이 없는 단일 계열 막대 — 모달리티 색과 겹치지 않게 무채색
  const QA_COLOR = { factual_retention: "#8b8b95", profiling: "#9887ef" };
  const SURFACE = "#1a1a22";      // 카드 바탕(--surface) — 누적 막대 조각 사이 2px 틈
  const modGroup = (m) => (MOD_ORDER.includes(m) || NONFILE.includes(m) ? m : "기타");
  const gib = (b) => b / 2 ** 30;
  const nf = (v) => (v == null ? "—" : Number(v).toLocaleString("en-US"));
  const PROFILES = ["Adam", "Bei", "Victoria"];
  const SCOPE_NAME = { fullset: "풀셋", subset: "서브셋" };
  const QA_NAME = { factual_retention: "factual retention", profiling: "profiling" };
  const _cache = {};
  const load = (name) => _cache[name] || (_cache[name] = getJSON(`data/${name}.json?t=${Date.now()}`));
  // 토글 — data-v 값을 "이름:값" 으로 고유하게 둔다(인사이트 상태 재현이 data-v 로 버튼을 찾아 누른다)
  const seg = (name, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) =>
    `<button type="button" data-v="${name}:${v}" class="${v === cur ? "active" : ""}">${esc(l)}</button>`).join("")}</div>`;
  function wireSeg(root, name, onPick) {
    const bs = root.querySelectorAll(`button[data-v^="${name}:"]`);
    bs.forEach((b) => b.addEventListener("click", () => {
      bs.forEach((x) => x.classList.toggle("active", x === b));
      onPick(b.dataset.v.slice(name.length + 1));
    }));
  }
  const pickSeg = (root, name, v) => root.querySelectorAll(`button[data-v^="${name}:"]`)
    .forEach((x) => x.classList.toggle("active", x.dataset.v === `${name}:${v}`));
  const attr = (s) => esc(s).replace(/"/g, "&quot;").replace(/'/g, "&#39;");   // 공용 esc 는 따옴표를 안 바꾼다 — 속성값 전용

  // 공용 조각 스타일 — 탭 이동 링크 · 찾기 입력 · 출처 줄 · 데이터 오류 표시 · 라벨 정의
  const style = document.createElement("style");
  style.textContent = `
    a.hc-go{color:var(--acc);text-decoration:none}
    a.hc-go:hover{text-decoration:underline}
    a.hc-go:focus-visible,.hc-find:focus-visible{outline:2px solid var(--acc);outline-offset:2px;border-radius:4px}
    .hc-find{background:var(--surface-2);color:var(--text);border:1px solid var(--line);border-radius:9px;padding:.5rem .8rem;
      font-family:var(--mono);font-size:.85rem;min-width:0;flex:1 1 220px;max-width:420px}
    .hc-find::placeholder{color:var(--muted)}
    .hc-prov{margin:1.2rem 0 0;font-size:.76rem;line-height:1.6;color:var(--muted)}
    .hc-prov code{font-family:var(--mono);font-size:.72rem;color:var(--text)}
    .hc-prov code,.hc-def code{overflow-wrap:anywhere}   /* 긴 경로가 좁은 화면에서 가로로 넘치지 않게 */
    .hc-issue{border:1px solid var(--bad);border-radius:8px;padding:.45rem .65rem;margin:0 0 .9rem;font-size:.84rem;line-height:1.5;color:var(--text)}
    .hc-issue b{color:var(--bad)}
    .hc-cnt{font-size:.82rem;color:var(--muted);font-family:var(--mono)}
    .hc-def{margin:.15rem 0 0;font-size:.74rem;line-height:1.5;color:var(--muted)}
    .hc-pair{display:inline-flex;align-items:center;gap:.8rem;min-width:0;max-width:100%}   /* 이름표와 칸이 따로 줄바꿈되지 않게 */
    .hc-pair label{flex:none;white-space:nowrap}
    select.hc-cx{max-width:100%;min-width:0}   /* 긴 조건(요구 능력 라벨)이 좁은 화면에서 넘치지 않게 */
    .hc-tip{margin:.35rem 0 1rem;font-size:.74rem;line-height:1.5;color:var(--muted)}   /* 막대·표 수를 누르는 안내 한 줄 */
    .controls + .hc-tip{margin-top:-.6rem}`;
  document.head.appendChild(style);

  // 딥링크 — 항목(문항·파일)을 URL 쿼리에 싣는다. app.js 는 해시(#그룹id)만 읽고 탭을 바꿀 때 해시만 갈아끼우므로
  // 쿼리는 탭을 오가도 남고 «링크 복사»(location.href)에도 실린다. hcq = 프로필:범위:문항id · hcf = 프로필:범위:원본 상대 경로
  const qget = (k) => new URL(location.href).searchParams.get(k);
  function qset(k, v) {
    const u = new URL(location.href);
    if (v == null || v === "") u.searchParams.delete(k); else u.searchParams.set(k, v);
    history.replaceState(null, "", u);
  }
  // key:값 세 칸으로 나눈다 — 경로에 ':' 가 있어도 앞 두 칸만 자른다
  const qparse = (v) => { if (!v) return null; const [a, b, ...c] = v.split(":"); return c.length ? { profile: a, scope: b, rest: c.join(":") } : null; };
  // 다른 탭 항목으로 가는 링크 — href 가 실제 URL 이라 새 창·주소 복사로도 같은 항목이 열린다. 같은 창 클릭은 새로 읽지 않고 탭만 바꾼다
  // drop = 같이 지울 쿼리. 목록(hcqx·hcfx)으로 갈 땐 고른 항목(hcq·hcf)을, 항목으로 갈 땐 목록을 지운다 — 남은 쪽이 끼면 누를 때마다 다른 항목이 열린다
  function linkTo(tab, k, v, label, title = "", drop = "") {
    const u = new URL(location.href); u.searchParams.set(k, v); if (drop) u.searchParams.delete(drop); u.hash = tab;
    return `<a class="hc-go" href="${attr(u.pathname + u.search + u.hash)}" data-go="${tab}" data-k="${k}" data-v="${attr(v)}"${
      drop ? ` data-drop="${drop}"` : ""}${title ? ` title="${attr(title)}"` : ""}>${label}</a>`;
  }
  function go(tab, k, v, drop) {
    if (drop) qset(drop, null);
    qset(k, v);
    gotoTab(tab);                                                              // 처음 여는 탭은 렌더가 쿼리를 읽는다
    window.dispatchEvent(new CustomEvent("hc-state", { detail: { k, v } }));   // 이미 그려진 탭은 이 이벤트로 항목을 바꾼다
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a.hc-go");
    if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // 새 창·새 탭 열기는 브라우저에 맡긴다
    e.preventDefault();
    go(a.dataset.go, a.dataset.k, a.dataset.v, a.dataset.drop);
  });

  // 집계 → 낱개(루브릭 B3) — 문항 통계·파일 구성의 막대·표 수를 누르면 문항 샘플·파일 브라우저가 그 조건으로 걸러져 열린다.
  // 조건 = "키:값". 막대 값과 목록 개수가 같도록 차트가 센 그 행·필드(문항 = exp05_questions.json · 파일 = exp05_browser.json)에 그대로 건다.
  // 목록 쿼리 hcqx = 프로필|all:범위:과제유형|all:키:값 · hcfx = 프로필|all:범위:모달리티|all:키:값 (값에 ':' 가 있을 수 있어 뒤는 통째로 값)
  const NF_BINS = [["0", 0, 0], ["1", 1, 1], ["2", 2, 2], ["3", 3, 3], ["4", 4, 4], ["5", 5, 5], ["6–10", 6, 10], ["11–20", 11, 20], ["21–50", 21, 50], ["51+", 51, 1e9]];
  const CAP = [["search", "search"], ["perception", "evidence_perception"], ["reasoning", "reasoning"]];   // 문항 행의 키 · 저자 agent_cap 이름
  const cut = (s, sep) => { const t = String(s ?? ""), i = t.indexOf(sep); return i < 0 ? [t, ""] : [t.slice(0, i), t.slice(i + 1)]; };
  const monthOf = (s) => { const m = /^(\d{4}-\d{2})/.exec(String(s || "")); return m ? m[1] : ""; };   // export_exp05_data.py month() 와 같은 규칙 · 날짜 없음 = ""
  const QX = {
    nf: { g: "근거 파일 수", t: (v) => `근거 파일 ${v === "51+" ? "51개 이상" : `${v}개`}`,
      ok: (q, v) => { const b = NF_BINS.find((x) => x[0] === v); return !!b && q.n_files >= b[1] && q.n_files <= b[2]; } },
    mod: { g: "근거 파일 모달리티", t: (v) => `근거 모달리티 · ${v}`, ok: (q, v) => q.modalities.some((m) => modGroup(m) === v) },
    src: { g: "출처 데이터셋", t: (v) => `출처 · ${v || "표기 없음"}`, ok: (q, v) => (q.data_source || "") === v },
    pt: { g: "profiling 하위 유형", t: (v) => `profiling 하위 유형 · ${v || "표기 없음"}`, ok: (q, v) => q.qa_type === "profiling" && (q.profiling_type || "") === v },
    cap: { g: "요구 능력 라벨", t: (v) => { const [k, l] = cut(v, "/"); return `요구 능력 · ${(CAP.find((c) => c[0] === k) || [k, k])[1]} · ${l}`; },
      ok: (q, v) => { const [k, l] = cut(v, "/"); return (q[k] || []).includes(l); } },
  };
  const FX = {
    ext: { g: "확장자 · 모달리티 라벨", t: (v) => `확장자 · ${cut(v, "/").join(" · ")}`, ok: (f, v) => { const [e, m] = cut(v, "/"); return f.ext === e && f.modality === m; } },
    month: { g: "생성 월", t: (v) => `생성 월 · ${v || "날짜 없음"}`, ok: (f, v) => monthOf(f.created) === v },
    cited: { g: "근거 사용", t: (v) => (v === "1" ? "근거로 쓰인 파일" : "근거로 안 쓰인 파일"), ok: (f, v) => (f.q.length > 0) === (v === "1") },
  };
  // «조건» 칸의 선택지 — vals = [[키, [값…]], …] 를 키마다 묶음(optgroup)으로. 지금 조건이 선택지에 없으면(범위·프로필을 바꿈) 끝에 붙여 조용히 풀리지 않게 한다
  function cxOpts(X, vals, cur) {
    const o = (k, v) => `<option value="${attr(`${k}:${v}`)}"${`${k}:${v}` === cur ? " selected" : ""}>${esc(X[k].t(v))}</option>`;
    const [ck, cv] = cut(cur, ":"), has = vals.some(([k, vs]) => k === ck && vs.includes(cv));
    return `<option value="">없음</option>${vals.filter(([, vs]) => vs.length).map(([k, vs]) => `<optgroup label="${attr(X[k].g)}">${vs.map((v) => o(k, v)).join("")}</optgroup>`).join("")}${
      cur && !has && X[ck] ? o(ck, cv) : ""}`;
  }
  // 막대 클릭 — plot()(Plotly.newPlot)이 다시 그릴 때마다 처리기를 지우므로 그린 직후에 매번 단다. 막대 위에서는 손가락 커서
  function onPick(id, fn) {
    const gd = document.getElementById(id);
    if (!gd || !gd.on) return;
    const drag = () => gd.querySelector(".nsewdrag");
    gd.on("plotly_click", (e) => { const p = e && e.points && e.points[0]; if (p) fn(p); });
    gd.on("plotly_hover", () => { const d = drag(); if (d) d.style.cursor = "pointer"; });
    gd.on("plotly_unhover", () => { const d = drag(); if (d) d.style.cursor = ""; });
  }
  // 출처 한 줄(루브릭 B5·C1) — 화면 수치의 원천 파일 · 생성 시각 · 만든 스크립트 · 데이터 판
  const prov = (D, file, script, extra = "") => `<p class="hc-prov">출처 — <code>${esc(file)}</code> · ${esc(D.generated_at)} 생성(<code>${esc(script)}</code>) · HF ${esc(D.source.repo)} @ <code>${esc(D.source.revision.slice(0, 10))}</code>${extra}</p>`;
  function css(id, text) {
    if (document.getElementById(id)) return;
    const s = document.createElement("style"); s.id = id; s.textContent = text; document.head.appendChild(s);
  }
  // 공용 스크립트를 한 번만 읽는다(벤치마크 탭의 공용 렌더러 experiments/bench_view.js 등) — app.js 는 dashboard.json 의 실험 id 파일만 읽어서
  const _req = {};
  const require = (src) => _req[src] || (_req[src] = new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = `${src}?t=${Date.now()}`; s.onload = ok; s.onerror = () => no(new Error(`${src} 를 읽지 못했다`));
    document.head.appendChild(s);
  }));
  const missing = (el, name) => { el.innerHTML = `<div class="loading">data/${name}.json 없음 — python3 -I _research/site/export_exp05_data.py</div>`; };
  const opts = (pairs, cur) => pairs.map(([v, l]) => `<option value="${v}"${v === cur ? " selected" : ""}>${esc(l)}</option>`).join("");

  // 원본 파일 보기 — public/raw(_hub/data/hippocamp 심링크) 아래 파일을 브라우저가 바로 연다. 이미지·오디오·영상·PDF 만 띄우고 나머지는 링크만 준다.
  const IMG = ["png", "jpg", "jpeg", "gif", "webp", "bmp"], AUD = ["mp3", "wav", "m4a", "ogg", "flac"], VID = ["mp4", "mkv", "webm", "mov"];
  const VOK = ["h264", "av1", "vp9", "vp8"], AOK = ["aac", "opus", "vorbis", "mp3"];   // 크롬·엣지·파이어폭스가 공통으로 트는 코덱
  const CODEC = { mpeg4: "MPEG-4 Part 2", hevc: "HEVC(H.265)", h264: "H.264", aac: "AAC", ac3: "AC-3", eac3: "E-AC-3", dts: "DTS" };
  const TC_BASE = "transcoded";   // 브라우저가 못 트는 영상의 H.264·AAC 변환본 — public/transcoded(_hub/data/hippocamp_transcoded 심링크)
  const rawUrl = (base, path) => `${base}/${path.split("/").map(encodeURIComponent).join("/")}`;
  const extOf = (path) => (path.includes(".") ? path.split(".").pop().toLowerCase() : "");
  // 근거 위치 문자열 → 영상·오디오 시작 초 · PDF 쪽(첫 값만). 시각은 HH:MM:SS · H:MM:SS · MM:SS 와 그 구간("00:40:31-00:42:08" → 시작 시각)이 섞여 있다.
  function startAt(locs) {
    const o = {};
    (locs || []).forEach((l) => {
      const [unit, ...rest] = String(l).split(" "), v = rest.join(" ");
      if (unit === "timestamp" && o.t == null) { const s = v.split("-")[0].split(":").reduce((a, x) => a * 60 + Number(x), 0); if (Number.isFinite(s)) o.t = s; }
      if (unit === "page" && o.page == null && /^\d+$/.test(v)) o.page = Number(v);
    });
    return o;
  }
  const mediaFail = (el) => { el.outerHTML = `<div class="hc-mnote">원본을 불러오지 못했다 — 공개 주소에서는 원본 인증 링크로 한 번 들어와야 열린다(원본은 라이선스·개인 정보 때문에 공개 미러로 두지 않는다).</div>`; };
  function media(url, ext, o = {}) {
    css("hc-media-style", `
      .hc-img{display:block;max-width:100%;max-height:520px;margin:.3rem 0 .35rem;border-radius:8px;border:1px solid var(--line);background:var(--bg-2)}
      .hc-vid{display:block;width:100%;max-height:460px;margin:.3rem 0 .35rem;border-radius:8px;background:#000}
      .hc-aud{display:block;width:100%;margin:.4rem 0 .35rem}
      .hc-pdf{display:block;width:100%;height:560px;margin:.3rem 0 .35rem;border:1px solid var(--line);border-radius:8px;background:#fff}
      .hc-open{display:inline-block;font-size:.78rem;color:var(--acc);text-decoration:none;margin:0 0 .5rem}
      .hc-open:hover{text-decoration:underline}
      .hc-mnote{color:var(--muted);font-size:.8rem;line-height:1.5;margin:.3rem 0}`);
    const open = `<a class="hc-open" href="${url}" target="_blank" rel="noopener">원본 열기 ↗</a>`;
    const t = o.t ? `#t=${o.t}` : "";
    if (IMG.includes(ext)) return `<img class="hc-img" src="${url}" alt="" loading="lazy" onerror="HC.mediaFail(this)">${open}`;
    if (AUD.includes(ext)) return `<audio class="hc-aud" controls preload="metadata" src="${url}${t}" onerror="HC.mediaFail(this)"></audio>${open}`;
    if (VID.includes(ext)) {
      const cn = (c) => CODEC[c] || esc(c || "없음");
      if (o.tc) return `<video class="hc-vid" controls preload="metadata" src="${rawUrl(TC_BASE, o.tc)}${t}" onerror="HC.mediaFail(this)"></video><div class="hc-mnote">브라우저 재생용 변환본(H.264·AAC)을 튼다 — 원본 코덱은 ${cn(o.vc)}·${cn(o.ac)}.</div>${open}`;
      if (o.vc && !VOK.includes(o.vc)) return `<div class="hc-mnote">영상 코덱이 ${CODEC[o.vc] || esc(o.vc)} 라 브라우저가 재생하지 못한다 — 원본을 내려받아 VLC 등으로 연다.</div>${open}`;
      const note = o.ac && !AOK.includes(o.ac) ? `<div class="hc-mnote">오디오 코덱이 ${CODEC[o.ac] || esc(o.ac)} 라 소리 없이 재생될 수 있다.</div>` : "";
      return `<video class="hc-vid" controls preload="metadata" src="${url}${t}" onerror="HC.mediaFail(this)"></video>${note}${open}`;
    }
    if (ext === "pdf") return `<iframe class="hc-pdf" src="${url}${o.page ? `#page=${o.page}` : ""}" loading="lazy" title="PDF"></iframe>${open}`;
    return `<div class="hc-mnote">.${esc(ext)} 는 브라우저가 바로 보여 주지 못하는 형식이다 — 아래 Gold 텍스트가 이 파일의 파싱 내용이다.</div>${open}`;
  }
  // 접힌 <details> 안의 원본은 펼칠 때 붙인다 — 문항 하나에 근거 파일이 수십 개라 한꺼번에 받지 않는다
  function lazyMedia(root) {
    const fill = (d) => d.querySelectorAll(":scope > .hc-media:not([data-done])").forEach((m) => {
      m.dataset.done = "1";
      m.innerHTML = media(m.dataset.u, m.dataset.e, { t: m.dataset.t ? +m.dataset.t : null, page: m.dataset.p ? +m.dataset.p : null, vc: m.dataset.vc || null, ac: m.dataset.ac || null, tc: m.dataset.tc || null });
    });
    root.querySelectorAll("details[open]").forEach(fill);
    if (!root.dataset.hcLazy) { root.dataset.hcLazy = "1"; root.addEventListener("toggle", (e) => { if (e.target.open) fill(e.target); }, true); }
  }
  return { MOD_ORDER, MOD_COLOR, NONFILE, ONE, QA_COLOR, SURFACE, modGroup, gib, nf, PROFILES, SCOPE_NAME, QA_NAME, load, seg, wireSeg, pickSeg, css, missing, opts,
    rawUrl, extOf, startAt, media, mediaFail, lazyMedia, attr, qget, qset, qparse, linkTo, go, prov,
    NF_BINS, CAP, cut, monthOf, QX, FX, cxOpts, onPick, require };
})();

async function render_exp05_overview() {
  const el = document.getElementById("exp05_overview");
  const [F, Q] = await Promise.all([HC.load("exp05_files"), HC.load("exp05_questions")]);
  if (!F) return HC.missing(el, "exp05_files");
  if (!Q) return HC.missing(el, "exp05_questions");
  HC.css("hc-ov-style", `
    .hc-kpis{display:flex;gap:.8rem;flex-wrap:wrap;margin:0 0 1rem}
    .grid-2 > .panel.hc-card:not([style*="width"]){flex:1 1 calc(50% - .5rem)}
    .hc-card{display:flex;flex-direction:column;gap:.55rem}
    .hc-card .hc-d{color:var(--muted);font-size:.85rem;margin:0;line-height:1.5}
    .hc-stats{display:flex;flex-wrap:wrap;gap:.25rem 1.1rem;font-family:var(--mono);font-size:.8rem;color:var(--muted)}
    .hc-stats b{color:var(--text);font-weight:700}
    .hc-share{display:flex;height:10px;border-radius:5px;overflow:hidden;gap:2px;margin-top:.1rem}
    .hc-share span{display:block;min-width:3px}
    .hc-leg{display:flex;flex-wrap:wrap;gap:.2rem .9rem;font-size:.74rem;color:var(--muted)}
    .hc-leg i{display:inline-block;width:.6rem;height:.6rem;border-radius:2px;margin-right:.3rem;vertical-align:-.04rem}
    .hc-card .btn-ghost{align-self:flex-start;margin:auto 0 .5rem;padding:.4rem .8rem;border-radius:9px;cursor:pointer;font-size:.82rem}`);

  const sum = (rows, k) => rows.reduce((a, r) => a + r[k], 0);
  const full = F.summary.filter((s) => s.scope === "fullset");
  const qf = Q.rows.filter((r) => r.scope === "fullset"), qs = Q.rows.filter((r) => r.scope === "subset");
  const modN = {};
  F.modality.filter((r) => r.scope === "fullset").forEach((r) => { const g = HC.modGroup(r.modality); modN[g] = (modN[g] || 0) + r.n; });
  const qaN = {};
  qf.forEach((r) => { qaN[r.qa_type] = (qaN[r.qa_type] || 0) + 1; });
  const nExt = new Set(F.ext.filter((r) => r.scope === "fullset").map((r) => r.ext)).size;
  const nCited = sum(full, "n_cited");
  const share = (pairs, color, name) => `
    <div class="hc-share">${pairs.map(([k, n]) => `<span style="flex:${n};background:${color(k)}" title="${esc(name(k))} ${HC.nf(n)}"></span>`).join("")}</div>
    <div class="hc-leg">${pairs.map(([k, n]) => `<span><i style="background:${color(k)}"></i>${esc(name(k))} ${HC.nf(n)}</span>`).join("")}</div>`;
  const kpi = (v, l) => `<div class="kpi"><b>${v}</b><span>${l}</span></div>`;
  const cards = [
    { g: "g_hc_files", id: "hcov_files", t: "파일 구성", d: "프로필마다 어떤 종류의 파일이 얼마나 있는가 — 모달리티·용량·생성 월·확장자.",
      stats: [["파일", HC.nf(sum(full, "n_files"))], ["용량", `${HC.gib(sum(full, "bytes")).toFixed(1)} GiB`], ["확장자", `${nExt}종`]],
      viz: share(HC.MOD_ORDER.filter((m) => modN[m]).map((m) => [m, modN[m]]), (m) => HC.MOD_COLOR[m], (m) => m)
        + `<p class="hc-def">막대 = 풀셋 원본 파일의 Gold 모달리티 라벨 · 기타 = code·data·model·unknown·라벨 없음</p>` },
    { g: "g_hc_q", id: "hcov_q", t: "문항 통계", d: "문항이 무엇을 묻고 답에 파일이 몇 개나 필요한가 — 과제 유형·근거 파일 수·근거 모달리티·출처·요구 능력.",
      stats: [["풀셋 문항", HC.nf(qf.length)], ["서브셋 문항", HC.nf(qs.length)], ["근거로 쓰인 파일", HC.nf(nCited)]],
      viz: share(Object.keys(HC.QA_NAME).filter((k) => qaN[k]).map((k) => [k, qaN[k]]), (k) => HC.QA_COLOR[k], (k) => HC.QA_NAME[k])
        + `<p class="hc-def">막대 = 풀셋 문항의 과제 유형 · factual retention = 파일에 적힌 사실 찾기 · profiling = 여러 파일의 단서로 사용자 성향·일정 추론</p>` },
    { g: "g_hc_samples", id: "hcov_samples", t: "문항 샘플", d: "문항 하나를 골라 질문·정답·풀이 단계(rationale)와 근거 파일 원본(이미지·영상·오디오·PDF)·Gold 텍스트를 나란히 본다.",
      stats: [["문항", HC.nf(Q.rows.length)], ["프로필", "3"]], viz: "" },
    { g: "g_hc_browser", id: "hcov_browser", t: "파일 브라우저", d: "프로필 폴더 트리를 열어 파일 원본(이미지·영상·오디오·PDF)과 메타데이터(날짜·위치)·Gold 텍스트 앞부분을 본다.",
      stats: HC.PROFILES.map((p) => [p, HC.nf((full.find((s) => s.profile === p) || {}).n_files)]), viz: "" },
  ];
  el.innerHTML = `
    <div class="hc-kpis">
      ${kpi(HC.nf(sum(full, "n_files")), "풀셋 원본 파일")}
      ${kpi(`${HC.gib(sum(full, "bytes")).toFixed(1)} GiB`, "풀셋 원본 용량")}
      ${kpi(HC.nf(qf.length), "풀셋 문항")}
      ${kpi(HC.nf(qs.length), "서브셋 문항")}
    </div>
    <div class="grid-2">${cards.map((c) => `
      <div class="panel hc-card"><h3 id="${c.id}">${c.t}</h3>
        <p class="hc-d">${c.d}</p>
        <div class="hc-stats">${c.stats.map(([k, v]) => `<span>${k} <b>${v}</b></span>`).join("")}</div>
        ${c.viz}
        <button type="button" class="btn-ghost" data-goto="${c.g}">${c.t} 열기 →</button></div>`).join("")}
    </div>
    ${HC.prov(F, "data/exp05_files.json · exp05_questions.json", "_research/site/export_exp05_data.py")}`;
  el.querySelectorAll("[data-goto]").forEach((b) => b.addEventListener("click", () => gotoTab(b.dataset.goto)));
}

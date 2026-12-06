// OmniSVG-4B 파이프라인 탭 — 입력 그림이 어떤 단계를 거쳐 OmniSVG 토큰·SVG 경로가 되는지, 샘플 하나를 토큰·경로 단위로 따라간다 (데이터 data/omnisvg_pipe.json · 파일 bench/mmsvg/)
const OSV_TOK = [   // 토큰 종류 — 색·순서는 이 탭과 분석 탭에서 같게 쓴다
  { k: "cmd", t: "명령", c: PALETTE.acc, test: (ch) => "MLCAZ".includes(ch) },
  { k: "coord", t: "좌표", c: PALETTE.blue, test: (ch) => ch === "." },
  { k: "color", t: "색", c: PALETTE.good, test: (ch) => ch === "k" },
  { k: "arc", t: "호 매개변수", c: PALETTE.violet, test: (ch) => ch === "a" },
  { k: "other", t: "그 밖(BOS·텍스트)", c: PALETTE.faint, test: (ch) => ch === "o" },
];
const OSV_FIN = { stop: "끝까지 생성(EOS)", length: "2,048 토큰에서 잘림" };

async function render_omnisvg_pipe() {
  const el = document.getElementById("omnisvg_pipe");
  const d = await getJSON("data/omnisvg_pipe.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/omnisvg_pipe.json 없음 — _hub/envs/ir4rl/bin/python -I _research/site/export_exp09_omnisvg.py</div>`; return; }
  const S = d.stages, sp = S.sampling;
  const box = (n, t, body) => `<div style="flex:1 1 150px;min-width:150px;border:1px solid var(--line);border-radius:8px;padding:.55rem .65rem">
      <div style="font-size:.72rem;color:var(--muted);font-weight:700">${n}</div><div style="font-weight:700;margin:.15rem 0 .3rem">${t}</div>
      <div style="font-size:.78rem;line-height:1.5;color:var(--text)">${body}</div></div>`;
  const arrow = `<div aria-hidden="true" style="align-self:center;color:var(--muted)">→</div>`;
  const rawSizes = Object.entries(S.raw_sizes).map(([k, v]) => `${k} ${v}장`).join(" · ");
  const flow = [
    box("① 입력", "원본 그림", `MMSVGBench image2svg · ${rawSizes}`),
    box("② 전처리", "흰 배경 · 리사이즈", `알파는 흰 배경에 합성 · 테두리 배경색을 흰색으로 치환 · ${S.model_in}×${S.model_in} 로 줄임 (OmniSVG inference.py)`),
    box("③ 인코더", "Qwen2.5-VL 비전 인코더", `14px 패치 → 2×2 병합 → 이미지 토큰 ${S.image_tokens}개 · 시스템 프롬프트·지시문과 합쳐 프롬프트 ${S.prompt_tokens}토큰`),
    box("④ 생성", "OmniSVG 토큰 생성", `명령·좌표·색 토큰을 한 개씩 · T ${sp.temperature} · top-p ${sp.top_p} · top-k ${sp.top_k} · 반복 벌점 ${sp.repetition_penalty} · 최대 ${sp.max_tokens.toLocaleString()} · EOS 에서 멈춤`),
    box("⑤ 디코더", "토큰 → SVG 경로", `명령+좌표를 경로(path)로 묶고, 경로 뒤에 오는 색 토큰을 채움색으로 · viewBox 0 0 ${S.viewbox} ${S.viewbox}`),
    box("⑥ 렌더", "SVG → 그림", `이 화면은 브라우저가 SVG 를 그린다(지표 계산은 cairosvg)`),
  ].join(arrow);

  el.innerHTML = `
    <div class="panel"><h3>단계 흐름</h3>
      <p class="sub">입력 그림 한 장이 출력 SVG 가 되기까지. 숫자는 실제 프로세서·생성 설정에서 읽었다(${esc(d.src.script)}).</p>
      <div style="display:flex;flex-wrap:wrap;gap:.45rem;align-items:stretch">${flow}</div>
      <details style="margin-top:.6rem"><summary class="sub">모델에 들어가는 지시문</summary>
        <pre style="font-size:11px;white-space:pre-wrap;margin:.3rem 0">[system] ${esc(S.system_prompt)}\n[user] ${esc(S.user_text)} &lt;image&gt;</pre></details>
    </div>
    <div class="panel"><h3>OmniSVG 토큰 어휘</h3>
      <p class="sub">OmniSVG 는 SVG 를 XML 글자가 아니라 전용 토큰으로 낸다 — Qwen2.5 어휘 뒤에 붙인 구간. id 구간은 OmniSVG/config.yaml(4B) 상수에서 계산했다.</p>
      <div id="osp_vocab"></div></div>
    <div class="panel"><h3>샘플 하나 따라가기</h3>
      <p class="sub">고른 샘플의 ① 원본 · ② 모델 입력 · ④ 생성 토큰 · ⑥ 출력 렌더. 슬라이더로 앞에서부터 경로 k 개만 그리면, 그 경로를 만든 토큰 구간(밝은 칸)이 함께 표시된다. 시드 0 생성.</p>
      <div style="display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;margin-bottom:.5rem">
        <label class="sub">유형 <select id="osp_type"><option value="">전체</option><option value="icon">icon</option><option value="illustration">illustration</option></select></label>
        <label class="sub">생성 끝 <select id="osp_fin"><option value="">전체</option><option value="stop">${OSV_FIN.stop}</option><option value="length">${OSV_FIN.length}</option></select></label>
        <label class="sub">샘플 <select id="osp_id" style="max-width:21rem"></select></label>
        <button type="button" id="osp_prev">◀ 이전</button><button type="button" id="osp_next">다음 ▶</button>
        <span class="sub" id="osp_n"></span>
      </div>
      <div id="osp_body"></div></div>`;

  sortableTable("osp_vocab", [
    { k: "kind", t: "토큰 종류", cls: "" }, { k: "lo", t: "id 시작", fmt: (v) => v.toLocaleString() },
    { k: "hi", t: "id 끝", fmt: (v) => v.toLocaleString() }, { k: "n", t: "개수", fmt: (v) => v.toLocaleString() },
    { k: "note", t: "설명", cls: "" }], d.vocab.map((r) => ({ ...r })), "lo", true);

  const byId = Object.fromEntries(d.items.map((r) => [r.id, r]));
  const q = new URLSearchParams(location.search);
  let cur = byId[q.get("osv")] ? q.get("osv") : d.items[0].id;
  const $ = (id) => document.getElementById(id);
  const list = () => d.items.filter((r) => (!$("osp_type").value || r.type === $("osp_type").value) && (!$("osp_fin").value || r.finish === $("osp_fin").value));
  function fillSel() {
    const L = list();
    $("osp_n").textContent = `${L.length} / ${d.items.length}개`;
    $("osp_id").innerHTML = L.map((r) => `<option value="${r.id}">${r.type} · ${r.id.slice(0, 10)} · ${r.n_tok}토큰${r.finish === "length" ? " · 잘림" : ""}</option>`).join("");
    if (!L.find((r) => r.id === cur) && L.length) cur = L[0].id;
    $("osp_id").value = cur;
    show();
  }
  function show() {
    const r = byId[cur];
    if (!r) { $("osp_body").innerHTML = `<div class="loading">조건에 맞는 샘플이 없다 — 거르기를 바꾼다</div>`; return; }
    const u = new URL(location.href); u.searchParams.set("osv", cur); history.replaceState(null, "", u);
    const cnt = Object.fromEntries(OSV_TOK.map((t) => [t.k, 0]));
    for (const ch of r.letters) { const t = OSV_TOK.find((x) => x.test(ch)); if (t) cnt[t.k]++; }
    const legend = OSV_TOK.map((t) => `<span style="white-space:nowrap"><span style="display:inline-block;width:.8em;height:.8em;background:${t.c};border-radius:2px;vertical-align:-.1em"></span> ${t.t} ${cnt[t.k].toLocaleString()}</span>`).join(" · ");
    const img = "width:100%;background:#fff;border-radius:6px;display:block";
    $("osp_body").innerHTML = `
      <p class="sub">${r.type} · id ${r.id} · 생성 ${r.n_tok.toLocaleString()}토큰(${OSV_FIN[r.finish] || r.finish}) · 경로 ${r.n_paths}개 · XML 로 풀면 ${r.xml_tokens == null ? "—" : r.xml_tokens.toLocaleString()}토큰 · 명령 M ${r.cmd.M} · L ${r.cmd.L} · C ${r.cmd.C} · A ${r.cmd.A} · Z ${r.cmd.Z}</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;align-items:start">
        <div><p class="sub">① 원본(512 로 줄여 표시)</p><img src="bench/mmsvg/in/${r.id}.png" alt="원본" style="${img}"></div>
        <div><p class="sub">② 모델 입력(${S.model_in}×${S.model_in})</p><img src="bench/mmsvg/model_in/${r.id}.png" alt="모델 입력" style="${img}"></div>
        <div><p class="sub">⑥ 출력 — 경로 <b id="osp_k"></b></p><div id="osp_render" style="background:#fff;border-radius:6px;aspect-ratio:1"></div>
          <input type="range" id="osp_slider" min="0" style="width:100%" aria-label="그릴 경로 수"></div>
      </div>
      <p class="sub" style="margin-top:.6rem">④ 생성 토큰 ${r.letters.length.toLocaleString()}개(한 칸 = 토큰 하나 · 왼→오, 위→아래) — ${legend}</p>
      <canvas id="osp_strip" style="width:100%;display:block;border-radius:4px" aria-label="토큰 종류 띠"></canvas>
      <details style="margin-top:.5rem"><summary class="sub">⑤ 출력 SVG 코드</summary><pre id="osp_code" style="max-height:320px;overflow:auto;font-size:11px;white-space:pre-wrap;word-break:break-all;margin:.3rem 0">불러오는 중…</pre></details>`;
    // 경로 j 를 닫는 토큰 = j 번째 색 토큰(raster_svg) · 색이 없는 마지막 경로는 끝까지
    const ends = []; [...r.letters].forEach((ch, i) => { if (ch === "k") ends.push(i + 1); });
    fetch(`bench/mmsvg/svg_s0/${r.id}.svg`, { cache: "no-store" }).then((x) => x.ok ? x.text() : Promise.reject(x.status)).then((svg) => {
      $("osp_code").textContent = svg;
      const head = svg.slice(0, svg.indexOf("<path")), paths = svg.match(/<path[\s\S]*?<\/path>/g) || [];
      const sl = $("osp_slider"); sl.max = paths.length; sl.value = paths.length;
      const draw = () => {
        const k = +sl.value;
        $("osp_k").textContent = `${k} / ${paths.length}`;
        const s = head.replace(/height="200px" width="200px"/, 'width="100%" height="100%"') + paths.slice(0, k).join("") + "</svg>";
        $("osp_render").innerHTML = s;
        strip(r.letters, k >= paths.length ? r.letters.length : (k === 0 ? 0 : (ends[k - 1] || r.letters.length)));
      };
      sl.oninput = draw; draw();
    }).catch(() => { $("osp_render").innerHTML = `<div class="loading">SVG 없음(디코더가 경로를 못 만듦) 또는 불러오기 실패</div>`; $("osp_code").textContent = "—"; strip(r.letters, r.letters.length); });
  }
  function strip(letters, upto) {
    const cv = $("osp_strip"); if (!cv) return;
    const W = cv.clientWidth || 800, cell = 6, per = Math.max(1, Math.floor(W / cell)), rows = Math.ceil(letters.length / per);
    const dpr = window.devicePixelRatio || 1;
    cv.width = W * dpr; cv.height = rows * cell * dpr; cv.style.height = rows * cell + "px";
    const g = cv.getContext("2d"); g.scale(dpr, dpr);
    for (let i = 0; i < letters.length; i++) {
      const t = OSV_TOK.find((x) => x.test(letters[i])) || OSV_TOK[4];
      g.globalAlpha = i < upto ? 1 : 0.22;
      g.fillStyle = t.c; g.fillRect((i % per) * cell, Math.floor(i / per) * cell, cell - 1, cell - 1);
    }
  }
  $("osp_type").onchange = fillSel; $("osp_fin").onchange = fillSel;
  $("osp_id").onchange = () => { cur = $("osp_id").value; show(); };
  const step = (dx) => { const L = list(); const i = L.findIndex((r) => r.id === cur); if (L.length) { cur = L[(i + dx + L.length) % L.length].id; $("osp_id").value = cur; show(); } };
  $("osp_prev").onclick = () => step(-1); $("osp_next").onclick = () => step(1);
  fillSel();
}

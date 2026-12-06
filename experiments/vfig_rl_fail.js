// 기준선 RL 스텝 N 실패 유형 탭 — 실패 방식 · 잘림 루프 모양 · 그림 밀도 구간별 점수 · 저점수 심사 이유 · 실패 샘플 원본/렌더 (데이터 data/vfig_rl_fail.json · 그림 demo/vfig_rl_fail/)
async function render_vfig_rl_fail() {
  const el = document.getElementById("vfig_rl_fail");
  const d = await getJSON("data/vfig_rl_fail.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_rl_fail.json 없음 — _hub/envs/vfig-rl/bin/python -I _research/site/export_vfig_rl_ckpt.py</div>`; return; }
  const N = d.step, S = d.summary, K = `step${N}`;
  const SET = { bench: "VFIG-Bench 397", ood: "VFIG-Bench-OOD 198" };
  const p = (v) => fmt(v * 100, 1);
  el.innerHTML = `<div class="panel"><h3>스텝 ${N} 실패 방식</h3>
      <p class="sub">스텝 ${N} 출력(탐욕 · 최대 8,192 토큰)을 장마다 넷으로 나눈다 — 잘림 = 8,192 토큰에 걸려 렌더 안 됨 · 문법 = 안 잘렸는데 렌더 실패(XML 오류) · 저점수 = 렌더 성공 · 심사 종합 &lt; 0.6 · 정상 = 나머지.</p>
      <div id="vrf_mode"></div></div>
    <div class="panel"><h3>잘린 출력의 반복 모양</h3>
      <p class="sub">잘린 출력 끝 3,000자에서 고른 반복 모양(앞 조건부터 판정) — 한 줄 안 토큰 반복(<code>italic-italic-…</code> · <code>&amp;#8942;…</code>) · 경로를 점 하나씩 따라 그림(좌표 150개 이상) · 같은 줄 반복(같은 줄 5번 이상) · 같은 틀 요소를 좌표만 바꿔 반복(숫자를 지운 줄이 8번 이상) · 기타.</p>
      <div id="vrf_loop"></div></div>
    <div class="panel"><h3>그림 밀도 구간별 종합 점수</h3>
      <p class="sub">입력 그림에서 잰다(정답 SVG 가 없는 OOD 에도 쓰려고). 경계선 밀도 = 긴 변 512 로 줄인 회색조의 Canny 경계 픽셀 비율 · 색 수 = RGB 를 32단계로 양자화해 픽셀 0.1% 이상 차지하는 색의 수.
      구간 = 두 셋을 합친 3분위(하·중·상) · 값 = 그 구간 그림들의 종합 점수 평균(×100 · 렌더 실패 = 0) · 잘림 = 그 구간에서 스텝 ${N} 이 잘린 장 수.</p>
      <div class="seg" id="vrf_axis"><button class="chip on" data-ax="edge">경계선 밀도</button><button class="chip" data-ax="color">색 수</button></div>
      <div id="vrf_dens"></div>
      <p class="sub">VFIG-Bench 만 — 정답 SVG 요소 수(SC) 구간</p><div id="vrf_sc"></div></div>
    <div class="panel"><h3>저점수 그림의 심사 이유에 나온 말</h3>
      <p class="sub">저점수(렌더 성공 · 종합 &lt; 0.6) 그림의 심사 이유 글에 그 말(영어 정규식)이 한 번이라도 나온 장 수. 한 장이 여러 칸에 셀 수 있다.</p>
      <div id="vrf_why"></div></div>
    <div class="panel"><h3>실패 샘플 — 원본 · 스텝 ${N} 렌더</h3>
      <p class="sub">셋마다 잘림·문법 전부 + 저점수 중 점수 낮은 8장. 왼쪽 = 입력 그림 · 오른쪽 = 스텝 ${N} 출력 렌더(흰 배경 합성). 점수 = 심사 종합(렌더 실패 = 0) · 스텝 0 = VFIG-4B-SFT · 공개 = 공개 VFIG-4B.</p>
      <div class="seg" id="vrf_gset"><button class="chip on" data-s="ood">VFIG-Bench-OOD</button><button class="chip" data-s="bench">VFIG-Bench</button></div>
      <div class="seg" id="vrf_gmode"><button class="chip on" data-m="all">전부</button><button class="chip" data-m="잘림">잘림</button><button class="chip" data-m="문법">문법</button><button class="chip" data-m="저점수">저점수</button></div>
      <div id="vrf_gal"></div></div>`;

  const MODES = ["정상", "저점수", "문법", "잘림"];
  sortableTable("vrf_mode", [{ k: "s", t: "셋" }, ...MODES.map((m) => ({ k: m, t: m }))],
    ["bench", "ood"].map((s, i) => ({ s: SET[s], _i: i, ...S[s]["실패 방식"] })), "_i", true);

  const LK = ["같은 틀 요소를 좌표만 바꿔 반복", "같은 줄 반복", "경로를 점 하나씩 따라 그림", "한 줄 안 토큰 반복", "기타"];
  sortableTable("vrf_loop", [{ k: "s", t: "셋" }, ...LK.map((m) => ({ k: m, t: m })), { k: "n", t: "잘림 합" }],
    ["bench", "ood"].map((s, i) => ({ s: SET[s], _i: i, ...Object.fromEntries(LK.map((m) => [m, d.loops[s][m] || 0])), n: LK.reduce((a, m) => a + (d.loops[s][m] || 0), 0) })), "_i", true);

  const dens = (ax) => {
    const rows = [];
    for (const s of ["bench", "ood"]) {
      const T = S[s][`${ax} 3분위`];
      ["하", "중", "상"].forEach((b, j) => { if (T[b]) rows.push({ _i: rows.length, s: SET[s], b: `${b} (${b === "하" ? "< " + fmt(T["경계"][0], ax === "edge" ? 3 : 0) : b === "상" ? "≥ " + fmt(T["경계"][1], ax === "edge" ? 3 : 0) : fmt(T["경계"][0], ax === "edge" ? 3 : 0) + "~" + fmt(T["경계"][1], ax === "edge" ? 3 : 0)})`,
        n: T[b].n, a: p(T[b].step0), c: p(T[b][K]), e: p(T[b].public), t: T[b]["실패"]["잘림"] }); });
    }
    sortableTable("vrf_dens", [{ k: "s", t: "셋" }, { k: "b", t: "구간" }, { k: "n", t: "장수" }, { k: "a", t: "스텝 0" }, { k: "c", t: `스텝 ${N}` }, { k: "e", t: "공개 VFIG-4B" }, { k: "t", t: `잘림(스텝 ${N})` }], rows, "_i", true);
  };
  dens("edge");
  document.querySelectorAll("#vrf_axis .chip").forEach((c) => c.onclick = () => {
    document.querySelectorAll("#vrf_axis .chip").forEach((x) => x.classList.toggle("on", x === c)); dens(c.dataset.ax);
  });
  const SC = S.bench["SC 구간"];
  sortableTable("vrf_sc", [{ k: "b", t: "SC 구간" }, { k: "n", t: "장수" }, { k: "a", t: "스텝 0" }, { k: "c", t: `스텝 ${N}` }, { k: "e", t: "공개 VFIG-4B" }],
    Object.entries(SC).map(([b, v], i) => ({ _i: i, b, n: v.n, a: p(v.step0), c: p(v[K]), e: p(v.public) })), "_i", true);

  const WK = Object.keys(S.ood["저점수 이유"]).filter((k) => k !== "n");
  sortableTable("vrf_why", [{ k: "s", t: "셋" }, { k: "n", t: "저점수 장수" }, ...WK.map((k) => ({ k, t: k }))],
    ["bench", "ood"].map((s, i) => ({ s: SET[s], _i: i, ...S[s]["저점수 이유"] })), "_i", true);

  const box = "width:100%;background:#fff;border-radius:6px";
  const gal = () => {
    const s = document.querySelector("#vrf_gset .chip.on").dataset.s, m = document.querySelector("#vrf_gmode .chip.on").dataset.m;
    const G = d.gallery.filter((g) => g.set === s && (m === "all" || g.mode === m));
    document.getElementById("vrf_gal").innerHTML = G.length ? G.map((g) => `<div style="border-top:1px solid ${PALETTE.line};padding:10px 0">
        <p class="sub" style="margin:0 0 6px"><b>${esc(g.id)}</b> · ${g.mode}${g.loop ? ` (${g.loop})` : ""} · 스텝 ${N} ${p(g.sN)} · 스텝 0 ${p(g.s0)} · 공개 ${p(g.pub)} · 생성 ${g.tok.toLocaleString()} 토큰 · 경계선 ${fmt(g.edge, 3)} · 색 ${g.color}${g.sc ? ` · SC ${g.sc}` : ""}</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start">
          <img src="${g.ref}" alt="입력" style="${box}">
          ${g.gen ? `<img src="${g.gen}" alt="스텝 ${N} 렌더" style="${box}">` : `<div class="loading" style="min-height:120px">렌더 없음 — ${g.mode}</div>`}
        </div></div>`).join("") : `<div class="loading">해당 샘플 없음</div>`;
  };
  for (const id of ["vrf_gset", "vrf_gmode"]) document.querySelectorAll(`#${id} .chip`).forEach((c) => c.onclick = () => {
    document.querySelectorAll(`#${id} .chip`).forEach((x) => x.classList.toggle("on", x === c)); gal();
  });
  gal();
}

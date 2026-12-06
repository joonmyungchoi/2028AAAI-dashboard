// VFIG RL(GRPO) 한 스텝 다이어그램 — 노드마다 쓰는 모델 · 입력 · 출력 · 텐서 shape 를 그린다 (데이터 data/vfig_rl_step.json · export_vfig_rl_step.py)
async function render_vfig_rl_step() {
  const el = document.getElementById("vfig_rl_step");
  const d = await getJSON("data/vfig_rl_step.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_rl_step.json 없음 — python3 -I _research/site/export_vfig_rl_step.py</div>`; return; }
  const c = d.cfg, m = d.measured, md = d.model, k = (v) => Math.round(v).toLocaleString();
  const pd = md.in_ch * md.tpatch * md.patch * md.patch;
  const sec = (t) => (t == null ? "" : `실측 ${k(t)}초`);

  // 노드 — col·row 는 격자 자리, lines 는 [종류, 글] (in 입력 · out 출력 · op 연산 · mdl 모델)
  const N = [
    { id: "in", col: 0, row: 1, t: "0 · 입력 배치", mdl: "모델 없음 · 학습 풀에서 섞어 꺼냄", lines: [
      ["out", `input_ids [B=${c.B}, Tp]`], ["out", `pixel_values [Σ패치, ${pd}]`], ["out", `image_grid_thw [${c.B}, 3]`], ["out", `정답 PNG ${c.B}장 · 정답 SVG ${c.B}개`]] },
    { id: "gen", col: 1, row: 1, t: "1 · 생성 (rollout)", mdl: `정책 πθ · vLLM (TP ${c.tp}) · 온도 ${c.temp} · 그림당 n=${c.n}`, time: m["timing_s/gen"], lines: [
      ["in", `input_ids [${c.B}, Tp] + 이미지`], ["op", `그림마다 ${c.n}번 샘플링`], ["out", `responses [N=${c.N}, Tr]`], ["out", `response_mask [${c.N}, Tr]`]] },
    { id: "rew", col: 2, row: 0, t: "2 · 보상 (reward)", mdl: "CairoSVG → 심사 Qwen3.5-35B (논문 Gemini-3-Flash)", time: null, lines: [
      ["in", `응답 글 ${c.N}개 + 정답 PNG`], ["op", "SVG 추출 → PNG 512×512 (실패 = 0점)"], ["out", `score [${c.N}] ∈ [0, 1]`], ["out", `token_level_scores [${c.N}, Tr]`]] },
    { id: "old", col: 2, row: 1, t: "3 · 기존 확률 (old_log_prob)", mdl: "정책 πθ_old · 학습 엔진 FSDP (갱신 전)", time: m["timing_s/old_log_prob"], lines: [
      ["in", `토큰 [${c.N}, Tp+Tr] + 이미지`], ["op", `logits [${c.N}, Tp+Tr, V=${md.vocab.toLocaleString()}]`], ["op", "응답 위치의 실제 토큰만 골라 log"], ["out", `old_log_prob [${c.N}, Tr]`]] },
    { id: "ref", col: 2, row: 2, t: "4 · 참조 확률 (ref)", mdl: "참조 πref = SFT 모델 · 같은 엔진, LoRA 끔 · 고정", time: m["timing_s/ref"], lines: [
      ["in", `토큰 [${c.N}, Tp+Tr] + 이미지`], ["op", `logits [${c.N}, Tp+Tr, V]`], ["op", "응답 위치의 실제 토큰만 골라 log"], ["out", `ref_log_prob [${c.N}, Tr]`]] },
    { id: "adv", col: 3, row: 0, t: "5 · 이점 (advantage · GRPO)", mdl: "모델 없음 · 계산만", time: m["timing_s/adv"], lines: [
      ["in", `score [${c.N}] → [${c.B}, ${c.n}]`], ["op", `묶음별 평균 μ [${c.B}] · 표준편차 σ [${c.B}]`], ["op", "A = (score − μ) / (σ + 1e-6)"], ["op", "응답 하나의 토큰 전부에 같은 A"], ["out", `advantages [${c.N}, Tr]`]] },
    { id: "upd", col: 3, row: 1.5, t: "6 · 갱신 (update_actor)", mdl: `정책 πθ · LoRA r${c.lora_r} 만 학습 · 시각 인코더 고정`, time: m["timing_s/update_actor"], lines: [
      ["in", `미니배치 ${c.mini_resp}응답 × ${c.n_updates}회`], ["in", "토큰 · old · ref · A  각 [" + c.mini_resp + ", Tr]"], ["op", `new_log_prob [${c.mini_resp}, Tr] (새로 계산)`], ["op", `ratio r = exp(new − old) [${c.mini_resp}, Tr]`],
      ["op", `L = −min(r·A, clip(r, ${1 - c.clip}, ${1 + +c.clip})·A)`], ["op", `   + ${c.kl}·KL(new‖ref) − ${c.ent}·엔트로피`], ["out", `LoRA 가중치 갱신 (AdamW · lr ${c.lr})`]] },
  ];
  const E = [["in", "gen"], ["gen", "rew"], ["gen", "old"], ["gen", "ref"], ["rew", "adv"], ["adv", "upd"], ["old", "upd"], ["ref", "upd"]];

  // 배치 — 열 폭·행 높이 고정, 노드 높이는 줄 수로
  const CW = 292, GX = 46, LH = 15, PADT = 44, RH = 196, X0 = 8, Y0 = 8;
  const H = (n) => PADT + n.lines.length * LH + 16;
  N.forEach((n) => { n.x = X0 + n.col * (CW + GX); n.y = Y0 + n.row * RH; n.h = H(n); });
  const by = Object.fromEntries(N.map((n) => [n.id, n]));
  const W = X0 + 4 * CW + 3 * GX + 8, HT = Math.max(...N.map((n) => n.y + n.h)) + 54;
  const col = { in: "var(--blue,#6aa0ff)", out: "var(--good,#5fc08a)", op: "var(--muted,#9aa)" };
  const tag = { in: "입력", out: "출력", op: "연산" };
  const node = (n) => `
    <g><rect x="${n.x}" y="${n.y}" width="${CW}" height="${n.h}" rx="8" fill="var(--surface,#161a22)" stroke="var(--line,#2a3140)"/>
      <text x="${n.x + 10}" y="${n.y + 18}" font-weight="700" font-size="13" fill="var(--text,#e6e6e6)">${esc(n.t)}</text>
      ${n.time != null ? `<text x="${n.x + CW - 10}" y="${n.y + 18}" text-anchor="end" font-size="11" fill="var(--acc,#f0b44c)">${sec(n.time)}</text>` : ""}
      <text x="${n.x + 10}" y="${n.y + 34}" font-size="10.5" fill="var(--violet,#c9a0ff)">${esc(n.mdl)}</text>
      ${n.lines.map(([kd, s], i) => `<text x="${n.x + 10}" y="${n.y + PADT + 8 + i * LH}" font-size="11" font-family="var(--mono,ui-monospace,monospace)">
        <tspan fill="${col[kd]}">${tag[kd]}</tspan><tspan fill="var(--text,#e6e6e6)" dx="6">${esc(s)}</tspan></text>`).join("")}</g>`;
  const edge = ([a, b]) => {
    const A = by[a], B = by[b];
    if (A.col === B.col) return `<path d="M${A.x + CW / 2},${A.y + A.h} L${B.x + CW / 2},${B.y - 4}" fill="none" stroke="var(--muted,#8a93a3)" stroke-width="1.4" marker-end="url(#rlarr)"/>`;
    const x1 = A.x + CW, y1 = A.y + A.h / 2, x2 = B.x, y2 = B.y + B.h / 2, mx = (x1 + x2) / 2;
    return `<path d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 4},${y2}" fill="none" stroke="var(--muted,#8a93a3)" stroke-width="1.4" marker-end="url(#rlarr)"/>`;
  };
  // 갱신 → 생성 되먹임(가중치 동기화)
  const U = by.upd, G = by.gen, fy = HT - 22;
  const back = `<path d="M${U.x + CW / 2},${U.y + U.h} L${U.x + CW / 2},${fy} L${G.x + CW / 2},${fy} L${G.x + CW / 2},${G.y + G.h + 4}" fill="none"
      stroke="var(--acc,#f0b44c)" stroke-width="1.4" stroke-dasharray="5 4" marker-end="url(#rlarr2)"/>
    <text x="${(U.x + G.x + CW) / 2}" y="${fy - 6}" text-anchor="middle" font-size="11" fill="var(--acc,#f0b44c)">LoRA 가중치를 vLLM 에 동기화 → 다음 스텝 생성은 새 정책으로</text>`;
  const svg = `<svg viewBox="0 0 ${W} ${HT}" width="100%" style="max-width:${W}px;display:block" role="img" aria-label="VFIG RL 한 스텝 데이터 흐름">
    <defs><marker id="rlarr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted,#8a93a3)"/></marker>
      <marker id="rlarr2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="var(--acc,#f0b44c)"/></marker></defs>
    ${E.map(edge).join("")}${back}${N.map(node).join("")}</svg>`;

  const leg = [
    ["B", `한 스텝의 그림 수 = ${c.B}`], ["n", `그림당 생성 수 = ${c.n}`], ["N", `응답 수 = B×n = ${c.N}`],
    ["Tp", `프롬프트 토큰 수(이미지 토큰 포함) — 실측 평균 ${k(m["prompt_length/mean"])} · 최대 ${k(m["prompt_length/max"])} · 상한 ${c.max_prompt.toLocaleString()}`],
    ["Tr", `응답 토큰 수 — 실측 평균 ${k(m["response_length/mean"])} · 최대 ${k(m["response_length/max"])} (= 상한 ${c.max_resp.toLocaleString()} · 잘린 비율 ${(m["response_length/clip_ratio"] * 100).toFixed(1)}%)`],
    ["V", `어휘 크기 = ${md.vocab.toLocaleString()}`], ["Σ패치", `한 그림의 16×16 패치 수의 합 · 패치 벡터 ${pd} = ${md.in_ch}채널 × ${md.tpatch}프레임 × ${md.patch} × ${md.patch} · 2×2 병합 뒤 이미지 토큰 = 패치/4`],
  ];
  el.innerHTML = `
    <div class="panel"><h3>한 스텝의 데이터 흐름</h3>
      <p class="sub">노드마다 쓰는 모델(보라) · 입력 · 연산 · 출력과 텐서 shape. 실측 시간은 ${esc(d.src.log)}. 보상은 생성과 겹쳐 돌아 따로 재지 않는다.</p>
      <div style="overflow-x:auto">${svg}</div>
      <div class="tbl-wrap" style="margin-top:.6rem"><table style="font-size:.82rem"><tbody>${leg.map(([a, b]) => `<tr><td style="font-family:var(--mono)">${esc(a)}</td><td style="text-align:left;white-space:normal">${esc(b)}</td></tr>`).join("")}</tbody></table></div>
      <p class="sub" style="margin-top:.4rem">shape 는 논리 모양이다 — 학습 엔진은 패딩을 빼고(use_remove_padding) 배치를 한 줄 [1, Σ(Tp+Tr)] 로 이어 붙여 계산한다. 손실 평균 방식 = ${esc(c.agg)} · KL 종류 = ${esc(c.kl_type)} · 설정 ${esc(d.src.cfg)}</p></div>`;
}

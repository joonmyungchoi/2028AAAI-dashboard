// VFIG-4B 모델 분석 탭 — 데모 8장에서 그림마다 얼마나 비슷하게 그렸는지와 출력 구성을 나란히 보고, 397장 분석에 무엇이 남았는지 적는다 (데이터 data/vfig_model.json)
const VFA_M = [{ k: "DINO", t: "DINO ↑" }, { k: "LPIPS", t: "LPIPS ↓" }, { k: "MSE", t: "MSE ↓" }, { k: "SSIM", t: "SSIM ↑" }, { k: "CLIP", t: "CLIP ↑" }];

async function render_vfig_ana() {
  const el = document.getElementById("vfig_ana");
  const d = await getJSON("data/vfig_model.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_model.json 없음 — _hub/envs/ir4rl/bin/python -I _research/site/export_vfig_model.py</div>`; return; }
  const R = d.rows.map((r) => ({ ...r, nel: Object.values(r.elements || {}).reduce((a, b) => a + b, 0), ntext: (r.elements || {}).text || 0 }));
  const rp = d.repro;
  el.innerHTML = `
    <div class="panel"><h3>표본 — 데모 8장</h3>
      <p class="sub">이 서버에 있는 VFIG-4B 출력은 데모 8장뿐이다(VFIG-Bench ${d.pool}장에서 random.Random(${d.seed}) 로 고름). 397장 추론은 로그인 노드에서 진행 중이다 — 지금 ${rp.infer_done ?? "—"} / ${rp.n_ref}장(SVG ${rp.infer_svg ?? "—"} · 8,192 도달 ${rp.infer_hit_max ?? "—"}). 397장 전체의 강점·약점은 그 추론과 평가가 끝나야 이 탭에 들어온다. VFIG 논문 지표(ViSim·Clean·Render) 재현은 «구현 검증 > VFIG 재현» 탭.</p></div>
    <div class="panel"><h3>그림별 유사도와 출력 구성</h3>
      <p class="sub">정답 그림과 출력 렌더를 같은 크기·흰 배경에서 비교했다(OmniSVG 탭과 같은 정의 · ×100). 그림 번호를 누르면 아래 나란히 보기로 간다.</p>
      <div id="vfa_tbl"></div>
      <p class="note">DINO: dinov2-base 특징 코사인 · CLIP: ViT-B/32 이미지 대 이미지 코사인 · LPIPS: AlexNet 지각 거리 · MSE: 픽셀 평균제곱오차 · SSIM: 구조 유사도. 요소 수 = 출력 SVG 의 그리는 요소(rect·text·line·path·polygon·circle 등) 개수.</p></div>
    <div class="panel"><h3>출력 길이와 유사도</h3>
      <p class="sub">x = 생성 토큰 수, y = 고른 지표. n = 8 이라 경향을 단정할 표본은 아니다.</p>
      <label class="sub">지표 <select id="vfa_m">${VFA_M.map((m) => `<option value="${m.k}">${m.t}</option>`).join("")}</select></label>
      <div id="vfa_sc" class="chart chart-md"></div></div>
    <div class="panel"><h3>나란히 보기 — 고른 지표가 낮은 순</h3>
      <p class="sub">왼쪽 정답 · 오른쪽 출력 렌더. 위의 지표 선택을 따라 정렬된다(↑ 지표는 낮은 것부터, ↓ 지표는 높은 것부터 = 덜 비슷한 것부터).</p>
      <div id="vfa_gal"></div>
      <p class="note">원천 — ${esc(d.src.demo)} · ${esc(d.src.processor)} · 데이터 ${esc(d.src.data)} · 생성 ${esc(d.src.generated)} · ${esc(d.src.script)}</p></div>`;
  const $ = (id) => document.getElementById(id);
  sortableTable("vfa_tbl", [
    { k: "i", t: "그림", cls: "", fmt: (v) => `<a href="#vfa_c${v}">${v + 1}</a>` }, { k: "image_tokens", t: "이미지 토큰" },
    { k: "new_tokens", t: "생성 토큰", fmt: (v) => (v == null ? "—" : v.toLocaleString()) }, { k: "nel", t: "요소 수" }, { k: "ntext", t: "text 수" },
    ...VFA_M.map((m) => ({ k: m.k, t: m.t, fmt: (v) => fmt(v, 2) }))], R, "i", true);
  const img = "width:100%;background:#fff;border-radius:6px;display:block";
  function draw() {
    const mk = $("vfa_m").value, up = VFA_M.find((m) => m.k === mk).t.includes("↑");
    plot("vfa_sc", [{ type: "scatter", mode: "markers+text", x: R.map((r) => r.new_tokens), y: R.map((r) => r[mk]), text: R.map((r) => `그림 ${r.i + 1}`),
      textposition: "top center", marker: { size: 9, color: PALETTE.acc }, hovertemplate: `생성 %{x} · ${mk} %{y:.2f}<extra>%{text}</extra>` }],
      { xaxis: { title: "생성 토큰 수" }, yaxis: { title: `${mk} (×100)` }, showlegend: false });
    const S = [...R].sort((a, b) => (up ? a[mk] - b[mk] : b[mk] - a[mk]));
    $("vfa_gal").innerHTML = S.map((r) => `<div class="panel" id="vfa_c${r.i}"><h3>그림 ${r.i + 1} · ${mk} ${fmt(r[mk], 2)}</h3>
      <p class="sub">${r.w}×${r.h} · 이미지 토큰 ${r.image_tokens} · 생성 ${r.new_tokens?.toLocaleString() ?? "—"}토큰 · 요소 ${r.nel}(text ${r.ntext}) · ${VFA_M.map((m) => `${m.k} ${fmt(r[m.k], 2)}`).join(" · ")} · <a href="?vfp=${r.i}#g_pipe_vfig">파이프라인 탭에서 요소 순서 보기 →</a></p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><img src="${r.orig}" alt="정답" style="${img}">${r.svg ? `<img src="${r.svg}" alt="출력" style="${img}">` : `<div class="loading">SVG 없음</div>`}</div></div>`).join("");
  }
  $("vfa_m").onchange = draw; draw();
}

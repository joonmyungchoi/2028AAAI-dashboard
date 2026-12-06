// VFIG 재현 결과 탭 — 공개 VFIG-4B 를 VFIG-Bench 397장에 돌려 낸 로컬 지표를 논문 표 2 VFIG-4B(SFT+RL) 값과 나란히 보인다 (데이터 data/vfig_repro.json)
async function render_vfig_repro() {
  const el = document.getElementById("vfig_repro");
  const d = await getJSON("data/vfig_repro.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_repro.json 없음 — python3 -I _research/site/export_vfig_repro.py</div>`; return; }
  const o = d.ours || {};
  const has = o.n_eval > 0;
  el.innerHTML = `<div class="panel"><h3>VFIG-Bench — 논문 표 2 와 재현</h3>
      <p class="sub">공개 체크포인트 XunmeiLiu/VFIG-4B(SFT+RL) · 업스트림 프롬프트·탐욕 디코딩(최대 8,192 토큰) · A100 · 평가 = 업스트림 eval_metrics_gemini_gpt_white.py · code_cleanliness.py 를 경로만 바꿔 실행(_research/02_vfig_reproduce/scripts/eval_local.py).
      추론 ${d.infer_done} / ${d.n_ref}장 끝남(SVG 나옴 ${d.infer_svg} · 최대 길이 도달 ${d.infer_hit_max})${has ? ` · 평가 ${o.n_eval}장 · 렌더 성공 ${o.n_render}장` : " · 평가 전"}.</p>
      <div id="vfr_tbl"></div>
      <p class="sub">SSIM(구조 유사도)·ViSim(DINO·CLIP·SigLIP 임베딩 코사인 평균)·Clean(도형 중 사각형·원·선 비율)·Render(SVG 가 그림으로 렌더된 비율)는 높을수록, LPIPS(지각 거리)는 낮을수록 좋다. 앞의 셋은 렌더된 그림만의 평균. 값 ×100. Gemini·GPT = VLM 판정 점수 — API 라 재현에서 재지 않음.</p></div>`;
  const M = [["ssim", "SSIM ↑"], ["lpips", "LPIPS ↓"], ["visim", "ViSim ↑"], ["gemini", "Gemini ↑"], ["gpt", "GPT ↑"], ["clean", "Clean ↑"], ["render", "Render ↑"]];
  const ours = (k) => (k === "gemini" || k === "gpt") ? "안 잼(API)" : (o[k] == null ? (has ? "—" : "평가 전") : fmt(o[k], 1));
  sortableTable("vfr_tbl", [{ k: "m", t: "지표", cls: "" }, { k: "p", t: "논문 표 2 · VFIG-4B(SFT+RL)", cls: "" }, { k: "o", t: "재현(이 서버)", cls: "" }],
    M.map(([k, t], i) => ({ m: t, p: fmt(d.paper[k], 1), o: ours(k), _i: i })), "_i", true);
}

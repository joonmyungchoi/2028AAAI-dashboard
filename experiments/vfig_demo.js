// VFIG 데모 탭 — 고정 시드로 고른 VFIG-Bench 입력 그림 · 공개 VFIG-4B 가 낸 SVG 코드 · 그 SVG 를 렌더한 그림을 나란히 보인다 (데이터 data/vfig_demo.json · 파일 demo/vfig/)
async function render_vfig_demo() {
  const el = document.getElementById("vfig_demo");
  const d = await getJSON("data/vfig_demo.json?t=" + Date.now());
  if (!d) { el.innerHTML = `<div class="loading">data/vfig_demo.json 없음 — _hub/envs/vfig-sft/bin/python -I _research/site/export_vfig_demo.py _hub/runs/02_vfig_reproduce/vfig4b</div>`; return; }
  const box = "width:100%;background:#fff;border-radius:6px";
  const cell = (r) => {
    const meta = r.done ? `생성 ${r.new_tokens.toLocaleString()} 토큰 · ${fmt(r.sec, 0)}초${r.hit_max ? " · 최대 길이(8,192) 도달" : ""}${r.svg_bytes ? ` · SVG ${(r.svg_bytes / 1024).toFixed(1)} KB` : ""}` : "추론 전";
    const none = `<div class="loading" style="min-height:120px">${r.done ? "SVG 없음(<svg> 를 못 냄)" : "추론 전"}</div>`;
    return `<div class="panel"><h3>그림 ${r.i + 1}</h3><p class="sub">입력 ${r.w}×${r.h}px · ${meta}</p>
      <div style="display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:10px;align-items:start">
        <div><p class="sub">① 입력 그림</p><img src="${r.orig}" alt="입력" style="${box}"></div>
        <div><p class="sub">② VFIG-4B 출력 SVG 코드</p>${r.svg ? `<pre id="vfd_code${r.i}" style="max-height:460px;overflow:auto;font-size:11px;white-space:pre-wrap;word-break:break-all;margin:0">불러오는 중…</pre>` : none}</div>
        <div><p class="sub">③ ② 를 렌더한 그림(브라우저)</p>${r.svg ? `<img src="${r.svg}" alt="VFIG-4B SVG" style="${box}">` : none}</div>
      </div></div>`;
  };
  el.innerHTML = `<div class="panel"><h3>VFIG-4B 데모 — 입력 그림 → SVG 코드 → 렌더</h3>
      <p class="sub">VFIG-Bench ${d.n_pool}장에서 random.Random(${d.seed}).sample 로 고른 ${d.rows.length}장(실패도 그대로). 공개 체크포인트 XunmeiLiu/VFIG-4B(SFT+RL) · 프롬프트 «Convert this figure into valid SVG code.» · 탐욕 디코딩 · 최대 8,192 토큰 · A100 1장(HF transformers). 데이터 VFIG-Bench(QijiaHe/VFIG-Data · ODC-BY 1.0).</p></div>
    ${d.rows.map(cell).join("")}`;
  await Promise.all(d.rows.filter((r) => r.svg).map(async (r) => {
    const pre = document.getElementById("vfd_code" + r.i);
    try { const t = await (await fetch(r.svg, { cache: "no-store" })).text(); pre.textContent = t; } catch (e) { pre.textContent = "코드를 불러오지 못함"; }
  }));
}

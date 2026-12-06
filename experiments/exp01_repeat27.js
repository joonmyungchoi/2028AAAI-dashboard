// Exp 01 반복 재현 탭의 Qwen3.8-27B 4비트판 쪽 — 그리는 코드는 exp01_repeat.js 의 renderRepeat 를 그대로 쓴다 (데이터 data/exp01_repeat27.json · 실행이 아직 없으면 «아직 없다» 카드)
async function render_exp01_repeat27() {
  return renderRepeat("exp01_repeat27", "data/exp01_repeat27.json", "e1q_", {
    why: "R1(시드 1)이 채점까지 끝나면 python3 -I _research/site/export_exp01.py 가 이 자리의 데이터를 만든다.",
    need: ["R1 100문항 완주와 채점", "문항별 표 qwen38_27b_int4/rerun_per_query.jsonl (scripts/rerun_summary.py)"],
  });
}

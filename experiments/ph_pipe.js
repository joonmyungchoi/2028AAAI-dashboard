// 자리표시자 — 파이프라인 섹션. 에이전트 실행 흐름(도구 호출·컨텍스트 관리)을 그리면 이 파일을 교체한다.
function render_ph_pipe() {
  emptyTab("ph_pipe", {
    why: "에이전트 한 질의가 어떤 도구 호출을 거쳐 답에 이르는지 — 실행 흐름이 확정되면 채운다.",
    need: ["재현 환경(DCI-Agent-Lite) 배선 확인", "궤적 로그 → data/ export"],
  });
}

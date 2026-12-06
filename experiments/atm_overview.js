// ATM-Bench 개요 탭 · ATM-Bench 다섯 탭의 설정(window.ATM_CFG) — 그리기는 공용 렌더러 experiments/bench_view.js(BV)가 한다
(() => {
  const NEV = [["0", 0, 0], ["1", 1, 1], ["2", 2, 2], ["3", 3, 3], ["4", 4, 4], ["5", 5, 5], ["6–10", 6, 10], ["11–20", 11, 20], ["21+", 21, 1e9]];
  const SPAN = [["같은 날", 0, 0], ["1–7일", 1, 7], ["8–30일", 8, 30], ["31–180일", 31, 180], ["181–365일", 181, 365], ["1년 넘음", 366, 1e9]];
  const bin = (B, n) => (B.find((b) => n >= b[1] && n <= b[2]) || [""])[0];
  const modName = { email: "이메일", image: "사진", video: "영상" };
  const typeName = { open_end: "서술형", number: "수치", list_recall: "목록" };
  window.ATM_CFG = {
    key: "atm", script: "_research/site/export_bench_atm.py", exportCmd: "python3 -I _research/site/export_bench_atm.py",
    gateWhy: "한 사람의 4년치 사진·영상·이메일(CC BY-NC 4.0)이라 공개 주소에 그냥 두지 않는다",
    itemNoun: "기억", tabName: { comp: "기억 구성", browser: "기억 브라우저" },
    cardText: {
      comp: "기억이 언제·어디서·어떤 종류로 쌓였나 — 모달리티·월·도시.",
      qstats: "문항이 무엇을 묻고, 근거가 몇 개·몇 종류·얼마나 긴 기간에 걸치나.",
      samples: "문항 하나를 골라 질문·정답과 근거 기억(사진·영상 원본, 이메일 본문)을 나란히 본다.",
      browser: "기억을 하나씩 열어 원본과 메타데이터(시각·위치·태그·OCR)·근거로 둔 문항을 본다.",
    },
    modOrder: ["email", "image", "video"], modName,
    modColor: { email: HC.MOD_COLOR.document, image: HC.MOD_COLOR.image, video: HC.MOD_COLOR.video },
    modDef: "기억 = 이메일 한 통 · 사진 한 장 · 영상 한 개. 색은 HippoCamp 화면과 같은 범주 색이다(이메일 = 문서 파랑).",
    noFileNote: "이메일 — 원문 파일 없이 본문만 있다",
    timeDef: "저자 전처리 결과의 시각(timestamp)으로 센다 — 영상은 UTC 표기, 사진(EXIF)·이메일은 시간대 표기 없이 적힌 그대로다.",
    splitLabel: "판", splitOrder: ["main", "hard"], splitName: { main: "본판", hard: "Hard" },
    typeOrder: ["open_end", "number", "list_recall"], typeName,
    qDef: "판 = 본판 1,013문항 · Hard 31문항(본판과 겹치지 않는다) · 답 유형 = 저자 qtype(수치 = 날짜·시각·금액 등 · 목록 = 여러 항목 나열 · 서술형 = 자유 서술, 답할 수 없는 문항 포함)",
    evDef: "근거 = 문항의 evidence_ids 가 가리키는 기억. 사진·영상은 원본을 띄우고, 설명은 저자가 모델로 만든 캡션이다(«설명 모델» 줄).",
    textName: { email: "이메일 본문", image: "모델 설명(캡션)", video: "모델 설명(캡션)" },
    findHint: "id·시각·장소·본문·캡션의 낱말", listDef: "시각 순이다.", infoDef: "원본(사진·영상) · 저자 전처리 메타데이터(시각·위치·태그·OCR) · 설명.",
    infoNote: "«등장 대상»은 저자 필드가 깨져 있어(개체 16.9만 개 중 14.7만 개) 따옴표 안 이름만 복원했다.",
    qShort: (r) => (r ? r.sid : "?"),
    itemDims: [
      { k: "month", name: "월", val: (it) => it.month, time: true },
      { k: "city", name: "도시", val: (it) => (it.city ? it.city : []), chart: true, top: 20, desc: "사진·영상의 도시(저자 역지오코딩) 위 20곳. 이메일은 도시가 없어 빠진다." },
      { k: "cited", name: "근거 사용", val: (it) => (it.q.length ? "1" : "0"), order: ["1", "0"], label: (v) => (v === "1" ? "근거로 쓰인 기억" : "근거로 안 쓰인 기억") },
    ],
    qDims: [
      { k: "type", name: "답 유형", val: (r) => r.type, order: ["open_end", "number", "list_recall"], label: (v) => typeName[v] || v, chart: true, desc: "저자 qtype — 채점(QS)이 유형마다 다르다." },
      { k: "nev", name: "근거 수", val: (r) => bin(NEV, r.evi.length), order: NEV.map((b) => b[0]), chart: true, vbar: true, desc: "문항이 근거로 둔 기억 수." },
      { k: "evmod", name: "근거 모달리티", val: (r) => r.mods, order: ["email", "image", "video"], label: (v) => modName[v] || v, chart: true, colorBy: "mod",
        desc: "그 모달리티의 기억을 하나 이상 근거로 둔 문항 수 — 여러 모달리티면 각각 센다." },
      { k: "nmod", name: "근거 모달리티 수", val: (r) => String(r.mods.length), order: ["0", "1", "2", "3"], label: (v) => `${v}종`, chart: true, vbar: true,
        desc: "근거가 몇 종류(이메일·사진·영상)에 걸치나 — 2종 이상 = 여러 출처를 엮어야 하는 문항." },
      { k: "span", name: "근거 시간 폭", val: (r) => (r.span == null ? [] : bin(SPAN, r.span)), order: SPAN.map((b) => b[0]), chart: true,
        desc: "근거 기억 중 가장 이른 것과 늦은 것의 날짜 차. 근거가 둘 이상이고 시각이 있는 문항만 센다." },
    ],
  };
  window.ATM_RUN = async (tab) => { await HC.require("experiments/bench_view.js"); return BV[tab](window.ATM_CFG); };
})();
async function render_atm_overview() { return ATM_RUN("overview"); }

// OmniKE-Bench 개요 탭 · OmniKE-Bench 다섯 탭의 설정(window.OKE_CFG) — 그리기는 공용 렌더러 experiments/bench_view.js(BV)가 한다
(() => {
  const NEV = [["0", 0, 0], ["1", 1, 1], ["2", 2, 2], ["3", 3, 3], ["4", 4, 4], ["5+", 5, 1e9]];
  const bin = (B, n) => (B.find((b) => n >= b[1] && n <= b[2]) || [""])[0];
  const modName = { text: "텍스트", pdf: "PDF", image: "이미지", audio: "오디오", video: "영상" };
  const TASK = { T1: "T1 지식 획득", T2: "T2 교차 모달 상호참조", T3: "T3 다단계 검색", T4: "T4 교차 모달 추론", T5: "T5 수명 주기 일관성", T6: "T6 지식 발견" };
  const PER = { building: "건축", education: "교육", finance: "금융", games: "게임", healthcare: "의료", humanities: "인문", law: "법", music: "음악", politics: "정치", psychology: "심리" };
  const typeName = { entity_set: "개체 집합", mc: "보기 고르기", set: "집합" };
  window.OKE_CFG = {
    key: "oke", script: "_research/site/export_bench_oke.py", exportCmd: "_hub/envs/hippocamp/bin/python -I _research/site/export_bench_oke.py",
    gateWhy: "파일마다 라이선스가 달라(일부 비상업) 화면에서 출처 표기를 다 지킬 수 없어 공개 주소에 그냥 두지 않는다",
    itemNoun: "파일", tabName: { comp: "파일 구성", browser: "파일 브라우저" },
    cardText: {
      comp: "페르소나마다 어떤 파일이 얼마나 있나 — 모달리티·용량·라이선스.",
      qstats: "과제(T1~T6)마다 무엇을 묻고, 근거 파일이 몇 개·몇 종류인가.",
      samples: "문항 하나를 골라 질문·정답과 근거 파일 원본(PDF·이미지·오디오·영상)·텍스트를 나란히 본다.",
      browser: "파일을 하나씩 열어 원본과 라이선스·저자 텍스트 투영(설명·전사)·근거로 둔 문항을 본다.",
    },
    grpName: "페르소나", grpOrder: Object.keys(PER), grpLabel: (g) => `${PER[g] || g} (${g})`,
    modOrder: ["text", "pdf", "image", "audio", "video"], modName,
    modColor: { text: HC.MOD_COLOR.text, pdf: HC.MOD_COLOR.document, image: HC.MOD_COLOR.image, audio: HC.MOD_COLOR.audio, video: HC.MOD_COLOR.video },
    modDef: "파일 = 말뭉치 원본 한 개 — 평가 대상(페르소나마다 텍스트 90 · PDF 90 · 이미지 180 · 오디오 18 · 영상 18) + T5 갱신본. 색은 HippoCamp 화면과 같은 범주 색이다(PDF = 문서 파랑).",
    splitLabel: "과제", splitOrder: Object.keys(TASK), splitName: TASK,
    typeOrder: ["entity_set", "mc", "set"], typeName,
    qDef: "과제 = 구축(T1·T2) · 활용(T3·T4·T6) · 유지(T5). 채점은 모델 없이 한다 — T1·T3·T4 집합 F1 · T2·T5 정확도 · T6 균형 정확도(문자열은 토큰 F1 ≥ 0.5 면 일치). 답 형식 = 저자 answer_type.",
    evDef: "근거 = 질문이 가리키는 파일(갱신본 포함) + 정답의 unit·dossier 파일. 설명·전사는 저자가 만든 텍스트 투영(bridge)이다.",
    textName: { text: "파일 내용", pdf: "첫 쪽 글(PyMuPDF 추출)", image: "저자 설명(bridge · GPT)", audio: "저자 전사(bridge · MiMo · 30초 창)", video: "저자 전사(bridge · MiMo · 30초 창)" },
    findHint: "파일 이름·내용·설명의 낱말", listDef: "페르소나·모달리티·이름 순이다.", infoDef: "원본 · 라이선스(release/LICENSES.jsonl) · 텍스트 투영.",
    qShort: (r) => (r ? r.sid : "?"),
    itemDims: [
      { k: "lic", name: "라이선스", val: (it) => it.lic, order: ["CC BY", "CC BY-SA", "CC0", "퍼블릭 도메인", "비상업(NC)", "기타", "기록 없음"], chart: true,
        desc: "파일마다 저자가 적은 라이선스(release/LICENSES.jsonl)를 범주로 묶었다 — 비상업(NC)은 비상업 조건이 붙은 것." },
      { k: "delta", name: "말뭉치", val: (it) => (it.delta ? "delta" : "base"), order: ["base", "delta"], label: (v) => (v === "delta" ? "갱신본(T5)" : "평가 말뭉치") },
      { k: "cited", name: "근거 사용", val: (it) => (it.q.length ? "1" : "0"), order: ["1", "0"], label: (v) => (v === "1" ? "근거로 쓰인 파일" : "근거로 안 쓰인 파일") },
    ],
    qDims: [
      { k: "type", name: "답 형식", val: (r) => r.type, order: ["entity_set", "mc", "set"], label: (v) => typeName[v] || v, chart: true, desc: "저자 answer_type." },
      { k: "nev", name: "근거 파일 수", val: (r) => bin(NEV, r.evi.length), order: NEV.map((b) => b[0]), chart: true, vbar: true, desc: "질문이 가리키는 파일 + 정답 단위 파일(중복 제외)." },
      { k: "evmod", name: "근거 모달리티", val: (r) => r.mods, order: ["text", "pdf", "image", "audio", "video"], label: (v) => modName[v] || v, chart: true, colorBy: "mod",
        desc: "그 모달리티의 파일을 하나 이상 근거로 둔 문항 수 — 여러 모달리티면 각각 센다." },
      { k: "nmod", name: "근거 모달리티 수", val: (r) => String(r.mods.length), order: ["0", "1", "2", "3", "4", "5"], label: (v) => `${v}종`, chart: true, vbar: true,
        desc: "근거 파일이 몇 종류 모달리티에 걸치나 — 2종 이상 = 교차 모달." },
    ],
  };
  window.OKE_RUN = async (tab) => { await HC.require("experiments/bench_view.js"); return BV[tab](window.OKE_CFG); };
})();
async function render_oke_overview() { return OKE_RUN("overview"); }

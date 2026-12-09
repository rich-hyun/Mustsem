// FT 모의 시세·차트 게임 (디자이너 원본 dashboard.html의 두 번째 <script> 그대로).
// 시세 엔진(EPOCH·CYC·STEP·CAP·TPL·cparams·cyc·GAPS·TKS·TKA)과 계산·저장 키(ftQuick.v2·ftChartGame.v2)는 바꾸지 않는다.
// 사이트 안에서 페이지를 오가도 되도록 즉시 실행 대신 mount → 정리 함수 형태로만 바꿨다.
// 바꾼 곳: 전역 이벤트·관찰자·애니메이션 루프·스크롤 복원 설정을 떠날 때 정리, 테스트용 window.__game·__quick 제거, 빈 값 '–' → '-',
//         게임 화면 맞춤 스크롤(fitGame)이 사이트 고정 헤더(--header-h) 아래로 차트 위쪽을 남기게 함
export function mountStage(root) {
  const ac = new AbortController(), on = { signal: ac.signal }, observers = [];
  const track = o => (observers.push(o), o);
  const prevRestore = history.scrollRestoration;
  let dead = false, raf = 0;
  const $ = id => document.getElementById(id);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  const pad2 = n => String(n).padStart(2, "0");

  /* 굴러가는 숫자 */
  function roller(el) {
    let cur = "";
    const sig = s => s.replace(/\d/g, "0");
    const apply = v => { let i = 0; el.querySelectorAll(".rs").forEach(rs => { while (!/\d/.test(v[i])) i++; rs.style.transform = "translateY(" + (-+v[i] * 10) + "%)"; i++; }); };
    return v => {
      if (v === cur) return;
      if (sig(v) !== sig(cur)) {
        el.innerHTML = [...v].map(c => /\d/.test(c) ? '<span class="rc"><span class="rs">' + "0123456789".split("").map(d => "<span>" + d + "</span>").join("") + "</span></span>" : '<span class="rx">' + c + "</span>").join("");
        if (cur === "" || reduce) apply(v); else requestAnimationFrame(() => apply(v));
      } else apply(v);
      cur = v;
    };
  }
  window.__roller = roller;

  /* ── 지난 1년 시세 (모의 데이터): 1년 전 $1.00 → 오늘 $2.50 ──
     하반기에는 차트분석 문제로 쓰는 6개 시점마다 패턴이 드러나도록 꼭짓점 [며칠째, 가격]을 잡고, 그 사이를 잔물결로 잇는다 */
  const P_START = 1.00, P_TODAY = 2.50, DAYS = 365, SUB = 8, N = DAYS * SUB, U_TODAY = DAYS + .5;
  const TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
  const dayDate = k => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + k - DAYS);   // k번째 일봉의 날짜 (DAYS = 오늘)
  const KEY = [
    [0, 1.000], [10.5, .975], [22.5, 1.045], [33.5, 1.025], [45.5, 1.110], [55.5, 1.085], [68.5, 1.200], [78.5, 1.175],
    [92.5, 1.310], [102.5, 1.280], [114.5, 1.420], [124.5, 1.385], [137.5, 1.560], [146.5, 1.530], [156.5, 1.700], [161.5, 1.760],
    // 문제 1 (6월 중순) 컵앤핸들 → 저항선 돌파
    [166.5, 1.890], [171.5, 1.810], [176.5, 1.745], [181.5, 1.815], [184.5, 1.885], [188.5, 1.835], [191, 1.865],
    [193.5, 1.920], [196.5, 1.975], [198.5, 1.950], [202.5, 2.040],
    // 문제 2 (7월 중순) 헤드앤숄더 → 넥라인 이탈
    [205.5, 2.075], [209.5, 2.020], [213.5, 2.150], [218.5, 2.025], [221.5, 2.080], [226, 2.040],
    [228.5, 2.005], [231.5, 1.960], [233.5, 1.975], [237.5, 1.905],
    // 문제 3 (8월 하순) 쌍바닥 → 넥라인 돌파
    [241.5, 1.880], [248.5, 1.990], [255.5, 1.885], [261, 1.965],
    [263.5, 2.005], [266.5, 2.050], [269.5, 2.030], [272.5, 2.110],
    // 문제 4 (9월 중순) 상승삼각형 → 잠깐 뚫었다 밀리는 거짓 돌파
    [274.5, 2.150], [277.5, 2.090], [280.5, 2.150], [282.5, 2.115], [285, 2.140],
    [286.5, 2.195], [288.5, 2.170], [291.5, 2.100], [294.5, 2.125], [297.5, 2.085], [299, 2.095],
    // 문제 5 (10월 중순) 쌍봉 → 넥라인 이탈 후 반등
    [302.5, 2.200], [304.5, 2.265], [309.5, 2.185], [315.5, 2.260], [318.5, 2.215], [321, 2.205],
    [323.5, 2.170], [326.5, 2.110], [329.5, 2.085], [332.5, 2.125], [335, 2.150],
    // 문제 6 (11월 중순) 박스권 → 위로 이탈, 오늘까지 상승
    [337.5, 2.215], [340.5, 2.140], [343.5, 2.210], [345, 2.175],
    [347.5, 2.195], [349.5, 2.150], [352.5, 2.240], [355.5, 2.300], [358.5, 2.335],
    [361.5, 2.390], [363.5, 2.440], [365, 2.500]
  ];
  const PX = new Float32Array(N + 1), VOLD = new Float32Array(DAYS);   // PX[i] ↔ 1년 전으로부터 i/SUB 일째
  (() => {
    let s = 20251204;
    const rnd = () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    const gauss = () => { let u = 0; while (!u) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rnd()); };
    for (let a = 0; a < KEY.length - 1; a++) {                 // 꼭짓점 사이: 직선 + 양 끝이 고정된 잔물결
      const [d0, p0] = KEY[a], [d1, p1] = KEY[a + 1], i0 = Math.round(d0 * SUB), n = Math.round(d1 * SUB) - i0;
      const sig = (d0 >= 163 ? .0085 : .012) / Math.sqrt(SUB), l0 = Math.log(p0), l1 = Math.log(p1), W = new Float64Array(n + 1);
      for (let i = 1; i <= n; i++) W[i] = W[i - 1] + gauss() * sig;
      for (let i = 0; i <= n; i++) PX[i0 + i] = Math.exp(l0 + (l1 - l0) * i / n + W[i] - W[n] * i / n);
    }
    let vm = 0;
    for (let k = 0; k < DAYS; k++) {
      const r = Math.abs(Math.log(PX[(k + 1) * SUB] / PX[k * SUB]));
      VOLD[k] = (.25 + .75 * rnd() ** 2 + r * 14) * (rnd() < .05 ? 1.8 : 1) * (.45 + .55 * k / DAYS);
      vm = Math.max(vm, VOLD[k]);
    }
    for (let k = 0; k < DAYS; k++) VOLD[k] /= vm;
  })();
  const OH = Array.from({ length: DAYS }, (_, k) => {        // 일봉 [시가, 고가, 저가, 종가]
    let h = -Infinity, l = Infinity;
    for (let i = k * SUB; i <= (k + 1) * SUB; i++) { h = Math.max(h, PX[i]); l = Math.min(l, PX[i]); }
    return [PX[k * SUB], h, l, PX[(k + 1) * SUB]];
  });

  /* ── 오늘의 실시간 시세 (모의): 현재 시각으로 계산하므로 같은 시각이면 누가 보든 같은 가격이고, 새로고침·다른 탭에도 이어진다.
        5분마다 패턴(컵앤핸들·역헤드앤숄더·쌍바닥·상승삼각형·헤드앤숄더·쌍봉·박스권)이 3분 30초에 걸쳐 만들어지고,
        이어지는 1분 동안 결론(돌파, 가끔은 거짓 돌파)이 난다. $2.51~2.58 사이를 오가며 0.5초 안팎의 작은 출렁임(소수 셋째 자리가 평균 0.8초마다 바뀜)이 얹히고, 상한 $2.5999는 넘지 않는다 ── */
  const CAP = 2.5999, MID = 2.55, CYC = 300000, STEP = 250, NS = CYC / STEP;   // 한 주기 5분, 0.25초 간격
  const EPOCH = Date.UTC(2026, 10, 30, 15);                                     // 2026.12.01 00:00 (한국 시간)부터 이어짐
  const hu = (k, j) => {                                                          // 정수 해시 → 0~1 (어느 기기에서나 같은 값)
    let x = Math.imul((k | 0) + 0x3c6ef372 | 0, 0x9e3779b1) ^ Math.imul((j | 0) + 0x6a09e667 | 0, 0x85ebca77);
    x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d); x ^= x >>> 12; x = Math.imul(x, 0x297a2d39); x ^= x >>> 15;
    return (x >>> 0) / 4294967296;
  };
  // 상한 근처는 부드럽게 눌러서 $2.5999를 넘지 않게 (아래쪽도 $2.49 밑으로는 안 감)
  const soft = p => p > 2.594 ? 2.594 + .0059 * (p - 2.594) / (.0059 + p - 2.594) : p < 2.497 ? 2.497 - .007 * (2.497 - p) / (.007 + 2.497 - p) : p;
  // 패턴 틀: [초, 높이(진폭 단위)] — 0~210초에 걸쳐 만들어짐. lines: 기준선, lab: 꼭짓점 이름 [순서, 이름, 아래쪽?]
  const mir = (t, lab) => ({ dir: -t.dir, pts: t.pts.map(([s, y]) => [s, -y]), lines: t.lines.map(l => Object.assign({}, l, { y: -l.y }, l.y1 == null ? {} : { y1: -l.y1 })), lab });
  const TPL = {
    cup:  { dir: 1, pts: [[0, 0], [18, -.4], [42, -.82], [70, -1], [98, -.82], [122, -.4], [142, .02], [160, -.13], [178, -.3], [196, -.15], [210, -.05]],
            lines: [{ y: .02, s0: 0, label: "저항선" }], lab: [[3, "컵", 1], [8, "핸들", 1]] },
    ihs:  { dir: 1, pts: [[0, 0], [28, -.62], [52, -.18], [88, -1], [124, -.2], [160, -.6], [192, -.24], [210, -.15]],
            lines: [{ y: -.19, s0: 40, label: "넥라인" }], lab: [[1, "어깨", 1], [3, "머리", 1], [5, "어깨", 1]] },
    dbot: { dir: 1, pts: [[0, 0], [38, -.92], [80, -.22], [124, -.95], [166, -.5], [194, -.28], [210, -.2]],
            lines: [{ y: -.22, s0: 30, label: "넥라인" }], lab: [[1, "바닥 1", 1], [3, "바닥 2", 1]] },
    asc:  { dir: 1, pts: [[0, 0], [26, .9], [52, .22], [86, .9], [114, .48], [146, .9], [172, .7], [196, .88], [210, .84]],
            lines: [{ y: .9, s0: 20, label: "저항선" }, { y: 0, y1: .7, s0: 0, s1: 172, label: "지지선" }], lab: [] },
    box:  { dir: 0, pts: [[0, 0], [24, .5], [50, -.48], [78, .5], [106, -.5], [134, .48], [162, -.5], [190, .46], [210, .04]],
            lines: [{ y: .5, s0: 10, label: "저항" }, { y: -.5, s0: 10, label: "지지" }], lab: [] }
  };
  TPL.hs = mir(TPL.ihs, [[1, "어깨", 0], [3, "머리", 0], [5, "어깨", 0]]);
  TPL.dtop = mir(TPL.dbot, [[1, "고점 1", 0], [3, "고점 2", 0]]);
  const BULL = ["cup", "ihs", "dbot", "asc"], BEAR = ["hs", "dtop"];
  function cparams(k, L) {                                     // k번째 5분: 시작가 L → 어떤 패턴, 어느 쪽 결론, 다음 시작가
    const pUp = Math.min(.88, Math.max(.12, .5 + (MID - L) / .045 * .38));   // 위(저항)에 가까울수록 내려올 확률이 큼
    const d = hu(k, 1) < pUp ? 1 : -1, box = hu(k, 2) < .15, fake = !box && hu(k, 3) < .27, shown = fake ? -d : d;
    const id = box ? "box" : shown > 0 ? BULL[Math.floor(hu(k, 4) * 4)] : BEAR[Math.floor(hu(k, 4) * 2)];
    const tp = TPL[id], yc = tp.pts[tp.pts.length - 1][1], m = box ? .55 + .3 * hu(k, 6) : .75 + .45 * hu(k, 6);
    let up = Math.max(yc + d * m, fake ? yc + shown * .3 : 0), dn = Math.min(yc + d * m, fake ? yc + shown * .3 : 0);
    for (const p of tp.pts) { if (p[1] > up) up = p[1]; if (p[1] < dn) dn = p[1]; }
    let a = MID * (.0028 + .0018 * hu(k, 5));                   // 진폭 $0.007~0.012
    if (up > 0) a = Math.min(a, (2.5975 - L) / up);
    if (dn < 0) a = Math.min(a, (L - 2.497) / -dn);
    a = Math.max(a, .0025);
    let Ln = L + a * (yc + d * m + .3 * (hu(k, 7) - .5));
    if (Ln > 2.582) Ln = 2.582 - (Ln - 2.582);
    if (Ln < 2.512) Ln = 2.512 + (2.512 - Ln);
    return { k, L, Ln, a, d, box, fake, shown, id, tp, yc, m };
  }
  let LC = new Float64Array(0), LCn = 0;                     // 주기마다 시작가 (2026.12.01 $2.50부터 차례로)
  function Lof(k) {
    if (k >= LC.length) { const n = new Float64Array(Math.max(k + 1, LC.length * 2, 4096)); n.set(LC.subarray(0, LCn)); LC = n; }
    if (!LCn) { LC[0] = P_TODAY; LCn = 1; }
    while (LCn <= k) { LC[LCn] = cparams(LCn - 1, LC[LCn - 1]).Ln; LCn++; }
    return LC[k];
  }
  const CC = new Map();
  function cyc(k) {                                            // k번째 5분의 0.25초 간격 시세 (꼭짓점 + 잔물결)
    let c = CC.get(k); if (c) return c;
    const P = cparams(k, Lof(k)), a = P.a, L = P.L, an = P.tp.pts.map(p => p.slice());
    if (P.fake) an.push([222, P.yc + P.shown * .3]);
    an.push([270, P.yc + P.d * P.m], [300, (P.Ln - L) / a]);
    const n = an.length, dl = [], tg = [];
    for (let i = 0; i < n - 1; i++) dl.push((an[i + 1][1] - an[i][1]) / (an[i + 1][0] - an[i][0]));
    for (let i = 0; i < n; i++) tg.push(i === 0 || i === n - 1 || dl[i - 1] * dl[i] <= 0 ? 0 : 2 / (1 / dl[i - 1] + 1 / dl[i]));
    let sd = Math.imul(k | 0, 0x2f6b4ab5) ^ 0x1b873593;
    const rnd = () => { sd = sd + 0x6D2B79F5 | 0; let x = Math.imul(sd ^ sd >>> 15, 1 | sd); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    const path = new Float32Array(NS + 1);
    for (let i = 0; i < n - 1; i++) {                          // 꼭짓점 사이: 넘치지 않는 3차 곡선 + 양 끝이 고정된 잔물결
      const [s0, y0] = an[i], [s1, y1] = an[i + 1], j0 = s0 * 4, len = (s1 - s0) * 4, hh = s1 - s0, W = new Float64Array(len + 1);
      for (let j = 1; j <= len; j++) W[j] = W[j - 1] + (rnd() + rnd() + rnd() + rnd() - 2) * .0364;
      for (let j = 0; j <= len; j++) {
        const u = j / len, u2 = u * u, u3 = u2 * u;
        const y = (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * hh * tg[i] + (3 * u2 - 2 * u3) * y1 + (u3 - u2) * hh * tg[i + 1];
        path[j0 + j] = L + a * (y + W[j] - W[len] * u);
      }
    }
    // 빠른 출렁임: 0.5초 안팎에 되돌아오는 작은 흔들림 → 소수 셋째 자리가 평균 0.8초마다 오르내림 (차트 꼬리는 짧게) (주기 양 끝 2초는 0으로 이어 붙임)
    { let f = 0; for (let j = 0; j <= NS; j++) { f = f * .5 + (rnd() + rnd() + rnd() + rnd() - 2) * .0006; path[j] = soft(path[j] + f * Math.min(1, j / 8, (NS - j) / 8)); } }
    c = { k, t0: EPOCH + k * CYC, P, ap: an.map(([s, y]) => [s, soft(L + a * y)]), path };
    CC.set(k, c); if (CC.size > 24) CC.delete(CC.keys().next().value);
    return c;
  }
  function priceAt(t) {
    const x = Math.max(0, t - EPOCH), k = Math.floor(x / CYC), q = (x - k * CYC) / STEP, i = Math.min(NS - 1, Math.floor(q)), p = cyc(k).path;
    return p[i] + (p[i + 1] - p[i]) * (q - i);
  }
  // 체결가: 차트(10초봉)·1분 예측은 priceAt 그대로, 큰 가격 숫자·실시간 체결은 그 위에서 0.3초마다 흔들리는 체결가를 씀
  //   → 차트 꼬리는 짧게 두고, 가격 숫자는 센트 자리까지 1초에 한 번쯤 오르내림
  const TKS = 300, TKA = .0075, tkN = i => (hu(i, 913) * 2 - 1) * TKA;
  function tickAt(t) {
    const x = Math.max(0, t - EPOCH) / TKS, i = Math.floor(x), u = x - i, e = u * u * (3 - 2 * u);
    return soft(priceAt(t) + tkN(i) + (tkN(i + 1) - tkN(i)) * e);
  }
  const lvP = (P, l, s) => soft(P.L + P.a * (l.y + (l.y1 != null ? (l.y1 - l.y) * (s - l.s0) / (l.s1 - l.s0) : 0)));
  function dayHL(tN) {                                         // 오늘 0시부터 지금까지 고가·저가 (오늘 캔들용)
    let hi = P_TODAY, lo = P_TODAY;
    const k0 = Math.max(0, Math.ceil((TODAY.getTime() - EPOCH) / CYC)), k1 = Math.floor((tN - EPOCH) / CYC);
    for (let k = k0; k < k1; k++) {
      const P = cparams(k, Lof(k));
      for (const y of P.tp.pts.map(p => p[1]).concat(P.yc + P.d * P.m)) { const v = soft(P.L + P.a * y); if (v > hi) hi = v; if (v < lo) lo = v; }
    }
    if (k1 >= 0) { const c = cyc(k1), n = Math.min(NS, Math.floor((tN - c.t0) / STEP)); for (let i = 0; i <= n; i++) { const v = c.path[i]; if (v > hi) hi = v; if (v < lo) lo = v; } }
    return [hi, lo];
  }
  const LIVE = { p: P_TODAY, hi: P_TODAY, lo: P_TODAY, dir: 1, slope: 0, tp: P_TODAY, sess: 0, last: -1e9, nextTrade: performance.now() + 900, ripples: [] };
  const BASE_VOL = 3.864e6;
  const fmtVol = v => (v / 1e4).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "만 FT";
  const fmtQty = q => q >= 1e4 ? (q / 1e4).toFixed(1).replace(/\.0$/, "") + "만" : q.toLocaleString("en-US");
  const hms = d => [d.getHours(), d.getMinutes(), d.getSeconds()].map(pad2).join(":");
  const gaussR = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
  const setPrice = roller($("price"));
  const feedEl = $("feed"), priceBox = $("price").parentElement;
  let stageOn = true, flashT = 0, lastCents = Math.round(P_TODAY * 100), dispT = 0, lastT = performance.now();
  track(new IntersectionObserver(([e]) => { stageOn = e.isIntersecting; })).observe($("stageIn"));

  function pushTrade(tr, anim) {
    const li = document.createElement("li");
    li.className = (tr.dir > 0 ? "up" : tr.dir < 0 ? "dn" : "eq") + (tr.big ? " big" : "") + (anim ? " in" : "");
    li.innerHTML = '<span class="ft">' + hms(tr.at) + '</span><span class="fp">' + tr.p.toFixed(4) + '</span><span class="fq">' + fmtQty(tr.q) + ' FT</span>';
    feedEl.prepend(li);
    while (feedEl.children.length > 3) feedEl.lastElementChild.remove();
  }
  function flash(dir) {
    priceBox.classList.remove("tk-up", "tk-dn"); void priceBox.offsetWidth;
    priceBox.classList.add(dir > 0 ? "tk-up" : "tk-dn");
    clearTimeout(flashT); flashT = setTimeout(() => priceBox.classList.remove("tk-up", "tk-dn"), 380);
  }
  const tradeQty = big => big ? Math.round((1.5 + Math.random() * 3) * 1e4 / 100) * 100 : Math.max(10, Math.round(2400 * Math.exp(gaussR() * .75) / 10) * 10);

  function stepPrice() {
    const t = Date.now(), back = priceAt(t - 3000);
    LIVE.p = priceAt(t); LIVE.dir = LIVE.p >= back ? 1 : -1; LIVE.slope = (LIVE.p - back) / 3;
    LIVE.hi = Math.max(LIVE.hi, LIVE.p); LIVE.lo = Math.min(LIVE.lo, LIVE.p);
  }
  { const [h0, l0] = dayHL(Date.now()); LIVE.hi = h0; LIVE.lo = l0; stepPrice(); LIVE.tp = LIVE.p; }
  function showPrice() {
    const p = tickAt(Date.now());
    setPrice(p.toFixed(5));                                    // 큰 숫자 소수 셋째 자리 + 작은 숫자 두 자리
    const c = Math.floor(p * 100 + 1e-9);                      // 센트 자리가 오르내릴 때 반짝
    if (c !== lastCents) { flash(c > lastCents ? 1 : -1); lastCents = c; }
    setText($("pct"), "1년 +" + ((p / P_START - 1) * 100).toFixed(2) + "%");
    setText($("priceSr"), "FT 1개 시세 약 $" + p.toFixed(2) + ", 1년 전 $1.00 대비 상승");
    setText($("vol"), fmtVol(BASE_VOL + LIVE.sess));
  }
  function trade(now) {                                        // 체결은 꾸밈: 가격은 시세 그대로, 방향은 직전 체결과 비교
    const p = tickAt(Date.now()), dp = p - LIVE.tp; LIVE.tp = p;
    const sell = Math.random() < (dp > 0 ? .2 : dp < 0 ? .8 : .5), big = !sell && LIVE.slope > .00022 && Math.random() < .14, q = tradeQty(big);
    LIVE.sess += q; LIVE.last = now;
    pushTrade({ at: new Date(), p: Math.max(0, p - (sell ? Math.random() * .0004 : 0)), q, dir: sell ? -1 : 1, big }, true);
    if (GM.state === "idle" || GM.state === "lpick" || GM.state === "lwait") {
      LIVE.ripples.push({ at: now, dir: sell ? -1 : 1, big, q });
      if (big) window.__coin?.nudge?.(.5);
    }
    LIVE.nextTrade = now + 520 * (.35 + Math.random() * 1.3);
  }
  for (let i = 3; i >= 1; i--) pushTrade({ at: new Date(Date.now() - i * 1700), p: tickAt(Date.now() - i * 1700), q: tradeQty(false), dir: 0, big: false }, false);

  /* ══ 과거 차트로 예상하기: 지난 차트의 6개 시점으로 돌아가 패턴을 고르고, 가려 둔 그 뒤 14일(실제 차트)로 채점.
        다 풀면 실시간 1분 예측으로 이어진다 ══ */
  const H_DAYS = 14;
  const STAGES = [
    { kc: 190, pat: "cup",  note: "컵 모양 바닥을 만든 뒤 저항선을 넘어 올라갔어요" },
    { kc: 225, pat: "hs",   note: "넥라인이 깨지면서 내려갔어요" },
    { kc: 260, pat: "dbot", note: "두 번째 바닥에서 버틴 뒤 넥라인을 넘어 올라갔어요" },
    { kc: 284, pat: "asc",  note: "잠깐 위로 뚫었다가 다시 밀린 ‘거짓 돌파’였어요. 패턴이 늘 맞지는 않아요" },
    { kc: 320, pat: "dtop", note: "넥라인이 깨진 뒤 내려갔다가 조금 반등했어요" },
    { kc: 344, pat: "box",  note: "한동안 박스 안에 머물다 결국 위로 뚫고 올라갔어요" }
  ];
  const NST = STAGES.length;
  const PATS = [
    { id: "cup", name: "컵앤핸들", dir: 1, desc: "컵 모양 바닥 뒤 짧게 쉬었다가 저항선을 넘으면 상승", thumb: "M3 7 Q17 40 31 7 L37 13 L43 10 L57 2", guide: "M3 7 H57" },
    { id: "ihs", name: "역헤드앤숄더", dir: 1, desc: "가운데 바닥이 가장 깊은 세 번의 바닥, 넥라인을 넘으면 상승", thumb: "M2 8 L10 18 L17 9 L26 28 L35 9 L42 18 L50 8 L58 2", guide: "M2 9 H58" },
    { id: "dbot", name: "쌍바닥", dir: 1, desc: "비슷한 높이의 바닥 두 번(W), 가운데 고점을 넘으면 상승", thumb: "M2 6 L14 26 L26 10 L38 26 L50 8 L58 2", guide: "M2 10 H58" },
    { id: "asc", name: "상승삼각형", dir: 1, desc: "고점은 그대로, 저점은 점점 높아지는 모양. 위로 뚫으면 상승", thumb: "M2 28 L12 8 L18 22 L28 8 L33 17 L42 8 L46 12 L58 2", guide: "M2 8 H50 M2 29 L46 11" },
    { id: "hs", name: "헤드앤숄더", dir: -1, desc: "가운데 봉우리가 가장 높은 세 번의 고점, 넥라인을 깨면 하락", thumb: "M2 24 L10 14 L17 22 L26 4 L35 22 L42 14 L50 24 L58 30", guide: "M2 22 H58" },
    { id: "dtop", name: "쌍봉", dir: -1, desc: "비슷한 높이의 고점 두 번(M), 가운데 저점을 깨면 하락", thumb: "M2 26 L14 6 L26 22 L38 6 L50 24 L58 30", guide: "M2 22 H58" },
    { id: "box", name: "박스권", dir: 0, desc: "위아래 일정한 범위 안에서 오르내리는 횡보", thumb: "M2 22 L10 10 L18 22 L26 10 L34 22 L42 10 L50 22 L58 14", guide: "M2 9 H58 M2 23 H58" }
  ];
  const PAT = Object.fromEntries(PATS.map(p => [p.id, p]));
  const SIMPLE = {
    up: { id: "up", name: "오른다", dir: 1, desc: "14일 뒤 지금보다 오를 거라고 예측" },
    down: { id: "down", name: "내린다", dir: -1, desc: "14일 뒤 지금보다 내릴 거라고 예측" }
  };
  const AVA = { hit: "data:image/webp;base64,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", dir: "data:image/webp;base64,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", miss: "data:image/webp;base64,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" };
  const GM = { state: "idle", st: 0, kc: DAYS, sd: .02, pat: null, A: 0, T: 0, dir: 0, ov: null, ovAt: 0, frozen: null, sim: null, svol: null, r: 0, hiR: -Infinity, loR: Infinity, tgtHit: false, endAt: 0, drag: false, lastDay: 0, fast: false };
  const STORE = "ftChartGame.v2";
  let stats = { rounds: 0, hits: 0, streak: 0, best: 0, next: 0, rec: {}, guess: null };
  try { Object.assign(stats, JSON.parse(localStorage.getItem(STORE)) || {}); } catch (e) {}
  const saveStats = () => { try { localStorage.setItem(STORE, JSON.stringify(stats)); } catch (e) {} };

  const isPast = () => GM.kc < DAYS;
  const todayC = () => GM.frozen || [P_TODAY, LIVE.hi, LIVE.lo, LIVE.p];
  const sdAt = kc => {                                        // 기준일 직전 30일 하루 변동성
    const r = []; for (let k = kc - 30; k < kc; k++) r.push(Math.log(OH[k][3] / OH[k - 1][3]));
    const m = r.reduce((a, b) => a + b, 0) / r.length;
    return Math.min(.04, Math.max(.012, Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length)));
  };
  const cand = k => k < DAYS ? OH[k] : todayC();
  const hiAt = k => cand(k)[1], loAt = k => cand(k)[2];
  const argBy = (a, b, f, better) => { let best = a; for (let k = a; k <= b; k++) if (better(f(k), f(best))) best = k; return best; };
  const argMax = (a, b) => argBy(a, b, hiAt, (x, y) => x > y), argMin = (a, b) => argBy(a, b, loAt, (x, y) => x < y);
  const moveOf = (m, A, mx) => Math.min(mx * A, Math.max(.05 * A, m));

  /* 고른 패턴을 기준일(kc) 직전 24일 캔들에 맞춰 그릴 선과 목표가 계산 */
  function fit(p, A, kc) {
    const k0 = kc - 24, kE = kc - 1, U = k => k + .5, UC = kc + .5, end = UC + H_DAYS, P = (k, v) => [U(k), v];
    const o = { lines: [], labels: [], curve: null, box: null, T: A };
    if (p.id === "cup") {
      const kl = argMax(k0, k0 + 2), kr = argMax(k0 + 15, k0 + 20), kb = argMin(k0 + 4, k0 + 14), kh = argMin(kr + 1, kE);
      const rim = Math.max(hiAt(kl), hiAt(kr)), bot = loAt(kb);
      o.curve = { a: P(kl, hiAt(kl)), c: [U(kb), 2 * bot - (hiAt(kl) + hiAt(kr)) / 2], b: P(kr, hiAt(kr)) };
      o.lines.push({ pts: [P(kr, hiAt(kr)), P(kh, loAt(kh)), [UC, A]], kind: "shape" });
      o.lines.push({ pts: [P(kl, rim), [end, rim]], kind: "level", label: "저항선" });
      o.labels.push({ at: P(kb, bot), text: "컵", below: true }, { at: P(kh, loAt(kh)), text: "핸들", below: true });
      o.T = A + moveOf(rim - bot, A, .15);
    } else if (p.id === "ihs" || p.id === "hs") {
      const inv = p.id === "ihs", ext = inv ? argMin : argMax, opp = inv ? argMax : argMin, val = inv ? loAt : hiAt, nv = inv ? hiAt : loAt;
      const ls = ext(k0 + 1, k0 + 6), n1 = opp(ls + 1, k0 + 11), hd = ext(n1 + 1, k0 + 16), n2 = opp(hd + 1, k0 + 20), rs = ext(n2 + 1, kE);
      o.lines.push({ pts: [P(ls, val(ls)), P(n1, nv(n1)), P(hd, val(hd)), P(n2, nv(n2)), P(rs, val(rs)), [UC, A]], kind: "shape" });
      const sl = (nv(n2) - nv(n1)) / (n2 - n1), neck = u => nv(n1) + sl * (u - U(n1));
      o.lines.push({ pts: [[U(n1) - 2, neck(U(n1) - 2)], [end, neck(end)]], kind: "level", label: "넥라인" });
      o.labels.push({ at: P(ls, val(ls)), text: "어깨", below: inv }, { at: P(hd, val(hd)), text: "머리", below: inv }, { at: P(rs, val(rs)), text: "어깨", below: inv });
      o.T = A + (inv ? 1 : -1) * moveOf(Math.abs((nv(n1) + nv(n2)) / 2 - val(hd)), A, inv ? .15 : .14);
    } else if (p.id === "dbot" || p.id === "dtop") {
      const bot = p.id === "dbot", ext = bot ? argMin : argMax, opp = bot ? argMax : argMin, val = bot ? loAt : hiAt, nv = bot ? hiAt : loAt;
      const b1 = ext(k0 + 1, k0 + 9), pk = opp(b1 + 1, k0 + 16), b2 = ext(pk + 1, kE);
      o.lines.push({ pts: [P(b1, val(b1)), P(pk, nv(pk)), P(b2, val(b2)), [UC, A]], kind: "shape" });
      o.lines.push({ pts: [[U(b1), nv(pk)], [end, nv(pk)]], kind: "level", label: "넥라인" });
      o.labels.push({ at: P(b1, val(b1)), text: bot ? "바닥 1" : "고점 1", below: bot }, { at: P(b2, val(b2)), text: bot ? "바닥 2" : "고점 2", below: bot });
      const ex = bot ? Math.min(val(b1), val(b2)) : Math.max(val(b1), val(b2));
      o.T = A + (bot ? 1 : -1) * moveOf(Math.abs(nv(pk) - ex), A, bot ? .15 : .14);
    } else if (p.id === "asc") {
      const kr = argMax(k0 + 4, kc), res = hiAt(kr), l1 = argMin(k0, k0 + 8), l2 = argMin(k0 + 14, kE);
      const sl = (loAt(l2) - loAt(l1)) / (l2 - l1), sup = u => loAt(l1) + sl * (u - U(l1));
      const uEnd = sl > 0 ? Math.min(end, U(l1) + (res - loAt(l1)) / sl) : end;
      o.lines.push({ pts: [P(k0, res), [end, res]], kind: "level", label: "저항선" });
      o.lines.push({ pts: [P(l1, loAt(l1)), [uEnd, sup(uEnd)]], kind: "level", label: "지지선" });
      o.T = A + moveOf(res - loAt(l1), A, .15);
    } else if (p.id === "box") {
      const a = kc - 12; let sup = Infinity, res = -Infinity;
      for (let k = a; k <= kc; k++) { sup = Math.min(sup, loAt(k)); res = Math.max(res, hiAt(k)); }
      o.box = { u0: U(a) - .5, u1: end + .5, sup, res };
      o.labels.push({ at: [end - 1.5, res], text: "저항", below: false }, { at: [end - 1.5, sup], text: "지지", below: true });
      o.T = (sup + res) / 2;
    } else o.T = A * (p.id === "up" ? 1.07 : .93);
    return o;
  }
  /* 예상 경로 (j: 기준일부터 며칠 뒤) */
  function projAt(j) {
    const A = GM.A, T = GM.T;
    if (GM.pat.id === "box") { const b = GM.ov.box; return A + (T - A) * Math.min(1, j / 3) + (b.res - b.sup) * .22 * Math.sin(Math.PI * j / 3.5) * Math.min(1, j / 2); }
    const x = Math.min(1, j / H_DAYS); return A + (T - A) * x * x * (3 - 2 * x);
  }
  const bandAt = j => GM.A * GM.sd * Math.sqrt(j) * .8;
  function matchUpTo(dj) {
    if (dj < 1) return null;
    let s = 0;
    for (let j = 1; j <= dj; j++) { const e = Math.abs(Math.log(GM.sim[j * SUB] / projAt(j))) / (GM.sd * Math.sqrt(j)); s += Math.max(0, 1 - e / 2.2); }
    return s / dj;
  }

  /* 화면 상태: idle → pick → aim → play → result (오늘 차트는 aim → open) */
  const stage = $("stage"), game = $("game"), result = $("result");
  const fmtD = (d, y) => (y ? d.getFullYear() + "." + pad2(d.getMonth() + 1) + "." : (d.getMonth() + 1) + ".") + pad2(d.getDate());
  function setState(s) {
    const lv = LST.has(s), was = LST.has(GM.state);
    GM.state = s;
    stage.classList.toggle("is-game", s !== "idle");
    game.hidden = s === "idle"; game.dataset.s = s;
    $("stPick").hidden = s !== "pick"; $("stAim").hidden = s !== "aim"; $("stPlay").hidden = !(s === "play" || s === "result");
    $("stLive").hidden = s !== "lpick"; $("stWait").hidden = s !== "lwait"; $("stQres").hidden = s !== "lres"; $("stSet").hidden = s !== "lset";
    result.hidden = s !== "result";
    setText($("gNote"), lv ? "모의 시세로 하는 게임이에요 · 실제 시세 예측이나 투자 조언이 아닙니다" : "모의 게임이에요 · 실제 시세 예측이나 투자 조언이 아닙니다");
    if (lv) gc.setAttribute("aria-label", "FT 실시간 모의 시세 10초봉 차트");
    else if (s === "idle") gc.setAttribute("aria-label", "FT 시세 차트: 1년 전 $1.00에서 오늘 $2.50까지 오른 흐름과 오른쪽의 비어 있는 예측 구간");
    if (lv !== was && !reduce && gc.animate) gc.animate([{ opacity: .1 }, { opacity: 1 }], { duration: 380, easing: "ease-out" });
    gc.style.touchAction = s === "aim" || s === "lpick" ? "none" : ""; gc.style.cursor = "";
  }
  function renderDots() {
    $("gDots").innerHTML = STAGES.map((sg, i) => '<button type="button" data-i="' + i + '" class="' + ((stats.rec[i] || {}).g || "") + '" aria-label="문제 ' + (i + 1) + " · " + fmtD(dayDate(sg.kc), true) + '"' + (i === GM.st ? ' aria-current="step"' : "") + ">" + (i + 1) + "</button>").join("") +
      '<button type="button" class="lv" data-live="1" aria-label="실시간 1분 예측으로">⚡ 1분 예측</button>';
  }
  function loadStage(i) {
    GM.st = i; GM.kc = STAGES[i].kc; GM.sd = sdAt(GM.kc);
    GM.frozen = GM.ov = GM.sim = GM.pat = null;
    const d = fmtD(dayDate(GM.kc), true);
    $("gStage").innerHTML = '<i class="g-mode">과거 차트로 예상하기</i>문제 ' + (i + 1) + "/" + NST + " · " + d;
    setText($("gSub"), "실제 지난 차트예요. 이날 뒤 14일을 가려 두었어요");
    gc.setAttribute("aria-label", "FT 과거 차트: " + d + "까지의 캔들, 그 뒤 14일은 가려져 있음");
    renderDots(); setState("pick");
  }
  function startGame() {
    if (stage.getBoundingClientRect().top < -4) stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    loadStage(stats.next > 0 && stats.next < NST ? stats.next : 0);
  }
  function exitGame() { GM.frozen = GM.ov = GM.sim = GM.pat = null; GM.kc = DAYS; setState("idle"); }
  function pick(p) {
    GM.pat = p;
    GM.A = OH[GM.kc][3]; GM.frozen = null;
    GM.ov = fit(p, GM.A, GM.kc); GM.T = GM.ov.T; GM.sim = null; GM.ovAt = performance.now();
    setText($("aimName"), p.name); setText($("aimDesc"), p.desc);
    $("tDn").disabled = $("tUp").disabled = p.id === "box";
    setText($("tLb"), p.id === "box" ? "박스 중심" : "목표가");
    updTarget(); setState("aim");
  }
  function updTarget() {
    const pc = (GM.T / GM.A - 1) * 100, box = GM.pat.id === "box", e = $("tPct");
    setText($("tVal"), "$" + GM.T.toFixed(2));
    setText(e, box ? "박스 유지" : (pc >= 0 ? "+" : "") + pc.toFixed(1) + "%");
    e.className = "num " + (box ? "fl" : pc >= 0 ? "up" : "dn");
  }
  const setT = v => { GM.T = Math.min(GM.A * 1.3, Math.max(GM.A * .8, v)); updTarget(); };
  function play() {
    GM.dir = GM.pat.id === "box" ? 0 : Math.sign(GM.T - GM.A) || 1;
    const i0 = (GM.kc + 1) * SUB;                             // 가려 둔 실제 14일
    GM.sim = PX.subarray(i0, i0 + H_DAYS * SUB + 1);
    GM.svol = Array.from({ length: H_DAYS + 1 }, (_, j) => j ? VOLD[GM.kc + j] : 0);
    GM.r = 0; GM.hiR = -Infinity; GM.loR = Infinity; GM.tgtHit = false; GM.endAt = 0; GM.lastDay = 0; GM.fast = false;
    setText($("pDay"), "D+0"); setText($("pMatch"), "-"); $("pBar").style.width = "0%";
    setState("play");
  }
  let toastT = 0;
  function toast(msg, dir) {
    const t = $("toast"); t.textContent = msg; t.classList.toggle("dn", dir < 0); t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1500);
  }
  function stepGame(dt, now) {
    if (GM.state !== "play") return;
    const n = H_DAYS * SUB;
    if (GM.r < n) {
      const i0 = Math.floor(GM.r), day = Math.floor(GM.r / SUB);
      const near = day >= H_DAYS - 3 && GM.dir !== 0 && !GM.tgtHit && Math.abs(GM.sim[i0] / GM.T - 1) < .015;   // 목표가 근처면 느리게
      GM.r = Math.min(n, GM.r + dt * 1000 / (GM.fast ? 4 : near ? 340 : 170));
      const i1 = Math.floor(GM.r);
      for (let i = i0 + 1; i <= i1; i++) {
        const v = GM.sim[i]; GM.hiR = Math.max(GM.hiR, v); GM.loR = Math.min(GM.loR, v);
        if (!GM.tgtHit && GM.dir !== 0 && (GM.dir > 0 ? v >= GM.T : v <= GM.T)) { GM.tgtHit = true; toast("목표가 도달!", GM.dir); window.__coin?.nudge?.(.8); }
        if (i % SUB === 0) LIVE.ripples.push({ at: now, dir: GM.sim[i] >= GM.sim[i - SUB] ? 1 : -1, big: false, q: 0 });
      }
      const dj = Math.floor(GM.r / SUB);
      if (dj !== GM.lastDay) {
        GM.lastDay = dj;
        const m = matchUpTo(dj);
        setText($("pDay"), "D+" + dj);
        if (m != null) { setText($("pMatch"), Math.round(m * 100) + "%"); $("pBar").style.width = Math.round(m * 100) + "%"; }
      }
      if (GM.r >= n) GM.endAt = now + 700;
    } else if (GM.endAt && now >= GM.endAt) { GM.endAt = 0; finish(); }
  }
  const rec = () => { const r = STAGES.map((_, i) => stats.rec[i]).filter(Boolean); return { n: r.length, d: r.filter(x => x.d).length, p: r.filter(x => x.p).length, s: r.reduce((a, x) => a + x.s, 0) }; };
  const recLine = () => "내 기록 · " + stats.rounds + "판 중 " + stats.hits + "번 방향 적중 (" + Math.round(stats.hits / Math.max(1, stats.rounds) * 100) + "%)" + (stats.best >= 2 ? " · 최고 " + stats.best + "연속" : "");
  function finish() {
    const n = H_DAYS * SUB, S = GM.sim, A = GM.A, T = GM.T, C = S[n], m = matchUpTo(H_DAYS) || 0, box = GM.dir === 0, sg = STAGES[GM.st];
    let dirOk, tgtOk;
    if (box) {
      const b = GM.ov.box; dirOk = C >= b.sup && C <= b.res; tgtOk = true;
      for (let j = 1; j <= H_DAYS; j++) { const c = S[j * SUB]; if (c < b.sup * .99 || c > b.res * 1.01) tgtOk = false; }
    } else { dirOk = GM.dir > 0 ? C > A * 1.003 : C < A * .997; tgtOk = GM.tgtHit; }
    const simple = !PAT[GM.pat.id], patOk = !simple && GM.pat.id === sg.pat;
    const score = simple ? (dirOk ? 50 : 0) + (tgtOk ? 30 : 0) + Math.round(m * 20) : (patOk ? 20 : 0) + (dirOk ? 40 : 0) + (tgtOk ? 25 : 0) + Math.round(m * 15);
    const grade = dirOk && tgtOk ? "hit" : dirOk ? "dir" : "miss";
    stats.rounds++;
    if (dirOk) { stats.hits++; stats.streak++; stats.best = Math.max(stats.best, stats.streak); } else stats.streak = 0;
    stats.rec[GM.st] = { g: grade, s: score, d: dirOk ? 1 : 0, p: patOk ? 1 : 0 };
    stats.next = Math.max(stats.next || 0, GM.st + 1);
    saveStats(); renderDots();

    const chg = (C / A - 1) * 100, chgS = (chg >= 0 ? "+" : "") + chg.toFixed(1) + "%";
    const gap = Math.abs(T - (GM.dir > 0 ? GM.hiR : GM.loR)) / A * 100;
    $("rCard").className = "r-card " + grade;
    $("rAva").src = AVA[grade];
    $("rAva").alt = grade === "miss" ? "아쉬워하는 보유자 캐릭터" : "기뻐하는 보유자 캐릭터";
    setText($("rGrade"), grade === "hit" ? "적중!" : grade === "dir" ? "방향 적중" : patOk ? "패턴은 맞혔는데…" : "아쉽게 빗나갔어요");
    setText($("rMsg"), box
      ? (grade === "hit" ? "14일 내내 박스권을 지켰어요" : grade === "dir" ? "박스 안에서 끝났지만 중간에 벗어났어요" : "박스권을 벗어났어요 (14일 뒤 " + chgS + ")")
      : (grade === "hit" ? "목표가 $" + T.toFixed(2) + "에 도달했어요 (14일 뒤 " + chgS + ")" : grade === "dir" ? "방향은 맞았어요! 목표가까지 " + gap.toFixed(1) + "% 남았어요" : "이번엔 반대로 움직였어요 (14일 뒤 " + chgS + ")"));
    $("rAns").innerHTML = "<b>" + (simple ? "이 구간의 패턴: " : "정답 패턴: ") + PAT[sg.pat].name + (patOk ? " ✓" : "") + "</b>" +
      (!simple && !patOk ? "<small> (내 선택: " + GM.pat.name + ")</small>" : "") + "<br>" + sg.note;
    setText($("rScore"), String(score));
    setText($("rStreak"), stats.streak >= 2 ? stats.streak + "연속 방향 적중" : "");
    $("rChecks").innerHTML = (simple ? "" : '<li class="' + (patOk ? "ok" : "no") + '">패턴</li>') +
      '<li class="' + (dirOk ? "ok" : "no") + '">' + (box ? "박스 안 마감" : "방향") + "</li>" +
      '<li class="' + (tgtOk ? "ok" : "no") + '">' + (box ? "박스 유지" : "목표가 도달") + "</li>" +
      '<li class="' + (m >= .5 ? "ok" : "no") + '">경로 일치도 ' + Math.round(m * 100) + "%</li>";
    setText($("rStats"), recLine());
    $("rBurst").innerHTML = grade === "hit" && !reduce ? Array.from({ length: 18 }, (_, i) => { const a = i / 18 * Math.PI * 2, d = 70 + (i % 3) * 22; return '<i style="background:' + ["#00d09c", "#00b4d8", "#ffc83d", "#ffffff"][i % 4] + ";--dx:" + (Math.cos(a) * d).toFixed(0) + "px;--dy:" + (Math.sin(a) * d - 20).toFixed(0) + "px;--r:" + i * 53 + 'deg"></i>'; }).join("") : "";
    setText($("rNext"), GM.st < NST - 1 ? "다음 문제 →" : "이제 실시간 1분 예측 →");
    setText($("rAgain"), "다시 풀기");
    if (grade === "hit") window.__coin?.pop?.();
    setState("result");
    $("rNext").focus({ preventScroll: true });
  }
  /* 패널 만들기 + 버튼 연결 */
  const dirCls = d => d > 0 ? "up" : d < 0 ? "dn" : "fl";
  $("gCards").innerHTML = PATS.map((p, i) =>
    '<button type="button" class="pc" data-i="' + i + '" title="' + p.desc + '"><svg viewBox="0 0 60 32" fill="none" aria-hidden="true"><path d="' + p.guide + '" stroke="rgba(255,200,61,.75)" stroke-width="1.2" stroke-dasharray="3 3"/><path d="' + p.thumb + '" stroke="' + (p.dir > 0 ? "#00d09c" : p.dir < 0 ? "#6f97ff" : "#ffc83d") + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="pc-n">' + p.name + '</span><span class="pc-d ' + dirCls(p.dir) + '">' + (p.dir > 0 ? "상승 신호" : p.dir < 0 ? "하락 신호" : "횡보") + "</span></button>").join("");
  $("gCards").querySelectorAll(".pc").forEach(b => { b.onclick = () => pick(PATS[+b.dataset.i]); });
  document.querySelectorAll(".g-tabs button").forEach(b => {
    b.onclick = () => {
      const simple = b.dataset.mode === "simple";
      document.querySelectorAll(".g-tabs button").forEach(x => x.setAttribute("aria-pressed", x === b));
      $("gCards").hidden = simple; $("gSimple").hidden = !simple;
    };
  });
  document.querySelectorAll(".g-dir").forEach(b => { b.onclick = () => pick(SIMPLE[b.dataset.dir]); });
  $("gDots").onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.live) startLive(); else loadStage(+b.dataset.i); };
  $("tUp").onclick = () => setT(GM.T + GM.A * .01);
  $("tDn").onclick = () => setT(GM.T - GM.A * .01);
  $("aimBack").onclick = () => { GM.frozen = GM.ov = null; setState("pick"); };
  $("aimGo").onclick = play;
  $("pSkip").onclick = () => { if (GM.state === "play") GM.fast = true; };   // 남은 날을 빠르게 돌려 판정
  $("gExit").onclick = exitGame;
  $("rNext").onclick = () => GM.st >= NST - 1 ? startLive() : loadStage(GM.st + 1);
  $("rAgain").onclick = () => loadStage(GM.st);
  $("rDone").onclick = exitGame;
  addEventListener("keydown", e => { if (e.key === "Escape" && GM.state !== "idle") exitGame(); }, on);

  /* ══ 1분 예측 · 5판 도전: 정한 시간(30초·1분·3분) 안에 시세가 목표가에 닿을지 예측한다.
        목표를 멀리 둘수록 배율이 크고, 지금 그려지는 패턴까지 맞히면 보너스. 5번이 한 판이고 끝나면 결과를 공유한다.
        로그인 없이 이 브라우저에만 기록하고, 다른 탭에 다녀오거나 페이지를 닫았다 열어도 결과가 남는다 ══ */
  const QSTORE = "ftQuick.v2", DURS = [30000, 60000, 180000], LST = new Set(["lpick", "lwait", "lres", "lset"]), NSET = 5;
  // 목표까지 거리별 닿을 확률 (모의 시세 7일 시뮬레이션): 확률이 PZ[i]인 거리 GAPS[시간][i] ($)
  const PZ = [.7, .6, .5, .4, .33, .25, .2, .15], PZ_MIN = .15, PZ_MAX = .7;
  const GAPS = { 30000: [.00091, .00142, .00208, .00297, .00366, .00453, .00517, .00597],
                 60000: [.00154, .00248, .00374, .00494, .00579, .00684, .00749, .00825],
                 180000: [.00311, .00474, .00642, .00816, .00938, .01093, .01206, .01354] };
  const gapOf = (pz, dur) => {
    const g = GAPS[dur]; pz = Math.min(PZ_MAX, Math.max(PZ_MIN, pz));
    for (let i = 0; i < PZ.length - 1; i++) if (pz <= PZ[i] && pz >= PZ[i + 1]) return g[i] + (g[i + 1] - g[i]) * Math.log(PZ[i] / pz) / Math.log(PZ[i] / PZ[i + 1]);
    return g[0];
  };
  const pzOf = (gap, dur) => {
    const g = GAPS[dur]; if (gap <= g[0]) return PZ_MAX; if (gap >= g[g.length - 1]) return PZ_MIN;
    for (let i = 0; i < g.length - 1; i++) if (gap <= g[i + 1]) return PZ[i] * Math.pow(PZ[i + 1] / PZ[i], (gap - g[i]) / (g[i + 1] - g[i]));
    return PZ_MIN;
  };
  const mulOf = pz => Math.round(9 / pz) / 10;                   // 배율 = 0.9 ÷ 닿을 확률 (×1.3 ~ ×6)
  const T_HI = 2.5975, T_LO = 2.4975;                            // 시세가 갈 수 없는 곳에는 목표를 두지 않음
  const tgtOf = (A, dir, gap) => Math.min(T_HI, Math.max(T_LO, r4(A + dir * gap)));
  // 패턴 대보기: 고른 패턴 모양을 지금 그려지는 구간에 겹쳐 그려, 스스로 비교해 보는 가이드 (점수와는 상관없음)
  const GIDS = ["cup", "ihs", "dbot", "asc", "hs", "dtop", "box"];
  const cycK = t => Math.floor((t - EPOCH) / CYC);
  const cycS = t => (t - EPOCH - cycK(t) * CYC) / 1000;
  const tplY = (pts, s) => { if (s <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (s <= pts[i][0]) { const [s0, y0] = pts[i - 1], [s1, y1] = pts[i]; return y0 + (y1 - y0) * (s - s0) / (s1 - s0); } return pts[pts.length - 1][1]; };
  function guideFit(id, k, tN) {                               // 구간 시작가에서 출발해, 지금까지 그려진 차트에 가장 잘 맞는 크기로
    const tp = TPL[id], t0 = EPOCH + k * CYC, L = priceAt(t0), sN = Math.min(210, (tN - t0) / 1000), A0 = .009;
    let num = 0, den = 0;
    for (let s = 2; s <= sN; s += 2) { const y = tplY(tp.pts, s); num += y * (priceAt(t0 + s * 1000) - L); den += y * y; }
    let a = sN >= 30 && den > 0 ? num / den : A0; if (!(a > 0)) a = A0;
    return { tp, t0, L, a: Math.min(A0 * 2.2, Math.max(A0 * .45, a)) };
  }
  const jong = w => { const c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 !== 0; };   // 받침 있음?
  const TITLES = [[1800, "패턴 장인"], [1200, "넥라인 저격수"], [700, "패턴 사냥꾼"], [300, "차트 견습생"], [0, "새싹 트레이더"]];
  const titleOf = p => TITLES.find(t => p >= t[0])[1];

  const dayKey = () => { const d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  let qs = { dur: 60000, pz: .4, cur: null, last: null, set: { day: "", rows: [] }, streak: 0, best: 0, top: 0, dayTop: 0, day: "", unseen: false };
  try { Object.assign(qs, JSON.parse(localStorage.getItem(QSTORE)) || {}); } catch (e) {}
  if (!DURS.includes(qs.dur)) qs.dur = 60000;
  const LVS = [.7, .4, .2];                                     // 변동성 낮음·보통·높음 (닿을 확률)
  if (!LVS.includes(qs.pz)) qs.pz = .4;
  if (!qs.set || !Array.isArray(qs.set.rows)) qs.set = { day: "", rows: [] };
  if (qs.cur && !(qs.cur.t0 > 0 && DURS.includes(qs.cur.dur) && qs.cur.A > 0 && qs.cur.T > 0 && qs.cur.m > 0)) qs.cur = null;
  if (qs.last && !(qs.last.T > 0 && qs.last.E > 0)) { qs.last = null; qs.unseen = false; }
  try { localStorage.removeItem("ftQuick.v1"); } catch (e) {}
  const saveQ = () => { try { localStorage.setItem(QSTORE, JSON.stringify(qs)); } catch (e) {} };
  const durTxt = d => d >= 60000 ? d / 60000 + "분" : d / 1000 + "초";
  const secTxt = ms => { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? s + "초" : Math.floor(s / 60) + "분" + (s % 60 ? " " + s % 60 + "초" : ""); };
  const r4 = v => Math.round(v * 1e4) / 1e4;
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + pad2(s % 60); };
  const pctS = (b, a) => { const c = (b / a - 1) * 100; return (c >= 0 ? "+" : "") + c.toFixed(Math.abs(c) < .1 ? 3 : 2) + "%"; };
  const fmtPts = n => n.toLocaleString("ko-KR");
  const setPts = rows => rows.reduce((a, r) => a + r.pts, 0);
  const setOld = () => qs.set.rows.length >= NSET || qs.set.day !== dayKey();
  const curRows = () => setOld() ? [] : qs.set.rows;              // 다음 예측이 들어갈 판
  let QR = null, REV = null, GD = null, QDRAG = false;
  function dayFix() { if (qs.day !== dayKey()) { qs.day = dayKey(); qs.dayTop = 0; } }

  // 출발부터 tTo까지: 처음 목표가에 닿은 시각(없으면 0)과 목표까지 가장 가까이 간 정도(0~1)
  function scanQ(c, tTo) {
    const tE = Math.min(tTo, c.t0 + c.dur), d = c.dir; let pt = c.t0, pp = c.A, best = 0;
    for (let t = (Math.floor(c.t0 / STEP) + 1) * STEP; ; t += STEP) {
      const tt = Math.min(t, tE); if (tt <= pt) break;
      const p = priceAt(tt);
      if ((p - c.T) * d >= 0) return { hit: Math.round(pt + (tt - pt) * (c.T - pp) / (p - pp)), best: 1 };
      if ((p - c.A) * d > best) best = (p - c.A) * d;
      pt = tt; pp = p; if (tt >= tE) break;
    }
    return { hit: 0, best: Math.max(0, Math.min(1, best / Math.abs(c.T - c.A))) };
  }

  function recHTML(rows, pend) {                              // 이번 판 5칸 + 점수
    const dots = Array.from({ length: NSET }, (_, i) => '<i class="' + (rows[i] ? (rows[i].w ? "w" : "l") : i === rows.length && pend ? "p" : "") + '"></i>').join("");
    dayFix();
    return '<span class="q-dots" aria-hidden="true">' + dots + "</span><span>" +
      (rows.length + (pend ? 1 : 0)) + "/" + NSET + "판" + (rows.length ? " · <b>" + fmtPts(setPts(rows)) + "점</b>" : "") +   // 고를 때는 지금 하는 판, 결과에서는 방금 끝난 판
      (qs.dayTop ? " · 오늘 최고 " + fmtPts(qs.dayTop) + "점" : "") + "</span>";
  }
  function updDur() {
    document.querySelectorAll("#qDur button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.d === qs.dur));
    setText($("qQ"), durTxt(qs.dur) + " 안에 목표가에 닿을까요?");
  }
  function updGap() {
    document.querySelectorAll("#qGap button").forEach(b => b.setAttribute("aria-pressed", Math.abs(+b.dataset.p - qs.pz) < .004));
    updPick(Date.now());
  }
  function renderGuide() {
    $("qGuide").innerHTML = GIDS.map(id => { const p = PAT[id]; return '<button type="button" class="q-pc" data-z="' + id + '" aria-pressed="' + (GD === id) + '" title="' + p.desc + '"><svg viewBox="0 0 60 32" fill="none" aria-hidden="true"><path d="' + p.guide + '" stroke="rgba(255,200,61,.6)" stroke-width="1.2" stroke-dasharray="3 3"/><path d="' + p.thumb + '" stroke="' + (p.dir > 0 ? "#00d09c" : p.dir < 0 ? "#6f97ff" : "#ffc83d") + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + p.name + "</span></button>"; }).join("");
  }
  function updPick(tN) {                                       // 고르는 중: 목표가·배율·패턴 시계
    if (GM.state !== "lpick" && GM.state !== "lset") return;   // 5판 결과에서도 패턴 대보기 시계는 계속 감
    if (GM.state === "lpick") {
      const gap = gapOf(qs.pz, qs.dur), m = mulOf(qs.pz), p = LIVE.p;
      setText($("qTU"), "$" + tgtOf(p, 1, gap).toFixed(4) + " 닿으면 ×" + m.toFixed(1));
      setText($("qTD"), "$" + tgtOf(p, -1, gap).toFixed(4) + " 닿으면 ×" + m.toFixed(1));
    }
    const s = cycS(tN);
    setText($("qClk"), s < 210 ? "패턴 그리는 중 " + mmss(s * 1000) + " / 3:30" : s < 270 ? "패턴 완성 · 결론이 나는 중" : "다음 패턴까지 " + mmss((300 - s) * 1000));
    $("qClkBar").style.width = (100 * Math.min(1, s / 210)).toFixed(1) + "%";
  }
  function startLive(away) {
    if (stage.getBoundingClientRect().top < -4) stage.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    GM.frozen = GM.ov = GM.sim = GM.pat = null; GM.kc = DAYS; VL.ready = false;
    if (qs.cur) { updWait(Date.now()); setState("lwait"); return; }
    if (qs.unseen && qs.last) { showQres(!!away); return; }
    openPick();
  }
  function fitGame() {                                         // 화면이 낮으면: 차트 위쪽은 남기고 아래 버튼까지 보이게 내림
    const ttl = stage.querySelector(".title"), wait = ttl && ttl.getBoundingClientRect().height > 1 ? 560 : 0;   // 제목이 접히는 중이면 다 접힌 뒤에 잼
    setTimeout(() => requestAnimationFrame(() => {
      if (dead) return;
      const gb = game.getBoundingClientRect().bottom + scrollY, ct = gc.getBoundingClientRect().top + scrollY, sTop = stage.getBoundingClientRect().top + scrollY;
      const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;   // 사이트 공통 헤더는 화면 위에 고정이라 그 아래로 차트 위쪽을 남김
      const want = Math.min(ct - 8 - hh, Math.max(sTop, gb - innerHeight + 8));
      if (want > scrollY + 4) scrollTo({ top: want, behavior: reduce ? "auto" : "smooth" });
    }), wait);
  }
  function openPick() {
    qs.unseen = false; saveQ(); updDur();
    $("stLive").insertBefore($("qGuideBox"), $("stLive").querySelector(".q-row"));   // 패턴 대보기는 고르기·5판 결과 화면이 함께 씀
    $("qRec").innerHTML = recHTML(curRows(), true); setState("lpick"); updGap(); fitGame();
  }
  function predict(dir) {
    const t0 = Date.now(), A = r4(priceAt(t0)), dur = qs.dur, gap = gapOf(qs.pz, dur), T = tgtOf(A, dir, gap);
    const m = Math.abs(Math.abs(T - A) - gap) > .0002 ? mulOf(pzOf(Math.abs(T - A), dur)) : mulOf(qs.pz);   // 상한·하한에 걸리면 실제 거리로 배율
    if (setOld()) qs.set = { day: dayKey(), rows: [] };
    qs.cur = { t0, dur, dir, A, T, m, gd: GD }; qs.unseen = false; saveQ();
    window.__coin?.nudge?.(.6);
    updWait(t0); setState("lwait");
  }
  function updWait(tN, sc) {
    const c = qs.cur; if (!c) return;
    sc = sc || scanQ(c, tN);
    const left = c.t0 + c.dur - tN, p = r4(priceAt(Math.min(tN, c.t0 + c.dur))), span = Math.abs(c.T - c.A), prog = (p - c.A) * c.dir / span;
    setText($("wTag"), (c.dir > 0 ? "▲ " : "▼ ") + "$" + c.T.toFixed(4) + " 터치 · ×" + c.m.toFixed(1)); $("wTag").className = "q-tag " + (c.dir > 0 ? "up" : "dn");
    $("stWait").classList.toggle("dn", c.dir < 0);
    setText($("wA"), "$" + c.A.toFixed(4));
    setText($("wGd"), c.gd ? PAT[c.gd].name + " 대보는 중" : "");
    setText($("wLeft"), mmss(left)); $("wBar").style.width = (100 * Math.max(0, Math.min(1, 1 - left / c.dur))).toFixed(1) + "%";
    setText($("wNow"), "$" + p.toFixed(4)); setText($("wChg"), pctS(p, c.A)); $("wChg").className = "num " + (p >= c.A ? "up" : "dn");
    setText($("wSt"), prog >= .75 ? "거의 닿았어요!" : prog > 0 ? "다가가는 중" : prog < 0 ? "멀어지는 중" : "제자리"); $("wSt").className = "q-st" + (prog > 0 ? " ok" : prog < 0 ? " no" : "");
    $("wGauge").style.width = (100 * Math.max(0, Math.min(1, prog))).toFixed(1) + "%"; $("wBest").style.left = (100 * sc.best).toFixed(1) + "%";
    setText($("wGap"), "목표까지 $" + Math.max(0, (c.T - p) * c.dir).toFixed(4));
  }
  function resolveQ(sc) {                                      // 닿은 순간 또는 마감 시각으로 판정 (언제 열어도 같은 결과)
    const c = qs.cur, win = !!sc.hit, E = win ? sc.hit : c.t0 + c.dur, pts = win ? Math.round(100 * c.m) : 0;
    dayFix();
    if (win) { qs.streak++; qs.best = Math.max(qs.best, qs.streak); } else qs.streak = 0;
    if (setOld()) qs.set = { day: dayKey(), rows: [] };
    qs.set.rows.push({ w: win ? 1 : 0, m: c.m, pts });
    const n = qs.set.rows.length, tot = setPts(qs.set.rows), done = n >= NSET;
    if (done) { qs.top = Math.max(qs.top, tot); qs.dayTop = Math.max(qs.dayTop, tot); }
    qs.last = Object.assign({}, c, { hit: sc.hit, E, B: win ? c.T : r4(priceAt(E)), best: sc.best, res: win ? "win" : "lose", pts, sk: qs.streak, n, tot, done });
    qs.cur = null; qs.unseen = true; saveQ();
  }
  function reveal(r) {                                         // 예측한 때 만들어지던 패턴을 차트에 그리고 풀이
    const k = cycK(r.t0), c = cyc(k), P = c.P, s0 = (r.t0 - c.t0) / 1000, sE = (r.E - c.t0) / 1000;
    const nm = PAT[P.id].name, lv = P.id === "cup" || P.id === "asc" ? "저항선" : "넥라인", part = sE < 210;
    const out = P.box ? "박스권은 방향 신호가 약해요. 이번엔 " + (P.d > 0 ? "위로" : "아래로") + " 벗어났어요"
      : P.fake ? lv + "을 " + (P.shown > 0 ? "넘는" : "깨는") + " 듯하다가 반대로 움직인 ‘거짓 돌파’였어요. 패턴이 늘 맞지는 않아요"
      : lv + (P.d > 0 ? "을 넘어 올랐어요" : "을 깨고 내려갔어요");
    const body = part ? "패턴이 아직 만들어지는 중이었어요. 모양이 다 갖춰진 뒤 " + (P.box ? "박스를 벗어나는" : lv + "을 " + (P.shown > 0 ? "넘는" : "깨는")) + " 순간을 노려보세요"
      : s0 >= 250 ? "이 패턴의 결론은 이미 난 뒤였어요. 다음 패턴이 완성되는 순간을 노려보세요"
      : (s0 >= 195 ? "패턴이 완성되는 순간을 잘 잡았어요. " : "패턴이 완성되기 전에 예측했어요. ") + out;
    const gd = r.gd ? "<br><b>대본 패턴</b> " + (r.gd === P.id ? "✓ " + nm + (jong(nm) ? "과" : "와") + " 같았어요" : PAT[r.gd].name + " · 실제로는 " + nm + (jong(nm) ? "이었어요" : "였어요")) : "";
    return { k, part: part ? Math.max(0, sE) : 0, html: "<b>" + (part ? "만들어지던 패턴: " : "이 구간의 패턴: ") + nm + "</b><br>" + body + gd };
  }
  function showQres(away) {
    const r = qs.last, win = r.res === "win"; QR = r; REV = reveal(r); qs.unseen = false; saveQ();
    $("stQres").className = "g-step q-" + r.res;
    $("qAva").src = AVA[win ? "hit" : "miss"];
    $("qAva").alt = win ? "기뻐하는 보유자 캐릭터" : "아쉬워하는 보유자 캐릭터";
    setText($("qGrade"), win ? (r.sk >= 2 ? r.sk + "연속 터치! " : "터치! ") + "+" + fmtPts(r.pts) + "점"
      : r.best >= .75 ? "아깝다! 목표의 " + Math.round(r.best * 100) + "%까지 갔어요" : "목표에 못 닿았어요");
    setText($("qMsg"), (away ? "자리 비운 사이 결과가 나왔어요 · " : "") + (r.dir > 0 ? "▲ " : "▼ ") + "$" + r.A.toFixed(4) + " → 목표 $" + r.T.toFixed(4) + " (" + pctS(r.T, r.A) + ", ×" + r.m.toFixed(1) + ") · " +
      (win ? secTxt(r.hit - r.t0) + " 만에 닿음" : durTxt(r.dur) + " 동안 끝내 못 닿음"));
    $("qAns").innerHTML = REV.html;
    $("qRec2").innerHTML = recHTML(qs.set.rows.slice(0, r.n), false);
    setText($("qAgain"), r.done ? "5판 결과 보기" : "다음 판 · " + (r.n + 1) + "/" + NSET);
    if (win) { window.__coin?.pop?.(); toast((r.sk >= 2 ? r.sk + "연속 " : "") + "터치! +" + fmtPts(r.pts), 1); }
    setState("lres"); fitGame();
    $("qAgain").focus({ preventScroll: true });
  }
  function setStats(rows) {
    const hits = rows.filter(r => r.w).length, mx = Math.max(0, ...rows.filter(r => r.w).map(r => r.m));
    return { hits, mx, txt: "터치 " + hits + "/" + rows.length + (mx ? " · 최고 ×" + mx.toFixed(1) + " 터치" : "") };
  }
  function showSet() {                                         // 5판 결과 카드
    const rows = qs.set.rows, tot = setPts(rows), st = setStats(rows);
    setText($("sPts"), fmtPts(tot) + "점"); setText($("sTitle"), titleOf(tot));
    setText($("sNew"), tot > 0 && tot >= qs.top ? "내 최고 기록!" : "");
    $("sRows").innerHTML = rows.map((r, i) => '<li class="' + (r.w ? "w" : "l") + '" aria-label="' + (i + 1) + "판 " + (r.w ? "터치 ×" + r.m.toFixed(1) : "못 닿음") + " " + r.pts + '점"><b>' + (r.w ? "×" + r.m.toFixed(1) : "-") + "</b><span>" + (r.pts ? "+" + fmtPts(r.pts) : "0") + "</span></li>").join("");
    setText($("sStat"), st.txt + " · 오늘 최고 " + fmtPts(qs.dayTop) + "점");
    $("stSet").insertBefore($("qGuideBox"), $("stSet").querySelector(".s-foot"));
    setState("lset"); fitGame();
    $("sShare").focus({ preventScroll: true });
  }
  function shareSet() {
    const rows = qs.set.rows, tot = setPts(rows), url = location.href.split("#")[0];
    const txt = "⚡ FT 1분 예측 5판 · " + fmtPts(tot) + "점 (" + titleOf(tot) + ")\n" + rows.map(r => r.w ? "🟩" : "⬜").join("") + "\n" + setStats(rows).txt + "\n모의 시세로 하는 게임 · " + url;
    const copy = () => navigator.clipboard ? navigator.clipboard.writeText(txt).then(() => toast("결과를 복사했어요", 1), () => toast("복사하지 못했어요", -1)) : toast("복사하지 못했어요", -1);
    if (navigator.share) navigator.share({ text: txt }).catch(e => { if (e && e.name !== "AbortError") copy(); });
    else copy();
  }
  function updCta(tN) {
    setText($("ctaLiveLabel"), qs.cur ? "예측 결과까지 " + mmss(qs.cur.t0 + qs.cur.dur - tN) : qs.unseen ? "예측 결과 보기" : "1분 예측 해보기");
  }
  document.querySelectorAll("#qDur button").forEach(b => { b.onclick = () => { qs.dur = +b.dataset.d; saveQ(); updDur(); updGap(); }; });
  document.querySelectorAll("#qGap button").forEach(b => { b.onclick = () => { qs.pz = +b.dataset.p; saveQ(); updGap(); }; });
  document.querySelectorAll("[data-q]").forEach(b => { b.onclick = () => predict(+b.dataset.q); });
  renderGuide();
  $("qGuide").onclick = e => {
    const b = e.target.closest("[data-z]"); if (!b) return;
    GD = GD === b.dataset.z ? null : b.dataset.z;
    document.querySelectorAll("#qGuide [data-z]").forEach(x => x.setAttribute("aria-pressed", x.dataset.z === GD));
  };
  $("qPast").onclick = $("qToPast").onclick = $("sToPast").onclick = () => startGame();
  $("qAgain").onclick = () => QR && QR.done ? showSet() : openPick();
  $("sAgain").onclick = openPick;
  $("sShare").onclick = shareSet;

  /* ── 차트 그리기 ── */
  const gc = $("g"), ctx = gc.getContext("2d"), cta = $("cta");
  const C_UP = "0,208,156", C_DN = "111,151,255", AMB = "255,200,61";
  const V = { u0: 0, u1: 1, lo: 0, hi: 1, ready: false };
  let MAP = null;
  const niceStep = r => { const raw = r / 5, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 3.75 ? 2.5 : m < 7.5 ? 5 : 10) * p; };
  const playing = () => GM.sim && (GM.state === "play" || GM.state === "result");
  function goal(w) {
    const kc = GM.state === "idle" ? DAYS : GM.kc, UC = kc + .5, iE = kc < DAYS ? (kc + 1) * SUB : N;   // 지난 시점이면 그날까지만
    let u0, u1, lo = Infinity, hi = -Infinity;
    if (GM.state === "idle") { u0 = 0; u1 = U_TODAY / (w < 860 ? .8 : .69); }
    else { u0 = UC - (w < 520 ? 26 : 34); u1 = UC + H_DAYS + 1.6; }
    if (kc === DAYS) { const t = todayC(); lo = Math.min(t[2], P_TODAY); hi = Math.max(t[1], P_TODAY); }
    for (let i = Math.max(0, Math.floor(u0 * SUB)); i <= iE; i++) { if (PX[i] < lo) lo = PX[i]; if (PX[i] > hi) hi = PX[i]; }
    if (GM.ov && GM.state !== "pick") {
      for (let j = 0; j <= H_DAYS; j++) { lo = Math.min(lo, projAt(j) - bandAt(j)); hi = Math.max(hi, projAt(j) + bandAt(j)); }
      if (GM.ov.box) { lo = Math.min(lo, GM.ov.box.sup); hi = Math.max(hi, GM.ov.box.res); }
    }
    if (playing()) { lo = Math.min(lo, GM.loR); hi = Math.max(hi, GM.hiR); }    // 아직 공개 안 된 미래는 축에 반영하지 않음
    const pd = (hi - lo) * (GM.state === "idle" ? .12 : .1);
    return { u0, u1, lo: lo - pd, hi: hi + pd };
  }
  function drawGraph(now) {
    const dpr = devicePixelRatio || 1, w = gc.clientWidth, h = gc.clientHeight;
    if (!w || !h) return;
    if (gc.width !== Math.round(w * dpr) || gc.height !== Math.round(h * dpr)) { gc.width = Math.round(w * dpr); gc.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const narrow = w < 520, G = goal(w), inGame = GM.state !== "idle";
    const kc = inGame ? GM.kc : DAYS, past = kc < DAYS, UC = kc + .5;      // 기준일 (지난 문제면 그날, 아니면 오늘)
    if (!V.ready || reduce) Object.assign(V, G, { ready: true });
    else for (const k of ["u0", "u1", "lo", "hi"]) if (!(GM.drag && (k === "lo" || k === "hi"))) V[k] += (G[k] - V[k]) * .12;
    const LM = narrow ? 38 : 50, PW = w - LM, T = 40, B = 22;
    const X = u => LM + (u - V.u0) / (V.u1 - V.u0) * PW, Y = v => T + (h - T - B) * (1 - (v - V.lo) / (V.hi - V.lo));
    const dayPx = PW / (V.u1 - V.u0), z = Math.max(0, Math.min(1, (dayPx - 3) / 4));   // 확대될수록 캔들로 전환
    const f = (s, wt) => wt + " " + s + "px 'Pretendard Variable', Pretendard, system-ui, sans-serif";
    const tc = cand(kc), base = h - B;
    let hu = UC, hp = tc[3];
    if (playing()) { hu = UC + .5 + GM.r / SUB; hp = GM.sim[Math.floor(GM.r)]; }
    const hdir = playing() ? (hp >= GM.A ? 1 : -1) : past ? 1 : LIVE.dir, rgb = hdir >= 0 ? C_UP : C_DN, col = a => "rgba(" + rgb + "," + a + ")";
    const hx = X(hu), hy = Y(hp), fresh = reduce || past ? 0 : Math.max(0, 1 - (now - LIVE.last) / 700);
    const xf = X(kc + 1);
    MAP = { lo: V.lo, hi: V.hi, T, B, h, xf };
    const rr = (x, y, ww, hh, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, ww, hh, r); else ctx.rect(x, y, ww, hh); };
    const pill = (x, y, text, fg, bg, bd, size = 11.5) => {
      ctx.font = f(size, 700); const tw = ctx.measureText(text).width + 14, th = size + 9;
      const x0 = Math.min(w - tw - 2, Math.max(LM, x - tw / 2)), y0 = Math.max(1, Math.min(h - th - 1, y - th / 2));
      rr(x0, y0, tw, th, th / 2); ctx.fillStyle = bg; ctx.fill(); if (bd) { ctx.strokeStyle = bd; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x0 + tw / 2, y0 + th / 2 + .5);
    };

    // 가격 눈금
    const st = niceStep(V.hi - V.lo);
    ctx.font = f(11, 500); ctx.textAlign = "left"; ctx.textBaseline = "middle";
    for (let v = Math.ceil(V.lo / st) * st; v <= V.hi; v += st) {
      const y = Math.round(Y(v)) + .5;
      ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(LM, y); ctx.lineTo(w, y); ctx.stroke();
      ctx.fillStyle = "rgba(133,149,173,.85)"; ctx.fillText("$" + v.toFixed(2), 0, y);
    }
    // 날짜 눈금 (넓게 볼 때는 월, 확대하면 주 단위)
    ctx.textAlign = "center"; ctx.textBaseline = "bottom"; ctx.fillStyle = "rgba(133,149,173,.85)"; ctx.font = f(11, 500);
    if (dayPx < 6) {
      const s0 = new Date(TODAY.getTime() - (DAYS - Math.max(0, V.u0)) * 864e5), mstep = Math.max(1, Math.ceil(50 / (dayPx * 30.4)));
      for (let m = new Date(s0.getFullYear(), s0.getMonth() + 1, 1); m <= TODAY; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
        if ((m.getFullYear() * 12 + m.getMonth()) % mstep) continue;       // 일정한 월 간격
        const x = X(DAYS + (m - TODAY) / 864e5);
        if (x > LM + 14) ctx.fillText(String(m.getFullYear()).slice(2) + "." + pad2(m.getMonth() + 1), x, h - 3);
      }
    } else {
      let lastX = 1e9;
      for (let u = kc + (inGame ? H_DAYS : 0); u >= Math.max(0, V.u0); u -= 7) {
        const x = X(u + .5), d = dayDate(u);
        if (lastX - x > 44 && x > LM + 14 && x < w - 14) { ctx.fillText((d.getMonth() + 1) + "." + pad2(d.getDate()), x, h - 3); lastX = x; }
      }
    }
    const tl = past ? "과거 차트 · " + fmtD(dayDate(kc), true) : "오늘 " + (TODAY.getMonth() + 1) + "." + pad2(TODAY.getDate());
    ctx.font = f(12, 700); const tlw = ctx.measureText(tl).width + 14;
    // 예측 구간 (오늘 이후)
    if (xf < w) {
      const g = ctx.createLinearGradient(xf, 0, w, 0); g.addColorStop(0, "rgba(0,208,156,.08)"); g.addColorStop(1, "rgba(0,208,156,.015)");
      ctx.fillStyle = g; ctx.fillRect(xf, T - 22, w - xf, h - B - T + 22);
      const zt = !inGame ? "앞으로는?" : past ? (playing() ? "실제로는 · 14일" : "가려진 14일") : "예측 구간 · 14일";
      if (past && (GM.state === "pick" || GM.state === "aim")) {   // 가려진 미래
        ctx.font = f(Math.round(Math.min(96, (w - xf) * .45)), 800); ctx.fillStyle = "rgba(255,255,255,.07)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("?", (xf + w) / 2, (T + h - B) / 2);
      }
      ctx.font = f(12, 600); const zw = ctx.measureText(zt).width, zx = Math.max((xf + w) / 2, X(UC) + (inGame ? tlw / 2 + 10 : 42) + zw / 2);
      if (zx + zw / 2 <= w - 2) {                           // 오늘 날짜 표시와 겹치면 생략
        ctx.fillStyle = "rgba(184,195,212,.8)"; ctx.textAlign = "center"; ctx.textBaseline = "top"; ctx.fillText(zt, zx, T - 16);
      }
    }
    const tx = Math.round(X(UC)) + .5;
    ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(255,255,255,.16)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(tx, T - 22); ctx.lineTo(tx, h - B); ctx.stroke(); ctx.setLineDash([]);

    ctx.save(); ctx.beginPath(); ctx.rect(LM, 0, w - LM, h); ctx.clip();
    // 거래량 막대 (일별, 오늘 막대는 실시간으로 커짐)
    const band = Math.min(46, (h - T - B) * .16), ks = Math.max(1, Math.ceil(2 / dayPx)), bw = Math.max(1, dayPx * ks * .66);
    const kV = past ? kc + 1 : DAYS;
    for (let k = Math.max(0, Math.floor(V.u0) - ks); k < kV; k += ks) {
      let v = 0; for (let j = k; j < Math.min(kV, k + ks); j++) v = Math.max(v, VOLD[j]);
      const e = Math.min(kV - 1, k + ks - 1);
      ctx.fillStyle = OH[e][3] >= OH[k][0] ? "rgba(0,208,156,.2)" : "rgba(111,151,255,.2)";
      ctx.fillRect(X(k + ks / 2) - bw / 2, base - v * band, bw, v * band);
    }
    if (!past) {
      const tv = Math.min(1, .3 + LIVE.sess / 5e5) * band;
      ctx.fillStyle = GM.frozen ? "rgba(0,208,156,.3)" : col((.35 + .45 * fresh).toFixed(3)); ctx.fillRect(X(U_TODAY) - Math.max(1.5, dayPx * .33), base - tv, Math.max(3, dayPx * .66), tv);
    }
    if (playing()) for (let j = 1; j <= Math.min(H_DAYS, Math.ceil(GM.r / SUB)); j++) {
      const v = GM.svol[j] * band * Math.min(1, (GM.r - (j - 1) * SUB) / SUB);
      ctx.fillStyle = GM.sim[Math.min(j * SUB, Math.floor(GM.r))] >= GM.sim[(j - 1) * SUB] ? "rgba(0,208,156,.28)" : "rgba(111,151,255,.28)";
      ctx.fillRect(X(UC + j) - dayPx * .33, base - v, dayPx * .66, v);
    }

    // 선 차트 (넓게 볼 때)
    const la = 1 - .85 * z, i0 = Math.max(0, Math.floor(V.u0 * SUB)), stride = Math.max(1, Math.floor(SUB / dayPx / 1.2));
    const iE = past ? kc * SUB : N;                                   // 지난 문제는 그날 이후를 그리지 않음
    const trail = () => {
      ctx.beginPath(); ctx.moveTo(X(i0 / SUB), Y(PX[i0]));
      for (let i = i0 + stride; i < iE; i += stride) ctx.lineTo(X(i / SUB), Y(PX[i]));
      ctx.lineTo(X(iE / SUB), Y(PX[iE])); ctx.lineTo(X(UC), Y(tc[3]));
    };
    ctx.globalAlpha = la;
    trail(); ctx.lineTo(X(UC), base); ctx.lineTo(X(i0 / SUB), base); ctx.closePath();
    const ag = ctx.createLinearGradient(0, T, 0, base); ag.addColorStop(0, "rgba(0,208,156,.26)"); ag.addColorStop(1, "rgba(0,208,156,0)");
    ctx.fillStyle = ag; ctx.fill();
    const sg = ctx.createLinearGradient(LM, 0, Math.max(LM + 1, X(UC)), 0); sg.addColorStop(0, "#00b4d8"); sg.addColorStop(1, "#00d09c");
    ctx.lineCap = "round"; ctx.lineJoin = "round"; trail();
    ctx.strokeStyle = "rgba(0,208,156,.16)"; ctx.lineWidth = narrow ? 6 : 8; ctx.stroke();
    ctx.strokeStyle = sg; ctx.lineWidth = narrow ? 1.8 : 2.2; ctx.stroke();
    // 캔들 차트 (확대했을 때)
    const cw = Math.max(1, dayPx * .62);
    const candle = (x, o, hi, lo, c, ring) => {
      const cc = c >= o ? "#00d09c" : "#6f97ff";
      ctx.strokeStyle = cc; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(Math.round(x) + .5, Y(hi)); ctx.lineTo(Math.round(x) + .5, Y(lo)); ctx.stroke();
      const yt = Y(Math.max(o, c)), yb = Y(Math.min(o, c));
      ctx.fillStyle = cc; ctx.fillRect(x - cw / 2, yt, cw, Math.max(1, yb - yt));
      if (ring) { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.strokeRect(x - cw / 2 - 1.5, yt - 1.5, cw + 3, Math.max(1, yb - yt) + 3); }
    };
    if (z > .01) {
      ctx.globalAlpha = z;
      for (let k = Math.max(0, Math.floor(V.u0) - 1); k <= kc; k++) { const c = cand(k); candle(X(k + .5), c[0], c[1], c[2], c[3], k === kc && !playing()); }
    }
    ctx.globalAlpha = 1;

    // 패턴 선 + 예상 경로 (왼쪽에서 오른쪽으로 그려지며 나타남)
    if (GM.ov && GM.state !== "pick") {
      const pr = reduce ? 1 : Math.min(1, (now - GM.ovAt) / 750), ov = GM.ov;
      ctx.save(); ctx.beginPath(); ctx.rect(LM, 0, (w - LM) * (1 - Math.pow(1 - pr, 3)), h); ctx.clip();
      if (ov.box) {
        const b = ov.box; ctx.fillStyle = "rgba(255,200,61,.07)"; ctx.fillRect(X(b.u0), Y(b.res), X(b.u1) - X(b.u0), Y(b.sup) - Y(b.res));
        ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(" + AMB + ",.85)"; ctx.lineWidth = 1.4;
        for (const v of [b.sup, b.res]) { ctx.beginPath(); ctx.moveTo(X(b.u0), Y(v)); ctx.lineTo(X(b.u1), Y(v)); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      if (ov.curve) {
        const { a, c, b } = ov.curve;
        ctx.strokeStyle = "rgba(" + AMB + ",.9)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.quadraticCurveTo(X(c[0]), Y(c[1]), X(b[0]), Y(b[1])); ctx.stroke();
      }
      for (const ln of ov.lines) {
        if (ln.kind === "shape") { ctx.setLineDash([]); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.6; }
        else { ctx.setLineDash([6, 4]); ctx.strokeStyle = "rgba(" + AMB + ",.9)"; ctx.lineWidth = 1.5; }
        ctx.beginPath(); ln.pts.forEach(([u, v], i) => i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v))); ctx.stroke(); ctx.setLineDash([]);
        for (const [u, v] of ln.kind === "shape" ? ln.pts.slice(0, -1) : []) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(X(u), Y(v), 3, 0, 7); ctx.fill(); }
      }
      // 예상 경로 범위(부채꼴) + 점선 경로
      const dc = GM.pat.id === "box" ? AMB : GM.T >= GM.A ? C_UP : C_DN;
      ctx.beginPath();
      for (let j = 0; j <= H_DAYS; j++) { const x = X(UC + j), y = Y(projAt(j) + bandAt(j)); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      for (let j = H_DAYS; j >= 0; j--) ctx.lineTo(X(UC + j), Y(projAt(j) - bandAt(j)));
      ctx.closePath(); ctx.fillStyle = "rgba(" + dc + ",.10)"; ctx.fill();
      ctx.setLineDash([7, 5]); ctx.strokeStyle = "rgba(" + dc + ",.95)"; ctx.lineWidth = 2.2; ctx.beginPath();
      for (let j = 0; j <= H_DAYS * 4; j++) { const jj = j / 4, x = X(UC + jj), y = Y(projAt(jj)); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
      if (pr > .6) {
        ctx.globalAlpha = Math.min(1, (pr - .6) / .4);
        for (const ln of ov.lines) if (ln.label) {          // 선 이름은 왼쪽 시작점에 (오른쪽 목표가 표시와 겹치지 않게)
          const [u, v] = ln.pts[0], up = ln.label === "저항선" || (ln.label === "넥라인" && GM.pat.dir > 0);
          ctx.font = f(10.5, 700); const lw = ctx.measureText(ln.label).width + 14;
          pill(Math.max(LM + 2, X(u)) + lw / 2 + 2, Y(v) + (up ? -13 : 13), ln.label, "#ffc83d", "rgba(10,22,40,.85)", "rgba(255,200,61,.5)", 10.5);
        }
        for (const lb of ov.labels) pill(X(lb.at[0]), Y(lb.at[1]) + (lb.below ? 16 : -16), lb.text, "#ffc83d", "rgba(10,22,40,.85)", null, 10.5);
        ctx.globalAlpha = 1;
      }
    }
    // 시뮬레이션 캔들 (하루씩 만들어짐)
    if (playing()) {
      const ri = Math.floor(GM.r);
      for (let j = 1; j <= H_DAYS; j++) {
        const s0 = (j - 1) * SUB; if (s0 >= ri) break;
        const s1 = Math.min(j * SUB, ri); let hi = -Infinity, lo = Infinity;
        for (let i = s0; i <= s1; i++) { hi = Math.max(hi, GM.sim[i]); lo = Math.min(lo, GM.sim[i]); }
        candle(X(UC + j), GM.sim[s0], hi, lo, GM.sim[s1], s1 < j * SUB && GM.state === "play");
      }
    }
    ctx.restore();

    // 1년 전 시작점
    if (z < .99 && X(0) >= LM - 1) {
      ctx.globalAlpha = 1 - z;
      ctx.fillStyle = "#00d09c"; ctx.beginPath(); ctx.arc(X(0), Y(P_START), 4.5, 0, 7); ctx.fill();
      ctx.font = f(12, 700); ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.fillStyle = "#00d09c";
      ctx.fillText("$1.00", X(0) + 8, Y(P_START) - 6);
      ctx.font = f(11, 500); ctx.fillStyle = "rgba(184,195,212,.8)"; ctx.fillText("1년 전", X(0) + 8, Y(P_START) - 21);
      ctx.globalAlpha = 1;
    }
    // 목표가 표시 (조준 중에는 끌어서 조절)
    if (GM.ov && GM.state !== "pick" && GM.pat.id !== "box" && (reduce || now - GM.ovAt > 500)) {
      const x = X(UC + H_DAYS), y = Y(GM.T), dc = GM.T >= GM.A ? C_UP : C_DN, pc = (GM.T / GM.A - 1) * 100;
      if (playing()) {
        ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(" + dc + ",.6)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(xf, Math.round(y) + .5); ctx.lineTo(x, Math.round(y) + .5); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "rgb(" + dc + ")"; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
        const lt = (GM.tgtHit ? "✓ 목표 " : "목표 ") + "$" + GM.T.toFixed(2);
        ctx.font = f(10.5, 700); const lw = ctx.measureText(lt).width + 14;
        pill(Math.max(xf + 6, X(UC) + 44) + lw / 2, y + (y > T + 30 ? -12 : 12), lt, GM.tgtHit ? "#04121f" : "rgb(" + dc + ")", GM.tgtHit ? "rgb(" + dc + ")" : "rgba(10,22,40,.88)", "rgba(" + dc + ",.6)", 10.5);
      } else {
      if (GM.state === "aim") { ctx.fillStyle = "rgba(" + dc + ",.18)"; ctx.beginPath(); ctx.arc(x, y, 15 + 3 * Math.sin(now / 300), 0, 7); ctx.fill(); }
      ctx.fillStyle = "rgb(" + dc + ")"; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
      const above = y > T + 40;
      pill(x - 6, y + (above ? -24 : 24), "목표 $" + GM.T.toFixed(2) + " (" + (pc >= 0 ? "+" : "") + pc.toFixed(1) + "%)", "#04121f", "rgb(" + dc + ")", null, 11.5);
      if (GM.state === "aim") {
        ctx.font = f(11, 600); ctx.fillStyle = "rgba(184,195,212,.9)"; ctx.textAlign = "center"; ctx.textBaseline = "top";
        ctx.fillText("↕ 끌어서 조절", Math.min(w - 40, x), y + (above ? 14 : 38));
      }
      }
    }
    // 현재가 가이드선 + 오른쪽 가격 태그
    if (!narrow && GM.state === "idle") {
      const tagW = 68, tagH = 22, tx2 = w - tagW, yy = Math.round(hy) + .5;
      if (tx2 - hx > 26) { ctx.setLineDash([2, 4]); ctx.strokeStyle = col(.55); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hx + 12, yy); ctx.lineTo(tx2 - 4, yy); ctx.stroke(); ctx.setLineDash([]); }
      rr(tx2, hy - tagH / 2, tagW, tagH, 6); ctx.fillStyle = col(1); ctx.fill();
      ctx.font = f(12, 700); ctx.fillStyle = "#04121f"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(hp.toFixed(4), tx2 + tagW / 2, hy + .5);
    }
    // 체결 파문 + 대량 매수 표시
    LIVE.ripples = LIVE.ripples.filter(r => now - r.at < 1100);
    for (const r of LIVE.ripples) {
      const a = (now - r.at) / 1100, c = r.dir >= 0 ? C_UP : C_DN;
      ctx.strokeStyle = "rgba(" + c + "," + (.55 * (1 - a)).toFixed(3) + ")"; ctx.lineWidth = r.big ? 2.4 : 1.4;
      ctx.beginPath(); ctx.arc(hx, hy, 7 + a * (r.big ? 40 : 22), 0, 7); ctx.stroke();
      if (r.big && r.dir > 0 && !inGame) {
        ctx.globalAlpha = 1 - a * a; ctx.font = f(12, 700); ctx.fillStyle = "#7af7d3"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
        ctx.fillText("대량 매수 " + fmtQty(r.q) + " FT", Math.min(w - 120, hx + 16), hy + 18 + a * 10); ctx.globalAlpha = 1;
      }
    }
    // 현재 지점 + 오늘 날짜
    if (GM.state !== "aim" && GM.state !== "open") {
      ctx.fillStyle = col(.22); ctx.beginPath(); ctx.arc(hx, hy, reduce ? 14 : 13 + 3 * Math.sin(now / 260) + 5 * fresh, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill();
    } else { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(X(UC), Y(GM.A), 5, 0, 7); ctx.fill(); }
    if (playing() && GM.state === "play") {
      const ht = "$" + hp.toFixed(4); ctx.font = f(11.5, 700); const hw = ctx.measureText(ht).width + 14;
      if (hx + 14 + hw < w - 2) pill(hx + 14 + hw / 2, hy, ht, "#04121f", col(1), null, 11.5);
      else pill(hx - 10 - hw / 2, hy - 22, ht, "#04121f", col(1), null, 11.5);
    }
    pill(X(UC), inGame ? T - 12 : Y(Math.max(tc[1], tc[3])) - 34, tl, "#fff", "rgba(10,22,40,.88)", "rgba(0,208,156,.75)", 12);
  }

  /* ── 1분 예측 차트: 최근 몇 분을 10초봉으로 ── */
  const VL = { t0: 0, t1: 1, lo: 0, hi: 1, ready: false };
  let LVM = null;                                              // 차트 좌표 (목표선 끌기용)
  const atTxt = R => "출발 $" + R.A.toFixed(4), tgTxt = R => "목표 $" + R.T.toFixed(4) + " · ×" + R.m.toFixed(1);
  const BK = 10000, BKC = new Map();
  function bucket(b, tN) {                                     // 10초봉 [시가, 고가, 저가, 종가, 거래량]
    const s = b * BK, done = s + BK <= tN;
    if (done && BKC.has(b)) return BKC.get(b);
    const te = Math.min(s + BK, tN), o = priceAt(s); let hi = o, lo = o, c = o;
    for (let t = s + STEP; t <= te; t += STEP) { c = priceAt(t); if (c > hi) hi = c; if (c < lo) lo = c; }
    if (!done) { c = priceAt(tN); hi = Math.max(hi, c); lo = Math.min(lo, c); }
    const r = [o, hi, lo, c, (.3 + .5 * hu(b, 77) + Math.min(1, Math.abs(c - o) / .003)) * (done ? 1 : Math.max(.08, (tN - s) / BK))];
    if (done) { BKC.set(b, r); if (BKC.size > 600) BKC.delete(BKC.keys().next().value); }
    return r;
  }
  function drawLive(now) {
    const dpr = devicePixelRatio || 1, w = gc.clientWidth, h = gc.clientHeight;
    if (!w || !h) return;
    if (gc.width !== Math.round(w * dpr) || gc.height !== Math.round(h * dpr)) { gc.width = Math.round(w * dpr); gc.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const tN = Date.now(), narrow = w < 520, st = GM.state, done = st === "lres", R = st === "lwait" ? qs.cur : done ? QR : null, E = R ? (done ? R.E : R.t0 + R.dur) : 0;
    const LM = narrow ? 46 : 58, PW = w - LM, T = 40, B = 22, base = h - B;
    const f = (s, wt) => wt + " " + s + "px 'Pretendard Variable', Pretendard, system-ui, sans-serif";
    const RV = done && REV ? cyc(REV.k) : null, sM = REV && REV.part ? REV.part : 210, gp = gapOf(qs.pz, qs.dur);
    const gid = st === "lpick" || st === "lset" ? GD : st === "lwait" && R ? R.gd : null, G = gid ? guideFit(gid, cycK(st === "lwait" ? R.t0 : tN), tN) : null;
    // 보이는 시간 구간: 고를 때는 최근 몇 분 + 앞으로 n초, 기다릴 때·결과는 예측 시점 앞뒤
    let g0, g1;
    if (!R) { g1 = tN + qs.dur + (narrow ? 6000 : 9000); g0 = g1 - (narrow ? 4 : 5) * 60000 - qs.dur; }
    else { g1 = E + (narrow ? 8000 : 12000); g0 = R.t0 - (narrow ? 180000 : 240000); if (RV) g0 = Math.min(g0, RV.t0 - 10000); }
    const bA = Math.floor(g0 / BK), bZ = Math.floor(Math.min(tN, g1) / BK);
    let lo = Infinity, hi = -Infinity;
    for (let b = bA; b <= bZ; b++) { const c = bucket(b, tN); if (c[2] < lo) lo = c[2]; if (c[1] > hi) hi = c[1]; }
    if (R) { lo = Math.min(lo, R.A, R.T); hi = Math.max(hi, R.A, R.T); }
    else if (st === "lpick") { lo = Math.min(lo, tgtOf(LIVE.p, -1, gp)); hi = Math.max(hi, tgtOf(LIVE.p, 1, gp)); }
    if (G) for (const [, y] of G.tp.pts) { const v = G.L + G.a * y; lo = Math.min(lo, v); hi = Math.max(hi, v); }   // 대보는 패턴도 다 보이게
    if (RV) for (const [s, v] of RV.ap) if (s <= Math.max(sM, REV.part ? 0 : 270)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    const pd = Math.max(.0015, (hi - lo) * .16); lo -= pd; hi += pd;
    if (!VL.ready || reduce) Object.assign(VL, { t0: g0, t1: g1, lo, hi, ready: true });
    else { const e = .14, ev = QDRAG ? 0 : e; VL.t0 += (g0 - VL.t0) * e; VL.t1 += (g1 - VL.t1) * e; VL.lo += (lo - VL.lo) * ev; VL.hi += (hi - VL.hi) * ev; }   // 끄는 동안은 세로 눈금 고정
    const X = t => LM + (t - VL.t0) / (VL.t1 - VL.t0) * PW, Y = v => T + (base - T) * (1 - (v - VL.lo) / (VL.hi - VL.lo));
    LVM = { xN: X(tN), T, base };
    const cw = Math.max(1.5, Math.min(14, PW * BK / (VL.t1 - VL.t0) * .62));
    const rr = (x, y, ww, hh, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, ww, hh, r); else ctx.rect(x, y, ww, hh); };
    const pillW = (text, size) => { ctx.font = f(size, 700); return ctx.measureText(text).width + 14; };
    const pill = (x, y, text, fg, bg, bd, size = 11.5) => {
      const tw = pillW(text, size), th = size + 9;
      const x0 = Math.min(w - tw - 2, Math.max(LM, x - tw / 2)), y0 = Math.max(1, Math.min(h - th - 1, y - th / 2));
      rr(x0, y0, tw, th, th / 2); ctx.fillStyle = bg; ctx.fill(); if (bd) { ctx.strokeStyle = bd; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, x0 + tw / 2, y0 + th / 2 + .5);
    };
    const vline = (x, a) => { ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(255,255,255," + a + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(x) + .5, T - 22); ctx.lineTo(Math.round(x) + .5, base); ctx.stroke(); ctx.setLineDash([]); };

    // 가격 눈금
    const sp = niceStep(VL.hi - VL.lo), dec = sp < .001 ? 4 : 3;
    ctx.font = f(11, 500); ctx.textAlign = "left"; ctx.textBaseline = "middle";
    for (let v = Math.ceil(VL.lo / sp) * sp; v <= VL.hi; v += sp) {
      const y = Math.round(Y(v)) + .5;
      ctx.strokeStyle = "rgba(255,255,255,.06)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(LM, y); ctx.lineTo(w, y); ctx.stroke();
      ctx.fillStyle = "rgba(133,149,173,.85)"; ctx.fillText("$" + v.toFixed(dec), 0, y);
    }
    // 시각 눈금 (분 단위)
    ctx.textAlign = "center"; ctx.textBaseline = "bottom";
    const ts = PW * 60000 / (VL.t1 - VL.t0) < 64 ? 120000 : 60000;
    for (let t = Math.ceil(VL.t0 / ts) * ts; t <= VL.t1; t += ts) {
      const x = X(t), d = new Date(t);
      if (x > LM + 18 && x < w - 18) ctx.fillText(pad2(d.getHours()) + ":" + pad2(d.getMinutes()), x, h - 3);
    }
    // 앞으로 n초 (고를 때) / 남은 시간 (기다릴 때)
    const xN = X(tN), tpills = [];                              // 목표 이름표는 패턴 대보기 선 위에 맨 나중에 그림
    if (!R) {
      const xe = X(tN + qs.dur), g = ctx.createLinearGradient(xN, 0, w, 0);
      g.addColorStop(0, "rgba(0,208,156,.09)"); g.addColorStop(1, "rgba(0,208,156,.015)");
      ctx.fillStyle = g; ctx.fillRect(xN, T - 22, w - xN, base - T + 22);
      vline(xe, .3);
      // 지금 그려지는 패턴 구간 (5분마다 새 패턴)
      const cs = EPOCH + cycK(tN) * CYC, xs = Math.max(LM, X(cs)), sN = (tN - cs) / 1000;
      if (xN - xs > 1) {
        ctx.fillStyle = "rgba(255,200,61,.05)"; ctx.fillRect(xs, T - 22, xN - xs, base - T + 22);
        if (X(cs) > LM) { ctx.setLineDash([3, 4]); ctx.strokeStyle = "rgba(255,200,61,.4)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(Math.round(xs) + .5, T - 22); ctx.lineTo(Math.round(xs) + .5, base); ctx.stroke(); ctx.setLineDash([]); }
      }
      const cl = sN < 210 ? (narrow ? "패턴 " : "패턴 그리는 중 ") + mmss(sN * 1000) : sN < 270 ? "패턴 완성" : "다음 패턴 준비", lw = pillW(cl, 11);
      const lim = xe - pillW(durTxt(qs.dur) + " 뒤 · 00:00:00", 12) / 2 - 6, lx = Math.max(LM + 2, xs + 4);
      if (lx + lw <= lim) pill(lx + lw / 2, T - 12, cl, "#ffc83d", "rgba(10,22,40,.85)", "rgba(255,200,61,.5)", 11);
      else if (lim - lw >= LM + 2) pill(lim - lw / 2, T - 12, cl, "#ffc83d", "rgba(10,22,40,.85)", "rgba(255,200,61,.5)", 11);
      // 목표선 두 개: 위(오른다) · 아래(내린다). 끌어서 거리 조절
      const m = mulOf(qs.pz);
      if (st === "lpick") for (const d of [1, -1]) {
        const tv = tgtOf(LIVE.p, d, gp), y = Math.round(Y(tv)) + .5, rgb = d > 0 ? C_UP : C_DN;
        ctx.strokeStyle = "rgba(" + rgb + ",.9)"; ctx.lineWidth = QDRAG ? 2.2 : 1.5; ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(xN + 10, y); ctx.lineTo(w, y); ctx.stroke(); ctx.setLineDash([]);
        tpills.push([(xN + xe) / 2 + 6, y + (d > 0 ? -13 : 13), (d > 0 ? "▲ " : "▼ ") + (narrow ? "" : "$" + tv.toFixed(4) + " · ") + "×" + m.toFixed(1), "#04121f", "rgb(" + rgb + ")", null, 11]);
      }
      const yp = Y(LIVE.p), yd = Y(tgtOf(LIVE.p, -1, gp));
      if (st === "lpick" && !narrow && yd - yp > 64) { ctx.font = f(11.5, 600); ctx.fillStyle = "rgba(255,255,255,.5)"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("↕ 끌어서 변동성 조절", (xN + xe) / 2 + 6, (yp + yd) / 2 + 4); }
    } else {
      const xe = X(E), xs = Math.max(X(R.t0), Math.min(xe, xN));
      if (st === "lwait" && xe > xs + 2) {
        const g = ctx.createLinearGradient(xs, 0, xe, 0); g.addColorStop(0, "rgba(255,200,61,.11)"); g.addColorStop(1, "rgba(255,200,61,.03)");
        ctx.fillStyle = g; ctx.fillRect(xs, T - 22, xe - xs, base - T + 22);
        ctx.font = f(Math.round(Math.max(24, Math.min(88, (xe - xs) * .5))), 800); ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(Math.max(0, Math.ceil((E - tN) / 1000))), (xs + xe) / 2, (T + base) / 2);
      }
      vline(xe, .35);
    }

    ctx.save(); ctx.beginPath(); ctx.rect(LM, 0, w - LM, h); ctx.clip();
    // 거래량
    const band = Math.min(40, (base - T) * .14);
    for (let b = bA; b <= bZ; b++) {
      const c = bucket(b, tN), v = Math.min(1, c[4] / 1.8) * band;
      ctx.fillStyle = c[3] >= c[0] ? "rgba(0,208,156,.2)" : "rgba(111,151,255,.2)"; ctx.fillRect(X(b * BK + BK / 2) - cw / 2, base - v, cw, v);
    }
    // 예측가보다 맞히는 쪽(초록) / 빗나가는 쪽(파랑) 칠하기
    if (R && Math.min(tN, E) > R.t0) {
      const te = Math.min(tN, E), ya = Y(R.A), pa = new Path2D();
      pa.moveTo(X(R.t0), ya);
      for (let t = R.t0; t < te; t += 500) pa.lineTo(X(t), Y(priceAt(t)));
      pa.lineTo(X(te), Y(priceAt(te))); pa.lineTo(X(te), ya); pa.closePath();
      for (const above of [true, false]) {
        ctx.save(); ctx.beginPath(); ctx.rect(LM, above ? 0 : ya, w, above ? ya : h); ctx.clip();
        ctx.fillStyle = above === R.dir > 0 ? "rgba(0,208,156,.17)" : "rgba(111,151,255,.17)"; ctx.fill(pa); ctx.restore();
      }
    }
    // 10초봉
    const candle = (x, o, hi2, lo2, c, ring) => {
      const cc = c >= o ? "#00d09c" : "#6f97ff";
      ctx.strokeStyle = cc; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(Math.round(x) + .5, Y(hi2)); ctx.lineTo(Math.round(x) + .5, Y(lo2)); ctx.stroke();
      const yt = Y(Math.max(o, c)), yb = Y(Math.min(o, c));
      ctx.fillStyle = cc; ctx.fillRect(x - cw / 2, yt, cw, Math.max(1, yb - yt));
      if (ring) { ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.strokeRect(x - cw / 2 - 1.5, yt - 1.5, cw + 3, Math.max(1, yb - yt) + 3); }
    };
    const bN = Math.floor(tN / BK);
    for (let b = bA; b <= bZ; b++) { const c = bucket(b, tN); candle(X(b * BK + BK / 2), c[0], c[1], c[2], c[3], b === bN && !done); }
    // 패턴 대보기: 고른 패턴 모양을 지금 구간 시작가에 맞춰 겹쳐 그림 (고를 때·기다릴 때)
    const XG = s => X(G.t0 + s * 1000), YG = y => Y(G.L + G.a * y);
    if (G) {
      const tp = G.tp;
      ctx.setLineDash([4, 4]); ctx.strokeStyle = "rgba(255,200,61,.55)"; ctx.lineWidth = 1.2;
      for (const l of tp.lines) { ctx.beginPath(); ctx.moveTo(XG(l.s0), YG(l.y)); ctx.lineTo(XG(l.s1 != null ? l.s1 : 250), YG(l.y1 != null ? l.y1 : l.y)); ctx.stroke(); }
      ctx.setLineDash([7, 4]); ctx.strokeStyle = "rgba(255,200,61,.95)"; ctx.lineWidth = 2.2; ctx.beginPath();
      tp.pts.forEach(([s, y], i) => i ? ctx.lineTo(XG(s), YG(y)) : ctx.moveTo(XG(s), YG(y))); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#ffc83d"; for (const [s, y] of tp.pts) { ctx.beginPath(); ctx.arc(XG(s), YG(y), 2.8, 0, 7); ctx.fill(); }
      const ye = tp.pts[tp.pts.length - 1][1];                   // 완성 뒤 흔히 가는 쪽 (박스권은 양쪽 다)
      for (const d of tp.dir ? [tp.dir] : [1, -1]) {
        const x1 = XG(214), y1 = YG(ye), x2 = XG(262), y2 = YG(ye + d * .85), an = Math.atan2(y2 - y1, x2 - x1), rgb = d > 0 ? C_UP : C_DN;
        ctx.strokeStyle = ctx.fillStyle = "rgba(" + rgb + ",.85)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 8 * Math.cos(an - .45), y2 - 8 * Math.sin(an - .45)); ctx.lineTo(x2 - 8 * Math.cos(an + .45), y2 - 8 * Math.sin(an + .45)); ctx.closePath(); ctx.fill();
      }
    }
    // 결과: 그때 만들어지던 패턴 선
    const XS = s => X(RV.t0 + s * 1000);
    if (RV) {
      const P = RV.P, pts = RV.ap.filter(([s]) => s <= sM);
      if (!REV.part) {
        if (P.box) { const l0 = P.tp.lines[0], l1 = P.tp.lines[1]; ctx.fillStyle = "rgba(255,200,61,.07)"; ctx.fillRect(XS(10), Y(lvP(P, l0, 10)), XS(250) - XS(10), Y(lvP(P, l1, 10)) - Y(lvP(P, l0, 10))); }
        ctx.setLineDash([6, 4]); ctx.strokeStyle = "rgba(" + AMB + ",.9)"; ctx.lineWidth = 1.5;
        for (const l of P.tp.lines) { const s1 = l.s1 != null ? 214 : 250; ctx.beginPath(); ctx.moveTo(XS(l.s0), Y(lvP(P, l, l.s0))); ctx.lineTo(XS(s1), Y(lvP(P, l, s1))); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.6; ctx.beginPath();
      pts.forEach(([s, v], i) => i ? ctx.lineTo(XS(s), Y(v)) : ctx.moveTo(XS(s), Y(v))); ctx.stroke();
      for (const [s, v] of pts) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(XS(s), Y(v), 2.6, 0, 7); ctx.fill(); }
    }
    ctx.restore();

    // 출발·목표 이름표 자리: 겹치는 꼭짓점 이름은 반대쪽으로
    const eps = tpills.map(([x, y, t]) => { const hw = pillW(t, 11) / 2; return [x - hw - 3, x + hw + 3, y - 13, y + 13]; });
    if (R) {
      const ew2 = pillW(atTxt(R), 11), cx = X(R.t0) - 14 - ew2 / 2, cy = Math.round(Y(R.A)) + .5 + (R.dir > 0 ? 21 : -21); eps.push([cx - ew2 / 2 - 3, cx + ew2 / 2 + 3, cy - 13, cy + 13]);
      const tw2 = pillW(tgTxt(R), 11), tx = X(R.t0) - 12 - tw2 / 2, ty = Math.round(Y(R.T)) + .5 + (R.dir > 0 ? -13 : 13); eps.push([tx - tw2 / 2 - 3, tx + tw2 / 2 + 3, ty - 13, ty + 13]);
    }
    const vy = (t, x, y, d) => {
      const hw = pillW(t, 10.5) / 2, hit = yy => eps.find(ep => x + hw > ep[0] && x - hw < ep[1] && yy + 10 > ep[2] && yy - 10 < ep[3]);
      if (!hit(y + d)) return y + d; if (!hit(y - d)) return y - d;
      const ep = hit(y + d); return d > 0 ? ep[3] + 11 : ep[2] - 11;
    };
    if (RV) {                                                   // 패턴 이름표
      const P = RV.P, lab = (t, x, y, bd) => pill(x, y, t, "#ffc83d", "rgba(10,22,40,.85)", bd ? "rgba(255,200,61,.5)" : null, 10.5);
      if (!REV.part) {
        for (const l of P.tp.lines) {
          const lw = pillW(l.label, 10.5), above = /저항/.test(l.label) || (l.label === "넥라인" && P.tp.dir > 0);
          lab(l.label, Math.max(LM + 2, XS(l.s0)) + lw / 2 + 2, Y(lvP(P, l, l.s0)) + (above ? -13 : 13), true);
        }
        for (const [i, t, below] of P.tp.lab) { const x = XS(RV.ap[i][0]); lab(t, x, vy(t, x, Y(RV.ap[i][1]), below ? 15 : -15)); }
        if (P.fake) { const q = RV.ap.find(p => p[0] === 222), x = XS(222); lab("거짓 돌파", x, vy("거짓 돌파", x, Y(q[1]), P.shown > 0 ? -15 : 15), true); }
      }
      const nt = (REV.part ? "만드는 중 · " : "") + PAT[P.id].name, nw = pillW(nt, 12), nx = Math.max(LM + nw / 2 + 2, XS(0) + nw / 2), ew = pillW("결과 00:00:00", 12);
      pill(nx, Math.abs(nx - X(E)) < (nw + ew) / 2 + 6 ? T + 12 : T - 12, nt, "#04121f", "#ffc83d", null, 12);
    }
    if (G) {                                                    // 대보는 패턴 이름표
      const tp = G.tp, lab = (t, x, y, bd) => pill(x, y, t, "#ffc83d", "rgba(10,22,40,.85)", bd ? "rgba(255,200,61,.5)" : null, 10.5);
      const nt = "대보는 중 · " + PAT[gid].name, nw = pillW(nt, 11.5), nx = Math.max(LM + nw / 2 + 2, XG(0) + nw / 2);
      eps.push([nx - nw / 2 - 3, nx + nw / 2 + 3, T, T + 25]);   // 패턴 이름표에 가리는 꼭짓점 이름은 반대쪽으로
      for (const [i, t, below] of tp.lab) { const x = XG(tp.pts[i][0]); lab(t, x, vy(t, x, YG(tp.pts[i][1]), below ? 15 : -15)); }
      for (const l of tp.lines) { const lw = pillW(l.label, 10.5), above = /저항/.test(l.label) || (l.label === "넥라인" && tp.dir > 0), x = Math.max(LM + 2, XG(l.s0)) + lw / 2 + 2; lab(l.label, x, vy(l.label, x, YG(l.y), above ? -13 : 13), true); }
      pill(nx, T + 12, nt, "#04121f", "#ffc83d", null, 11.5);
    }
    for (const a of tpills) pill(...a);
    // 목표선 + 출발가 선 + ▲▼ 표시 + 결과 점
    if (R) {
      const ya = Math.round(Y(R.A)) + .5, x0 = X(R.t0), xe = X(E), dc = R.dir > 0 ? C_UP : C_DN, yt = Math.round(Y(R.T)) + .5;
      ctx.setLineDash([7, 4]); ctx.strokeStyle = "rgba(" + dc + ",.95)"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x0 - 12 - pillW(tgTxt(R), 11), yt); ctx.lineTo(xe, yt); ctx.stroke(); ctx.setLineDash([]);
      const tg = tgTxt(R); pill(x0 - 12 - pillW(tg, 11) / 2, yt + (R.dir > 0 ? -13 : 13), tg, "#04121f", "rgb(" + dc + ")", null, 11);
      ctx.setLineDash([5, 4]); ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x0, ya); ctx.lineTo(xe, ya); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgb(" + dc + ")"; ctx.beginPath(); ctx.arc(x0, ya, 9, 0, 7); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "#04121f"; ctx.beginPath();
      if (R.dir > 0) { ctx.moveTo(x0, ya - 4.5); ctx.lineTo(x0 + 4.5, ya + 3); ctx.lineTo(x0 - 4.5, ya + 3); } else { ctx.moveTo(x0, ya + 4.5); ctx.lineTo(x0 + 4.5, ya - 3); ctx.lineTo(x0 - 4.5, ya - 3); }
      ctx.closePath(); ctx.fill();
      const at = atTxt(R);
      pill(x0 - 14 - pillW(at, 11) / 2, ya + (R.dir > 0 ? 21 : -21), at, "#fff", "rgba(10,22,40,.88)", "rgba(255,255,255,.35)", 11);
      if (done) {
        const yb = Y(R.B), win = R.res === "win", rc = win ? C_UP : C_DN;
        if (win && !reduce) { const a = ((now / 900) % 1); ctx.strokeStyle = "rgba(" + rc + "," + (.6 * (1 - a)).toFixed(3) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(xe, yb, 8 + a * 18, 0, 7); ctx.stroke(); }
        ctx.fillStyle = "rgb(" + rc + ")"; ctx.beginPath(); ctx.arc(xe, yb, win ? 8 : 6.5, 0, 7); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
        const up = win ? R.dir > 0 : R.B >= R.A;
        pill(xe, yb + (up ? -24 : 24), win ? "터치! " + secTxt(R.hit - R.t0) : "못 닿음 · 목표의 " + Math.round(R.best * 100) + "%", "#04121f", "rgb(" + rc + ")", null, 11.5);
      }
      pill(xe, T - 12, (done ? (R.hit ? "터치 " : "마감 ") : "마감 ") + hms(new Date(E)), "#fff", "rgba(10,22,40,.88)", "rgba(255,200,61,.75)", 12);
    } else if (st === "lpick") pill(X(tN + qs.dur), T - 12, durTxt(qs.dur) + " 뒤 · " + hms(new Date(tN + qs.dur)), "#fff", "rgba(10,22,40,.88)", "rgba(0,208,156,.75)", 12);

    // 지금 가격 (고를 때·기다릴 때)
    if (!done) {
      const p = LIVE.p, hy = Y(p), rgb = LIVE.dir >= 0 ? C_UP : C_DN, col = a => "rgba(" + rgb + "," + a + ")";
      const fresh = reduce ? 0 : Math.max(0, 1 - (now - LIVE.last) / 700), tagW = 68;
      if (w - tagW - xN > 26) { ctx.setLineDash([2, 4]); ctx.strokeStyle = col(.5); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xN + 12, Math.round(hy) + .5); ctx.lineTo(w - tagW - 4, Math.round(hy) + .5); ctx.stroke(); ctx.setLineDash([]); }
      rr(w - tagW, hy - 11, tagW, 22, 6); ctx.fillStyle = col(1); ctx.fill();
      ctx.font = f(12, 700); ctx.fillStyle = "#04121f"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(p.toFixed(4), w - tagW / 2, hy + .5);
      LIVE.ripples = LIVE.ripples.filter(r => now - r.at < 1100);
      for (const r of LIVE.ripples) {
        const a = (now - r.at) / 1100, c = r.dir >= 0 ? C_UP : C_DN;
        ctx.strokeStyle = "rgba(" + c + "," + (.55 * (1 - a)).toFixed(3) + ")"; ctx.lineWidth = r.big ? 2.4 : 1.4;
        ctx.beginPath(); ctx.arc(xN, hy, 7 + a * (r.big ? 34 : 20), 0, 7); ctx.stroke();
      }
      ctx.fillStyle = col(.22); ctx.beginPath(); ctx.arc(xN, hy, reduce ? 13 : 12 + 3 * Math.sin(now / 260) + 5 * fresh, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(xN, hy, 5.5, 0, 7); ctx.fill();
    }
  }

  /* 예측 구간을 끌어서 목표가 조절 */
  const toPrice = y => MAP.lo + (1 - (y - MAP.T) / (MAP.h - MAP.T - MAP.B)) * (MAP.hi - MAP.lo);
  const canDrag = x => GM.state === "aim" && GM.pat && GM.pat.id !== "box" && MAP && x >= MAP.xf - 10;
  gc.addEventListener("pointerdown", e => {
    const r = gc.getBoundingClientRect(); if (!canDrag(e.clientX - r.left)) return;
    GM.drag = true; gc.setPointerCapture(e.pointerId); setT(toPrice(e.clientY - r.top));
  }, on);
  gc.addEventListener("pointermove", e => {
    const r = gc.getBoundingClientRect();
    if (GM.drag) setT(toPrice(e.clientY - r.top));
    else if (GM.state === "aim") gc.style.cursor = canDrag(e.clientX - r.left) ? "ns-resize" : "";
  }, on);
  const canDragQ = x => GM.state === "lpick" && LVM && x >= LVM.xN - 8;
  const dragQ = y => {                                       // 끄는 위치에 가장 가까운 변동성 단계로
    const v = VL.lo + (1 - (y - LVM.T) / (LVM.base - LVM.T)) * (VL.hi - VL.lo), g = Math.abs(v - LIVE.p);
    qs.pz = LVS.reduce((b, p) => Math.abs(gapOf(p, qs.dur) - g) < Math.abs(gapOf(b, qs.dur) - g) ? p : b); updGap();
  };
  gc.addEventListener("pointerdown", e => {
    const r = gc.getBoundingClientRect(); if (!canDragQ(e.clientX - r.left)) return;
    QDRAG = true; gc.setPointerCapture(e.pointerId); dragQ(e.clientY - r.top);
  }, on);
  gc.addEventListener("pointermove", e => {
    const r = gc.getBoundingClientRect();
    if (QDRAG) dragQ(e.clientY - r.top);
    else if (GM.state === "lpick") gc.style.cursor = canDragQ(e.clientX - r.left) ? "ns-resize" : "";
  }, on);
  const endDrag = () => { GM.drag = false; if (QDRAG) { QDRAG = false; saveQ(); } };
  gc.addEventListener("pointerup", endDrag, on); gc.addEventListener("pointercancel", endDrag, on);

  cta.onclick = startGame;
  $("ctaLive").onclick = () => startLive(false);

  // 접속하면 항상 맨 위에서 시작
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!location.hash) scrollTo(0, 0);
  setText($("date"), TODAY.getFullYear() + "." + pad2(TODAY.getMonth() + 1) + "." + pad2(TODAY.getDate()));
  $("glow").style.opacity = ".75";
  showPrice();

  function frame(now) {
    if (dead) return;
    const dt = Math.min(.25, (now - lastT) / 1000), tN = Date.now(); lastT = now;
    if (!document.hidden) { stepPrice(); stepGame(dt, now); }
    if (qs.cur && now - scanT > 90) {                              // 목표가에 닿거나 시간이 끝나면 바로 판정
      scanT = now; const sc = scanQ(qs.cur, tN), end = sc.hit || qs.cur.t0 + qs.cur.dur;
      if (sc.hit || tN >= end) { const was = GM.state === "lwait", late = tN - end > 3000; resolveQ(sc); if (was) showQres(late); }
      else if (GM.state === "lwait") updWait(tN, sc);
    }
    if (now - dispT > 110) { dispT = now; showPrice(); updPick(tN); updCta(tN); }   // 작은 자리는 빠르게 바뀜
    if (!reduce && stageOn && !document.hidden && now >= LIVE.nextTrade) trade(now);
    if (stageOn) { if (LST.has(GM.state)) drawLive(now); else drawGraph(now); }
    raf = requestAnimationFrame(frame);
  }
  // 예측해 두고 떠났다가 돌아오면: 끝났으면 결과부터, 아직이면 남은 시간부터 보여 줌
  let scanT = 0;
  if (qs.cur) { const sc = scanQ(qs.cur, Date.now()); if (sc.hit || Date.now() >= qs.cur.t0 + qs.cur.dur) resolveQ(sc); }
  if (qs.cur || qs.unseen) startLive(true);
  updCta(Date.now());
  raf = requestAnimationFrame(frame);

  return () => {
    dead = true; cancelAnimationFrame(raf); ac.abort(); observers.forEach(o => o.disconnect());
    clearTimeout(flashT); clearTimeout(toastT);
    if (window.__roller === roller) delete window.__roller;
    if ("scrollRestoration" in history) history.scrollRestoration = prevRestore;
  };
}

// 디자이너 원본(dashboard.html)의 <main> 안쪽 마크업 그대로: 첫 화면(FT 모의 시세·차트 게임).
// 스크립트(_ft/*.js)가 id로 찾아 직접 바꾸는 DOM이라 React가 다시 그리지 않게 문자열로 통째로 넣는다.
// 바꾼 곳: 빈 값 표시 '–' → '-' (화면 글에 – 를 쓰지 않는 사이트 규칙), 아래 '다른 자산과 비교' 섹션은 뺌
export const FT_MARKUP = String.raw`  <section class="stage" id="stage" aria-label="파운데이션 달란트 시세">
    <div class="stage-in" id="stageIn">
      <!-- 배경: 3D 코인 -->
      <div class="bg" aria-hidden="true">
        <div class="bg-grid"></div>
        <div class="bg-glow" id="glow"></div>
        <div class="bg-coin"><div class="coin-css">FT</div><canvas id="coin"></canvas></div>
      </div>

      <!-- 가격 + 실시간 체결 -->
      <div class="wrap s-top">
        <div>
          <h1 class="title">오늘의 파운데이션 달란트,<br> 과연 <em>앞으로 어떻게</em> 될까요?<span class="sub">차트로 <b>예측</b>해보세요</span></h1>
          <p class="eyebrow"><span class="live"><i></i>LIVE</span>FT 1개 시세</p>
          <div class="price-row">
            <div class="price" aria-hidden="true"><span class="cur">$</span><span class="roll" id="price"></span></div>
            <div class="meta"><span class="pill up num" id="pct">1년 +150.00%</span><span class="pill dim num" id="date"></span></div>
          </div>
          <p class="sr" id="priceSr"></p>
        </div>
        <div class="side">
          <div class="feed" aria-hidden="true">
            <div class="feed-h"><span class="fl">실시간 체결<small>모의</small></span><span>24h 거래량 <b class="num" id="vol"></b></span></div>
            <ol class="feed-l" id="feed"></ol>
          </div>
        </div>
      </div>

      <!-- 지난 1년 차트 + 예측 구간 -->
      <div class="wrap graph">
        <div class="plot">
          <canvas id="g" role="img" aria-label="FT 시세 차트: 1년 전 $1.00에서 오늘 $2.50까지 오른 흐름과 오른쪽의 비어 있는 예측 구간"></canvas>
          <div class="toast" id="toast" role="status"></div>
        </div>
        <div class="ctas" id="ctas">
          <button class="cta" id="ctaLive" type="button">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.2 2 4.5 13.4h6.1L9.4 22l8.9-11.6h-6.2z"/></svg>
            <span id="ctaLiveLabel">1분 예측 해보기</span>
            <svg class="arr" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>
          </button>
          <button class="cta2" id="cta" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/></svg>
            <span id="ctaLabel">과거 차트로 예상하기</span>
          </button>
        </div>
        <!-- 모의 차트분석: 패턴 고르기 → 목표가 → 14일 시뮬레이션 -->
        <div class="game" id="game" hidden>
          <button type="button" class="g-x" id="gExit" aria-label="차트분석 끝내기" title="끝내기 (Esc)">×</button>
          <div class="g-step" id="stPick">
            <div class="g-head">
              <div class="g-tt"><span class="g-stage" id="gStage"></span><b>어떤 패턴이 보이나요?</b><span id="gSub"></span></div>
              <div class="g-dots" id="gDots" role="group" aria-label="문제 고르기"></div>
              <div class="g-tabs" role="group" aria-label="예측 방법"><button type="button" data-mode="pattern" aria-pressed="true">패턴으로</button><button type="button" data-mode="simple" aria-pressed="false">간단하게</button></div>
            </div>
            <div class="g-cards" id="gCards"></div>
            <div class="g-simple" id="gSimple" hidden><button type="button" class="g-dir up" data-dir="up">▲ 오른다</button><button type="button" class="g-dir dn" data-dir="down">▼ 내린다</button></div>
          </div>
          <div class="g-step" id="stAim" hidden>
            <div class="g-info"><b id="aimName"></b><span id="aimDesc"></span></div>
            <div class="g-target"><span class="lb"><span id="tLb">목표가</span><small>14일 뒤</small></span><button type="button" id="tDn" aria-label="목표가 낮추기">−</button><b class="num" id="tVal"></b><em class="num" id="tPct"></em><button type="button" id="tUp" aria-label="목표가 올리기">+</button></div>
            <div class="g-acts"><button type="button" class="g-ghost" id="aimBack">다시 고르기</button><button type="button" class="g-go" id="aimGo">예측 확정</button></div>
          </div>
          <div class="g-step" id="stPlay" hidden>
            <div class="g-day"><b id="pDay">D+0</b><span>/ 14일</span></div>
            <div class="g-meter"><span>경로 일치도</span><div class="g-bar"><i id="pBar"></i></div><b id="pMatch">-</b></div>
            <button type="button" class="g-ghost" id="pSkip">결과 바로 보기</button>
          </div>
          <!-- 1분 예측 5판 도전: 고르기 → 기다리기 → 결과 → (5판마다) 결과 카드 -->
          <div class="g-step" id="stLive" hidden>
            <div class="g-head">
              <div class="g-tt"><span class="g-stage"><i class="g-mode live">⚡ 1분 예측</i>실시간 모의 시세 · 10초봉</span><b id="qQ">1분 안에 목표가에 닿을까요?</b><span id="qHint">변동성을 높게 잡을수록 목표가 멀어지고 배율이 커져요. 차트 오른쪽 목표선을 끌어도 돼요</span></div>
              <div class="q-rec" id="qRec"></div>
              <div class="g-tabs" id="qDur" role="group" aria-label="예측 시간"><button type="button" data-d="30000" aria-pressed="false">30초</button><button type="button" data-d="60000" aria-pressed="true">1분</button><button type="button" data-d="180000" aria-pressed="false">3분</button></div>
            </div>
            <div class="q-guide" id="qGuideBox">
              <div class="q-qh"><b>패턴 대보기</b><span>골라서 차트에 겹쳐 보세요</span></div>
              <div class="q-opts" id="qGuide" role="group" aria-label="차트에 대볼 패턴 (점수와는 상관없어요)"></div>
              <div class="q-clk"><span id="qClk"></span><div class="g-bar"><i id="qClkBar"></i></div></div>
            </div>
            <div class="q-row">
              <div class="g-tabs q-gap" id="qGap" role="group" aria-label="변동성 3단계"><span class="q-gl">변동성</span><button type="button" data-p="0.7" aria-pressed="false"><svg class="q-lv" viewBox="0 0 13 10" aria-hidden="true"><rect x="0.0" y="6" width="3.5" height="4" rx="1"/><rect x="4.5" y="3" width="3.5" height="7" rx="1" opacity=".3"/><rect x="9.0" y="0" width="3.5" height="10" rx="1" opacity=".3"/></svg>낮음 <em>×1.3</em></button><button type="button" data-p="0.4" aria-pressed="true"><svg class="q-lv" viewBox="0 0 13 10" aria-hidden="true"><rect x="0.0" y="6" width="3.5" height="4" rx="1"/><rect x="4.5" y="3" width="3.5" height="7" rx="1"/><rect x="9.0" y="0" width="3.5" height="10" rx="1" opacity=".3"/></svg>보통 <em>×2.3</em></button><button type="button" data-p="0.2" aria-pressed="false"><svg class="q-lv" viewBox="0 0 13 10" aria-hidden="true"><rect x="0.0" y="6" width="3.5" height="4" rx="1"/><rect x="4.5" y="3" width="3.5" height="7" rx="1"/><rect x="9.0" y="0" width="3.5" height="10" rx="1"/></svg>높음 <em>×4.5</em></button></div>
              <button type="button" class="g-dir up" data-q="1">▲ 오른다<small id="qTU"></small></button>
              <button type="button" class="g-dir dn" data-q="-1">▼ 내린다<small id="qTD"></small></button>
              <button type="button" class="q-link" id="qPast">과거 차트로 패턴 연습하기</button>
            </div>
          </div>
          <div class="g-step" id="stWait" hidden>
            <div class="q-call"><span class="q-tag up" id="wTag"></span><span>출발 <b class="num" id="wA"></b><em class="q-qz" id="wGd"></em></span></div>
            <div class="q-clock"><b class="num" id="wLeft">1:00</b><span>남음</span><div class="g-bar"><i id="wBar"></i></div></div>
            <div class="q-now"><span>지금 <b class="num" id="wNow"></b> <em class="num" id="wChg"></em></span><span class="q-st" id="wSt"></span></div>
            <div class="q-gauge"><span>출발</span><div class="q-gbar" role="presentation"><i id="wGauge"></i><s id="wBest" title="가장 가까이 간 곳"></s></div><span>목표</span><b class="num" id="wGap"></b></div>
            <p class="q-tip">목표가에 닿는 순간 바로 끝나요 · 다른 탭에 다녀오거나 페이지를 닫았다 열어도 결과는 그대로예요</p>
          </div>
          <div class="g-step" id="stQres" hidden>
            <div class="q-ava"><img id="qAva" alt="" width="60" height="60"></div>
            <div class="q-head" aria-live="polite"><p class="q-grade" id="qGrade"></p><p class="q-msg" id="qMsg"></p></div>
            <p class="r-ans" id="qAns"></p>
            <div class="q-foot"><div class="q-rec" id="qRec2"></div><div class="g-acts"><button type="button" class="g-ghost" id="qToPast">과거 차트로 연습</button><button type="button" class="g-go" id="qAgain">다음 판</button></div></div>
          </div>
          <div class="g-step" id="stSet" hidden>
            <div class="s-score" aria-live="polite"><span>5판 결과 <i class="s-new" id="sNew"></i></span><b class="num" id="sPts">0점</b><em class="s-title" id="sTitle"></em></div>
            <ol class="s-rows" id="sRows" aria-label="판별 결과"></ol>
            <div class="g-acts"><button type="button" class="g-ghost" id="sShare">결과 공유하기</button><button type="button" class="g-go" id="sAgain">새 5판 시작</button></div>
            <div class="s-foot"><p class="s-stat" id="sStat"></p><button type="button" class="q-link" id="sToPast">과거 차트로 패턴 연습하기</button></div>
          </div>
          <p class="g-note" id="gNote">모의 게임이에요 · 실제 시세 예측이나 투자 조언이 아닙니다</p>
        </div>
        <div class="result" id="result" hidden aria-live="polite">
          <div class="r-card" id="rCard">
            <div class="r-burst" id="rBurst" aria-hidden="true"></div>
            <div class="r-ava"><img id="rAva" alt="" width="92" height="92"></div>
            <p class="r-grade" id="rGrade"></p>
            <p class="r-msg" id="rMsg"></p>
            <p class="r-ans" id="rAns"></p>
            <div class="r-row"><span class="r-score"><b id="rScore">0</b>점</span><span class="r-streak" id="rStreak"></span></div>
            <ul class="r-checks" id="rChecks"></ul>
            <p class="r-stats" id="rStats"></p>
            <div class="r-acts"><button type="button" class="g-go" id="rNext">다음 문제 →</button><button type="button" class="g-ghost" id="rAgain">다시 풀기</button><button type="button" class="g-ghost" id="rDone">전체 차트</button></div>
          </div>
        </div>
      </div>
    </div>
  </section>`

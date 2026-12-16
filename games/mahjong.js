(function(){
  /**
   * MiniExp MOD: Riichi Mahjong Lite
   * A streamlined single-hand riichi mahjong experience with simple AI opponents.
   * Focuses on closed-hand play (no calls except ron) while covering core rules,
   * riichi/tsumo/ron handling, yaku evaluation (riichi / tsumo / tanyao / pinfu / yakuhai),
   * scoring, dora, riichi sticks, and round progression.
   */
  function create(root, awardXp, opts){
    const difficulty = (opts && opts.difficulty) || 'NORMAL';
    const difficulties = ['EASY','NORMAL','HARD'];
    const diffIdx = Math.max(0, difficulties.indexOf(difficulty));

    const localization = (opts && opts.localization) || (typeof window !== 'undefined' && typeof window.createMiniGameLocalization === 'function'
      ? window.createMiniGameLocalization({ id: 'riichi_mahjong' })
      : null);
    const text = (key, fallback, params) => {
      if (localization && typeof localization.t === 'function') {
        return localization.t(key, fallback, params);
      }
      if (typeof fallback === 'function') return fallback();
      return fallback ?? '';
    };
    const formatNumber = (value, options) => {
      if (localization && typeof localization.formatNumber === 'function') {
        return localization.formatNumber(value, options);
      }
      if (typeof Intl !== 'undefined' && typeof Intl.NumberFormat === 'function') {
        try {
          return new Intl.NumberFormat(undefined, options).format(value);
        } catch {}
      }
      if (value && typeof value.toLocaleString === 'function') {
        return value.toLocaleString();
      }
      return String(value ?? '');
    };
    let detachLocale = null;

    // --- Tile definitions ---------------------------------------------------
    const SUITS = ['m','p','s']; // manzu, pinzu, souzu
    const HONORS = ['E','S','W','N','P','F','C']; // East, South, West, North, Haku, Hatsu, Chun
    const TILE_ORDER = [];
    const TILE_TO_INDEX = {};

    const SUIT_LABELS = { m: 'Man', p: 'Pin', s: 'Sou' };
    const HONOR_LABELS = { E: 'East', S: 'South', W: 'West', N: 'North', P: 'White', F: 'Green', C: 'Red' };

    const pushYaku = (list, key, fallback) => { list.push(text(`yaku.${key}`, fallback)); };
    const pushFuReason = (list, key, fallback) => { list.push(text(`fuReasons.${key}`, fallback)); };

    function pushTile(base){
      const idx = TILE_ORDER.length;
      TILE_ORDER.push(base);
      TILE_TO_INDEX[base] = idx;
    }

    SUITS.forEach((suit, suitIdx)=>{
      for(let num=1; num<=9; num++){
        const base = suit + num;
        pushTile(base);
      }
    });
    HONORS.forEach((honor, idx)=>{
      pushTile('z' + (idx+1));
    });

    function baseOf(tileCode){
      return tileCode.split('-')[0];
    }

    function createWall(){
      const wall = [];
      TILE_ORDER.forEach(base => {
        for(let i=0;i<4;i++){
          wall.push(`${base}-${i}`);
        }
      });
      for(let i=wall.length-1;i>0;i--){
        const j = (Math.random()*(i+1))|0;
        const t = wall[i]; wall[i] = wall[j]; wall[j] = t;
      }
      return wall;
    }

    function cloneCounts(counts){
      return counts.slice();
    }

    function toCounts(tileList){
      const counts = new Array(TILE_ORDER.length).fill(0);
      tileList.forEach(code => {
        const base = baseOf(code);
        const idx = TILE_TO_INDEX[base];
        counts[idx]++;
      });
      return counts;
    }

    function sortHand(hand){
      return hand.sort((a,b)=>{
        const idxA = TILE_TO_INDEX[baseOf(a)];
        const idxB = TILE_TO_INDEX[baseOf(b)];
        if (idxA === idxB) return a.localeCompare(b);
        return idxA - idxB;
      });
    }

    // --- Hand analysis ------------------------------------------------------
    function isSuitTileIndex(idx){
      return idx < 9 * 3; // first 27 indices are suits
    }

    function tileNumber(idx){
      if (!isSuitTileIndex(idx)) return null;
      return (idx % 9) + 1;
    }

    function suitForIndex(idx){
      if (!isSuitTileIndex(idx)) return null;
      return SUITS[Math.floor(idx / 9)];
    }

    function tryStandardHand(counts){
      const patterns = [];
      function removeMelds(working, melds){
        let first = -1;
        for(let i=0;i<working.length;i++){
          if (working[i] > 0){ first = i; break; }
        }
        if (first === -1){
          patterns.push({ melds: melds.map(m => ({...m})) });
          return true;
        }
        let found = false;
        if (working[first] >= 3){
          working[first] -= 3;
          melds.push({ type: 'pon', index: first });
          if (removeMelds(working, melds)) found = true;
          melds.pop();
          working[first] += 3;
        }
        if (isSuitTileIndex(first)){
          const suit = suitForIndex(first);
          const num = tileNumber(first);
          if (num <= 7){
            const i2 = first + 1;
            const i3 = first + 2;
            if (suitForIndex(i2) === suit && suitForIndex(i3) === suit && working[i2] > 0 && working[i3] > 0){
              working[first]--; working[i2]--; working[i3]--;
              melds.push({ type: 'chi', index: first });
              if (removeMelds(working, melds)) found = true;
              melds.pop();
              working[first]++; working[i2]++; working[i3]++;
            }
          }
        }
        return found;
      }

      for(let i=0;i<counts.length;i++){
        if (counts[i] >= 2){
          const working = cloneCounts(counts);
          working[i] -= 2;
          const melds = [];
          if (removeMelds(working, melds)){
            patterns.push({ pair: i, melds, type: 'standard' });
          }
        }
      }
      return patterns;
    }

    function isChiitoitsu(counts){
      let pairs = 0;
      for(let i=0;i<counts.length;i++){
        if (counts[i] === 2) pairs++;
        else if (counts[i] !== 0) return false;
      }
      return pairs === 7;
    }

    function analyzeWinningHand(tileList){
      if (tileList.length !== 14) return null;
      const counts = toCounts(tileList);
      const totalTiles = counts.reduce((a,b)=>a+b,0);
      if (totalTiles !== 14) return null;

      if (isChiitoitsu(counts)){
        return { type: 'chiitoitsu', pairList: counts.map((c,idx)=>c===2?idx:null).filter(v=>v!==null) };
      }

      const patterns = tryStandardHand(counts);
      if (patterns.length > 0){
        return patterns[0];
      }
      return null;
    }

    function listWaitTiles(hand){
      if (hand.length !== 13) return [];
      const waits = [];
      const counts = toCounts(hand);
      for(let idx=0; idx<counts.length; idx++){
        if (counts[idx] >= 4) continue;
        counts[idx]++;
        const expanded = [];
        counts.forEach((c,i)=>{ for(let t=0;t<c;t++) expanded.push(TILE_ORDER[i]); });
        if (analyzeWinningHand(expanded.map((base, occurrenceIdx)=>`${base}-${occurrenceIdx}`))){
          waits.push(idx);
        }
        counts[idx]--;
      }
      return waits;
    }

    function hasTerminalOrHonor(idx){
      if (!isSuitTileIndex(idx)) return true;
      const num = tileNumber(idx);
      return num === 1 || num === 9;
    }

    function isTanyao(handIndices){
      return handIndices.every(idx => !hasTerminalOrHonor(idx));
    }

    function countYakuhai(melds, seatWindIdx, roundWindIdx){
      let count = 0;
      melds.forEach(m => {
        if (m.type !== 'pon') return;
        const idx = m.index;
        if (!isSuitTileIndex(idx)){
          const honorPos = idx - 27;
          if (honorPos === seatWindIdx || honorPos === roundWindIdx || honorPos >= 4){
            count++;
          }
        }
      });
      return count;
    }

    function isPinfu(pattern, pairIdx, seatWindIdx, roundWindIdx){
      if (!pattern || pattern.type !== 'standard') return false;
      if (!pattern.melds.every(m=>m.type === 'chi')) return false;
      if (!isSuitTileIndex(pairIdx)){
        const honor = pairIdx - 27;
        if (honor === seatWindIdx || honor === roundWindIdx || honor >= 4) return false;
      } else {
        const num = tileNumber(pairIdx);
        if (num === 1 || num === 9) return false;
      }
      return true;
    }

    function evaluateHand(tileCodes, optsEval){
      const { riichi, tsumo, seatWindIdx, roundWindIdx, doraTiles } = optsEval;
      const analysis = analyzeWinningHand(tileCodes);
      if (!analysis) return null;

      let han = 0;
      const yaku = [];
      const indices = tileCodes.map(c => TILE_TO_INDEX[baseOf(c)]);

      if (analysis.type === 'chiitoitsu'){
        han += 2;
        pushYaku(yaku, 'chiitoitsu', 'Chiitoitsu');
        if (riichi){ han += 1; pushYaku(yaku, 'riichi', 'Riichi'); }
        if (tsumo){ han += 1; pushYaku(yaku, 'menzenTsumo', 'Menzen Tsumo'); }
        if (isTanyao(indices)) { han += 1; pushYaku(yaku, 'tanyao', 'Tanyao'); }
        // Dora count
        const doraCount = countDora(indices, doraTiles);
        for(let i=0;i<doraCount;i++){ han += 1; pushYaku(yaku, 'dora', 'Dora'); }
        const fu = 25; // chiitoitsu fixed
        const points = calculatePoints(han, fu, optsEval.isDealer);
        return { han, fu, yaku, points, type: analysis.type };
      }

      const melds = analysis.melds;
      const pairIdx = analysis.pair;
      const yakuhaiCount = countYakuhai(melds, seatWindIdx, roundWindIdx);
      if (yakuhaiCount > 0){
        han += yakuhaiCount;
        for(let i=0;i<yakuhaiCount;i++){ pushYaku(yaku, 'yakuhai', 'Yakuhai'); }
      }
      if (riichi){ han += 1; pushYaku(yaku, 'riichi', 'Riichi'); }
      if (tsumo){ han += 1; pushYaku(yaku, 'menzenTsumo', 'Menzen Tsumo'); }
      if (isTanyao(indices)) { han += 1; pushYaku(yaku, 'tanyao', 'Tanyao'); }
      if (isPinfu(analysis, pairIdx, seatWindIdx, roundWindIdx)){
        han += 1; pushYaku(yaku, 'pinfu', 'Pinfu');
      }
      if (han === 0) return null; // Dora does not count as a yaku.
      const doraCount = countDora(indices, doraTiles);
      if (doraCount > 0){
        for(let i=0;i<doraCount;i++){ han += 1; pushYaku(yaku, 'dora', 'Dora'); }
      }

      let fu = 20;
      let fuReason = [];
      if (!tsumo){
        fu += 10; pushFuReason(fuReason, 'closedRon', 'Closed ron +10');
      }
      if (tsumo && !yaku.includes(text('yaku.pinfu', 'Pinfu'))){
        fu += 2; pushFuReason(fuReason, 'selfDraw', 'Tsumo +2');
      }
      if (!isSuitTileIndex(pairIdx)){
        const honor = pairIdx - 27;
        if (honor === seatWindIdx){ fu += 2; pushFuReason(fuReason, 'seatWindPair', 'Seat wind pair +2'); }
        if (honor === roundWindIdx){ fu += 2; pushFuReason(fuReason, 'roundWindPair', 'Round wind pair +2'); }
        if (honor >= 4){ fu += 2; pushFuReason(fuReason, 'dragonPair', 'Dragon pair +2'); }
      }
      melds.forEach(m => {
        const idx = m.index;
        const closed = true;
        if (m.type === 'pon'){
          if (isSuitTileIndex(idx)){
            const num = tileNumber(idx);
            if (num === 1 || num === 9){
              fu += closed ? 8 : 4;
              pushFuReason(fuReason, 'terminalKan', 'Terminal/edge triplet +8');
            } else {
              fu += closed ? 4 : 2;
              pushFuReason(fuReason, 'middleTriplet', 'Simple triplet +4');
            }
          } else {
            fu += closed ? 8 : 4;
            pushFuReason(fuReason, 'honorTriplet', 'Honor triplet +8');
          }
        }
      });
      fu = Math.max(20, fu);
      fu = Math.ceil(fu / 10) * 10;
      if (fu === 20 && !tsumo){ fu = 30; }

      const points = calculatePoints(han, fu, optsEval.isDealer);
      return { han, fu, yaku, points, fuReason, type: 'standard' };
    }

    function countDora(indices, doraTiles){
      if (!doraTiles || doraTiles.length === 0) return 0;
      const counts = new Map();
      indices.forEach(idx => {
        counts.set(idx, (counts.get(idx) || 0) + 1);
      });
      let dora = 0;
      doraTiles.forEach(doraIdx => {
        dora += counts.get(doraIdx) || 0;
      });
      return dora;
    }

    function calculatePoints(han, fu, isDealer){
      let basePoints;
      let limit = null;
      if (han >= 13){ basePoints = 8000; limit = text('result.limits.yakuman', '役満'); }
      else if (han >= 11){ basePoints = 6000; limit = text('result.limits.sanbaiman', '三倍満'); }
      else if (han >= 8){ basePoints = 4000; limit = text('result.limits.baiman', '倍満'); }
      else if (han >= 6){ basePoints = 3000; limit = text('result.limits.haneman', '跳満'); }
      else if (han >= 5){ basePoints = 2000; limit = text('result.limits.mangan', '満貫'); }
      else {
        basePoints = fu * Math.pow(2, 2 + han);
        if (basePoints > 2000){
          basePoints = 2000;
          limit = text('result.limits.mangan', '満貫');
        }
      }

      function roundToHundred(value){
        return Math.ceil(value / 100) * 100;
      }

      const ron = roundToHundred(basePoints * (isDealer ? 6 : 4));
      const tsumoDealer = roundToHundred(basePoints * 2);
      const tsumoNonDealer = {
        dealer: roundToHundred(basePoints * 2),
        other: roundToHundred(basePoints)
      };
      return { basePoints, limit, ron, tsumoDealer, tsumoNonDealer };
    }

    function describePoints(result, isDealer, tsumo){
      if (!result) return '';
      const points = result.points;
      if (tsumo){
        if (isDealer){
          return text('result.tsumoDealer', () => `Tsumo ${formatNumber(points.tsumoDealer)} all`, { value: formatNumber(points.tsumoDealer) });
        }
        return text('result.tsumoNonDealer', () => `Tsumo dealer ${formatNumber(points.tsumoNonDealer.dealer)} / non-dealer ${formatNumber(points.tsumoNonDealer.other)}`, {
          dealer: formatNumber(points.tsumoNonDealer.dealer),
          other: formatNumber(points.tsumoNonDealer.other)
        });
      }
      return text('result.ron', () => `Ron ${formatNumber(points.ron)}`, { value: formatNumber(points.ron) });
    }

    // --- Game state ---------------------------------------------------------
    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '12px';
    container.style.padding = '16px';
    container.style.boxSizing = 'border-box';
    container.style.color = '#e2e8f0';
    container.style.background = 'linear-gradient(180deg,#0f172a,#111827)';
    container.style.borderRadius = '18px';
    container.style.boxShadow = '0 16px 36px rgba(15,23,42,0.6)';
    container.style.fontFamily = "'Noto Sans JP', 'Segoe UI', system-ui, sans-serif";
    root.appendChild(container);

    const header = document.createElement('div');
    header.style.display = 'flex';
    header.style.flexDirection = 'column';
    header.style.gap = '6px';
    const title = document.createElement('div');
    title.textContent = 'Riichi Mahjong Lite';
    title.style.fontSize = '24px';
    title.style.fontWeight = '700';
    const subtitle = document.createElement('div');
    subtitle.textContent = 'Play a single-hand riichi mahjong round with riichi/tsumo/ron scoring.';
    subtitle.style.opacity = '0.8';
    subtitle.style.fontSize = '14px';
    header.appendChild(title);
    header.appendChild(subtitle);
    container.appendChild(header);

    const infoBar = document.createElement('div');
    infoBar.style.display = 'grid';
    infoBar.style.gridTemplateColumns = 'repeat(auto-fit,minmax(160px,1fr))';
    infoBar.style.gap = '8px';
    container.appendChild(infoBar);

    const infoLabels = [];
    function createInfo(labelKey, fallback){
      const wrap = document.createElement('div');
      wrap.style.background = 'rgba(15,23,42,0.7)';
      wrap.style.border = '1px solid rgba(148,163,184,0.3)';
      wrap.style.borderRadius = '10px';
      wrap.style.padding = '8px 12px';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.gap = '4px';
      const lbl = document.createElement('div');
      lbl.textContent = text(labelKey, fallback);
      lbl.style.fontSize = '12px';
      lbl.style.opacity = '0.65';
      const value = document.createElement('div');
      value.style.fontSize = '16px';
      value.style.fontWeight = '600';
      value.style.fontVariantNumeric = 'tabular-nums';
      wrap.appendChild(lbl);
      wrap.appendChild(value);
      infoBar.appendChild(wrap);
      infoLabels.push({ el: lbl, key: labelKey, fallback });
      return value;
    }

    const infoRound = createInfo('info.roundLabel', 'Round');
    const infoDealer = createInfo('info.dealerLabel', 'Dealer');
    const infoDora = createInfo('info.doraLabel', 'Dora');
    const infoRemaining = createInfo('info.remainingLabel', 'Tiles left');
    const infoRiichiSticks = createInfo('info.riichiSticksLabel', 'Riichi sticks');

    const scoreBoard = document.createElement('div');
    scoreBoard.style.display = 'grid';
    scoreBoard.style.gridTemplateColumns = 'repeat(auto-fit,minmax(180px,1fr))';
    scoreBoard.style.gap = '8px';
    container.appendChild(scoreBoard);

    const playerPanels = [];
    function createPlayerPanel(){
      const panel = document.createElement('div');
      panel.style.background = 'rgba(15,23,42,0.6)';
      panel.style.border = '1px solid rgba(148,163,184,0.25)';
      panel.style.borderRadius = '12px';
      panel.style.padding = '10px 12px';
      panel.style.display = 'flex';
      panel.style.flexDirection = 'column';
      panel.style.gap = '4px';
      const nameEl = document.createElement('div');
      const nameLabel = document.createElement('span');
      nameLabel.textContent = '';
      nameEl.appendChild(nameLabel);
      nameEl.style.fontWeight = '600';
      nameEl.style.display = 'flex';
      nameEl.style.alignItems = 'center';
      nameEl.style.justifyContent = 'space-between';
      const statusEl = document.createElement('span');
      statusEl.style.fontSize = '12px';
      statusEl.style.opacity = '0.75';
      statusEl.textContent = '';
      nameEl.appendChild(statusEl);
      const scoreEl = document.createElement('div');
      scoreEl.style.fontSize = '20px';
      scoreEl.style.fontVariantNumeric = 'tabular-nums';
      const waitsEl = document.createElement('div');
      waitsEl.style.fontSize = '12px';
      waitsEl.style.opacity = '0.7';
      const discardsEl = document.createElement('div');
      discardsEl.style.display = 'flex';
      discardsEl.style.flexWrap = 'wrap';
      discardsEl.style.gap = '4px';
      discardsEl.style.fontSize = '12px';
      panel.appendChild(nameEl);
      panel.appendChild(scoreEl);
      panel.appendChild(waitsEl);
      panel.appendChild(discardsEl);
      scoreBoard.appendChild(panel);
      playerPanels.push({ panel, nameEl, nameLabel, statusEl, scoreEl, discardsEl, waitsEl });
    }

    for (let i = 0; i < 4; i++) {
      createPlayerPanel();
    }

    const tableArea = document.createElement('div');
    tableArea.style.background = 'radial-gradient(circle at center, rgba(30,64,175,0.35), rgba(15,23,42,0.85))';
    tableArea.style.border = '1px solid rgba(96,165,250,0.25)';
    tableArea.style.borderRadius = '18px';
    tableArea.style.padding = '18px';
    tableArea.style.display = 'flex';
    tableArea.style.flexDirection = 'column';
    tableArea.style.gap = '12px';
    container.appendChild(tableArea);

    const opponentRow = document.createElement('div');
    opponentRow.style.display = 'flex';
    opponentRow.style.justifyContent = 'space-between';
    opponentRow.style.gap = '16px';
    tableArea.appendChild(opponentRow);

    const opponentHands = [];
    const opponentHeaders = [];
    const opponentWinds = ['S','W','N'];
    opponentWinds.forEach((wind) => {
      const opp = document.createElement('div');
      opp.style.flex = '1';
      opp.style.background = 'rgba(15,23,42,0.6)';
      opp.style.borderRadius = '12px';
      opp.style.padding = '8px 10px';
      opp.style.display = 'flex';
      opp.style.flexDirection = 'column';
      opp.style.gap = '6px';
      const headerOpp = document.createElement('div');
      headerOpp.style.fontSize = '13px';
      headerOpp.style.opacity = '0.75';
      const seat = seatName(wind);
      headerOpp.textContent = text('panels.aiHand', `AI ${seat} Hand`, { seat });
      const tileRow = document.createElement('div');
      tileRow.style.display = 'flex';
      tileRow.style.gap = '6px';
      tileRow.style.justifyContent = 'center';
      opp.appendChild(headerOpp);
      opp.appendChild(tileRow);
      opponentRow.appendChild(opp);
      opponentHeaders.push({ el: headerOpp, wind });
      opponentHands.push(tileRow);
    });

    const centerInfo = document.createElement('div');
    centerInfo.style.alignSelf = 'center';
    centerInfo.style.background = 'rgba(15,23,42,0.8)';
    centerInfo.style.padding = '12px 16px';
    centerInfo.style.borderRadius = '12px';
    centerInfo.style.border = '1px solid rgba(148,163,184,0.3)';
    centerInfo.style.display = 'flex';
    centerInfo.style.flexDirection = 'column';
    centerInfo.style.gap = '6px';
    const doraDisplay = document.createElement('div');
    doraDisplay.style.fontSize = '18px';
    doraDisplay.style.fontWeight = '600';
    const potDisplay = document.createElement('div');
    potDisplay.style.fontSize = '13px';
    potDisplay.style.opacity = '0.75';
    centerInfo.appendChild(doraDisplay);
    centerInfo.appendChild(potDisplay);
    tableArea.appendChild(centerInfo);

    const playerHandSection = document.createElement('div');
    playerHandSection.style.display = 'flex';
    playerHandSection.style.flexDirection = 'column';
    playerHandSection.style.gap = '10px';
    tableArea.appendChild(playerHandSection);

    const playerHandRow = document.createElement('div');
    playerHandRow.style.display = 'flex';
    playerHandRow.style.flexWrap = 'wrap';
    playerHandRow.style.justifyContent = 'center';
    playerHandRow.style.gap = '8px';
    playerHandSection.appendChild(playerHandRow);

    const actionRow = document.createElement('div');
    actionRow.style.display = 'flex';
    actionRow.style.flexWrap = 'wrap';
    actionRow.style.gap = '8px';
    actionRow.style.justifyContent = 'center';
    playerHandSection.appendChild(actionRow);

    const actionButtons = [];
    function createButton(labelKey, fallback){
      const btn = document.createElement('button');
      btn.textContent = text(labelKey, fallback);
      btn.style.padding = '8px 14px';
      btn.style.borderRadius = '999px';
      btn.style.border = '1px solid rgba(96,165,250,0.5)';
      btn.style.background = 'rgba(37,99,235,0.15)';
      btn.style.color = '#bfdbfe';
      btn.style.cursor = 'pointer';
      btn.style.fontSize = '14px';
      btn.style.transition = 'all 0.15s ease';
      btn.addEventListener('mouseenter', ()=>{ btn.style.background = 'rgba(59,130,246,0.3)'; });
      btn.addEventListener('mouseleave', ()=>{ btn.style.background = 'rgba(37,99,235,0.15)'; });
      actionButtons.push({ el: btn, key: labelKey, fallback });
      return btn;
    }

    const btnTsumo = createButton('buttons.tsumo', 'Tsumo');
    const btnRon = createButton('buttons.ron', 'Ron');
    const btnRiichi = createButton('buttons.riichi', 'Riichi');
    const btnCancel = createButton('buttons.cancel', 'Cancel');
    actionRow.append(btnTsumo, btnRon, btnRiichi, btnCancel);

    const logArea = document.createElement('div');
    logArea.style.background = 'rgba(15,23,42,0.55)';
    logArea.style.border = '1px solid rgba(148,163,184,0.25)';
    logArea.style.borderRadius = '12px';
    logArea.style.padding = '10px 12px';
    logArea.style.height = '180px';
    logArea.style.overflowY = 'auto';
    logArea.style.fontSize = '13px';
    logArea.style.lineHeight = '1.5';
    container.appendChild(logArea);

    function log(message){
      const div = document.createElement('div');
      div.textContent = message;
      logArea.appendChild(div);
      logArea.scrollTop = logArea.scrollHeight;
      logBuffer.push(message);
      if (logBuffer.length > 200) logBuffer.shift();
    }

    const logBuffer = [];

    function logLocalized(key, fallback, params){
      log(text(key, fallback, params));
    }

    // --- Players ------------------------------------------------------------
    const seatWinds = ['E','S','W','N'];
    function seatWindIndex(playerIdx){
      const wind = seatWinds[playerIdx];
      return ['E','S','W','N'].indexOf(wind);
    }
    const roundWindIdx = 0; // East round only

    const playerConfigs = [
      { id: 'player', seat: 'E', nameKey: 'players.youWithSeat', nameFallback: 'You ({seat})' },
      { id: 'ai_s', seat: 'S', nameKey: 'players.aiWithSeat', nameFallback: 'AI {seat}' },
      { id: 'ai_w', seat: 'W', nameKey: 'players.aiWithSeat', nameFallback: 'AI {seat}' },
      { id: 'ai_n', seat: 'N', nameKey: 'players.aiWithSeat', nameFallback: 'AI {seat}' }
    ];
    const players = playerConfigs.map((cfg) => ({
      id: cfg.id,
      seat: cfg.seat,
      nameKey: cfg.nameKey,
      nameFallback: cfg.nameFallback,
      name: '',
      hand: [],
      discards: [],
      score: 25000,
      riichi: false,
      furiten: false,
      waitCache: [],
      lastDraw: null,
      autoRiichi: false
    }));
    let dealerIndex = 0;

    let wall = [];
    let doraIndicators = [];
    let doraTiles = [];
    let currentTurn = 0;
    let phase = 'idle';
    let running = false;
    let started = false;
    let timer = null;
    let pending = null;

    function schedule(fn, delay){
      clearTimeout(timer);
      pending = { fn, delay };
      armPending();
    }

    function armPending(){
      if (!running || !pending || timer !== null) return;
      timer = setTimeout(() => {
        timer = null;
        const task = pending;
        pending = null;
        if (running && task) task.fn();
      }, pending.delay);
    }

    function clearActions(){
      for (const button of [btnTsumo, btnRon, btnRiichi, btnCancel]){
        button.disabled = true;
        button.onclick = null;
      }
    }
    let riichiSticks = 0;
    let roundNumber = 1;
    let roundEnded = false;
    let forcedDiscardIndex = null;

    function seatName(wind){
      const fallback = HONOR_LABELS[wind] || wind;
      return text(`seats.${wind}`, fallback, { seat: fallback, wind });
    }

    function tileDisplay(base){
      if (!base) return '';
      if (base.startsWith('z')){
        const idx = Math.max(0, Math.min(HONORS.length - 1, Number(base.slice(1)) - 1));
        const honor = HONORS[idx] || '';
        const fallback = HONOR_LABELS[honor] || honor || base;
        return text(`tiles.honors.${honor}`, fallback, { name: fallback, honor });
      }
      const suit = base[0];
      const rank = Number(base.slice(1));
      const fallbackSuit = SUIT_LABELS[suit] || suit;
      const suitName = text(`tiles.suitNames.${suit}`, fallbackSuit, { suit: fallbackSuit, code: suit });
      const fallback = `${rank} ${suitName}`;
      return text(`tiles.suits.${suit}`, fallback, { rank, suit: suitName, code: suit });
    }

    function renderOpponentHands(){
      for(let i=1;i<4;i++){
        const player = players[i];
        const row = opponentHands[i-1];
        row.innerHTML = '';
        const tileCount = player.hand.length;
        for(let j=0;j<tileCount;j++){
          const tile = document.createElement('div');
          tile.textContent = '🀫';
          tile.style.fontSize = '20px';
          tile.style.opacity = '0.8';
          row.appendChild(tile);
        }
      }
    }

    function renderDiscards(){
      players.forEach((player, idx)=>{
        const panel = playerPanels[idx];
        panel.discardsEl.innerHTML = '';
        player.discards.forEach(code => {
          const div = document.createElement('span');
          div.textContent = tileDisplay(baseOf(code));
          div.style.background = 'rgba(51,65,85,0.6)';
          div.style.padding = '2px 6px';
          div.style.borderRadius = '6px';
          panel.discardsEl.appendChild(div);
        });
        if (idx === 0){
          const waits = player.waitCache;
          if (waits && waits.length){
            const waitSeparator = text('hud.waitsSeparator', ' ');
            const waitTiles = waits.map(wIdx => tileDisplay(TILE_ORDER[wIdx]));
            const tilesText = waitTiles.join(waitSeparator);
            panel.waitsEl.textContent = text('hud.waits', () => `Waits: ${tilesText}`, { tiles: tilesText, separator: waitSeparator, items: waitTiles });
          } else {
            panel.waitsEl.textContent = '';
          }
        } else {
          panel.waitsEl.textContent = '';
        }
      });
    }

    function renderScores(){
      const tagSeparator = text('hud.tags.separator', ' / ');
      players.forEach((player, idx)=>{
        const panel = playerPanels[idx];
        panel.scoreEl.textContent = text('hud.scoreValue', () => `${formatNumber(player.score)} pts`, { value: formatNumber(player.score) });
        const tags = [];
        if (idx === dealerIndex) tags.push(text('hud.tags.dealer', 'Dealer'));
        if (player.riichi) tags.push(text('hud.tags.riichi', 'Riichi'));
        panel.statusEl.textContent = tags.join(tagSeparator);
      });
      const roundSeat = seatName('E');
      infoRound.textContent = text('info.roundValue', () => `${roundSeat} ${roundNumber}`, { seat: roundSeat, round: roundNumber });
      infoDealer.textContent = `${players[dealerIndex].name}`;
      const doraText = doraTiles.map(idx => tileDisplay(TILE_ORDER[idx])).join(' ');
      infoDora.textContent = doraText;
      infoRemaining.textContent = formatNumber(wall.length);
      infoRiichiSticks.textContent = formatNumber(riichiSticks);
      const doraLine = doraText || text('info.none', 'None');
      doraDisplay.textContent = text('info.doraLine', () => `Dora: ${doraLine}`, { tiles: doraLine });
      const sticksPoints = riichiSticks * 1000;
      potDisplay.textContent = text('info.potLine', () => `Sticks: ${formatNumber(sticksPoints)} / Tiles left: ${formatNumber(wall.length)}`, {
        sticks: formatNumber(sticksPoints),
        tiles: formatNumber(wall.length)
      });
    }

    function renderPlayerHand(){
      playerHandRow.innerHTML = '';
      const player = players[0];
      const sorted = sortHand(player.hand.slice());
      player.hand = sorted;
      sorted.forEach((code, handIdx)=>{
        const base = baseOf(code);
        const btn = document.createElement('button');
        btn.textContent = tileDisplay(base);
        btn.style.padding = '10px 14px';
        btn.style.fontSize = '16px';
        btn.style.borderRadius = '10px';
        btn.style.border = '1px solid rgba(148,163,184,0.4)';
        btn.style.background = 'rgba(30,41,59,0.6)';
        btn.style.color = '#f8fafc';
        btn.style.cursor = 'pointer';
        btn.style.transition = 'all 0.15s ease';
        if (forcedDiscardIndex !== null && base !== forcedDiscardIndex){
          btn.disabled = true;
          btn.style.opacity = '0.6';
        }
        btn.addEventListener('mouseenter', ()=>{ if(!btn.disabled) btn.style.background = 'rgba(59,130,246,0.35)'; });
        btn.addEventListener('mouseleave', ()=>{ btn.style.background = 'rgba(30,41,59,0.6)'; });
        btn.addEventListener('click', ()=>{
          if (!running || phase !== 'player_discard') return;
          performPlayerDiscard(code);
        });
        playerHandRow.appendChild(btn);
      });
    }

    function updatePlayerNames(){
      players.forEach((player, idx) => {
        const seat = seatName(player.seat);
        const nameText = text(player.nameKey, player.nameFallback, { seat });
        player.name = nameText;
        const panel = playerPanels[idx];
        if (panel && panel.nameLabel) {
          panel.nameLabel.textContent = nameText;
        }
      });
    }

    function applyLocalization(){
      title.textContent = text('title', 'Riichi Mahjong Lite');
      subtitle.textContent = text('subtitle', 'Play a single-hand riichi mahjong round against three AI opponents with riichi/tsumo/ron support.');
      infoLabels.forEach(({ el, key, fallback }) => {
        el.textContent = text(key, fallback);
      });
      actionButtons.forEach(({ el, key, fallback }) => {
        el.textContent = text(key, fallback);
      });
      opponentHeaders.forEach(({ el, wind }) => {
        const seat = seatName(wind);
        el.textContent = text('panels.aiHand', `AI ${seat} Hand`, { seat });
      });
      updatePlayerNames();
    }

    function updateUI(){
      renderOpponentHands();
      renderPlayerHand();
      renderScores();
      renderDiscards();
    }

    if (localization && typeof localization.onChange === 'function') {
      detachLocale = localization.onChange(() => {
        try {
          applyLocalization();
          updateUI();
        } catch {}
      });
    }

    function resetRound(){
      players.forEach(p => {
        p.hand = [];
        p.discards = [];
        p.riichi = false;
        p.furiten = false;
        p.waitCache = [];
        p.lastDraw = null;
        p.autoRiichi = false;
      });
      wall = createWall();
      doraIndicators = [wall.pop()];
      doraTiles = doraIndicators.map(ind => TILE_TO_INDEX[nextDora(baseOf(ind))]);
      clearActions();
      forcedDiscardIndex = null;
      dealTiles();
      currentTurn = dealerIndex;
      phase = 'draw';
      roundEnded = false;
      const roundSeat = seatName('E');
      logLocalized('log.roundStart', () => `--- ${roundSeat} ${roundNumber} Dealer: ${players[dealerIndex].name} ---`, {
        seat: roundSeat,
        round: roundNumber,
        dealer: players[dealerIndex].name
      });
      const indicatorTile = tileDisplay(baseOf(doraIndicators[0]));
      const doraTile = tileDisplay(TILE_ORDER[doraTiles[0]]);
      logLocalized('log.doraIndicator', () => `Dora indicator: ${indicatorTile} → Dora ${doraTile}`, {
        indicator: indicatorTile,
        dora: doraTile
      });
      updateUI();
      if (currentTurn === 0){
        evaluatePlayerState(); // The dealer already has the first draw.
      } else {
        schedule(aiTurn, 600);
      }
    }

    function dealTiles(){
      for(let r=0;r<3;r++){
        for(let p=0;p<4;p++){
          for(let c=0;c<4;c++){
            players[(dealerIndex + p) % 4].hand.push(wall.pop());
          }
        }
      }
      for(let p=0;p<4;p++){
        players[(dealerIndex + p) % 4].hand.push(wall.pop());
      }
      const firstDraw = wall.pop();
      players[dealerIndex].hand.push(firstDraw);
      players[dealerIndex].lastDraw = firstDraw;
      players.forEach(p => sortHand(p.hand));
    }

    function nextDora(base){
      const idx = TILE_TO_INDEX[base];
      if (isSuitTileIndex(idx)){
        const suit = suitForIndex(idx);
        const num = tileNumber(idx);
        const nextNum = num === 9 ? 1 : num + 1;
        return suit + nextNum;
      }
      const honorCycle = idx < 31 ? ['z1','z2','z3','z4'] : ['z5','z6','z7'];
      const pos = honorCycle.indexOf(base);
      return honorCycle[(pos + 1) % honorCycle.length];
    }

    function schedulePlayerDraw(){
      phase = 'player_draw';
      schedule(() => {
        if (drawTileFor(0)) evaluatePlayerState();
      }, 300);
    }

    function drawTileFor(idx){
      if (wall.length === 0){
        endInDraw('exhaustive');
        return;
      }
      const tile = wall.pop();
      players[idx].hand.push(tile);
      players[idx].lastDraw = tile;
      if (!players[idx].riichi) players[idx].furiten = false;
      sortHand(players[idx].hand);
      infoRemaining.textContent = formatNumber(wall.length);
      if (idx === 0){
        const drawnTile = tileDisplay(baseOf(tile));
        logLocalized('log.draw', () => `Draw: ${drawnTile}`, { tile: drawnTile });
      }
      return tile;
    }

    function evaluatePlayerState(){
      clearActions();
      const player = players[0];
      const tiles = player.hand.slice();
      const result = evaluateHand(tiles, {
        riichi: player.riichi,
        tsumo: true,
        seatWindIdx: seatWindIndex(0),
        roundWindIdx,
        doraTiles,
        isDealer: dealerIndex === 0
      });
      btnTsumo.disabled = !result;
      btnTsumo.onclick = ()=>{
        if (!running || phase !== 'player_discard' || !result) return;
        handleWin(0, null, result, true);
      };

      const baseHand = player.hand.slice();
      if (player.lastDraw){
        const removeIdx = baseHand.indexOf(player.lastDraw);
        if (removeIdx !== -1){
          baseHand.splice(removeIdx, 1);
        }
      }
      const waits = listWaitTiles(baseHand);
      player.waitCache = waits;
      renderDiscards();

      const canRiichi = !player.riichi && player.score >= 1000 && waits.length > 0;
      btnRiichi.disabled = !(canRiichi);
      btnRiichi.onclick = ()=>{
        if (!running || phase !== 'player_discard' || player.riichi) return;
        if (waits.length === 0) return;
        if (player.score < 1000){
          logLocalized('log.riichiInsufficient', 'Not enough points to declare riichi');
          return;
        }
        player.riichi = true;
        player.autoRiichi = true;
        player.score -= 1000;
        riichiSticks += 1;
        forcedDiscardIndex = baseOf(player.lastDraw);
        logLocalized('log.riichiDeclaration', 'Riichi declared! Placed a 1000-point stick.');
        awardXp(25, { type: 'riichi', reason: text('rewards.riichiDeclaration', 'Riichi declaration') });
        updateUI();
        phase = 'player_discard';
      };

      forcedDiscardIndex = player.riichi ? baseOf(player.lastDraw) : null;
      btnRon.disabled = true;
      btnCancel.disabled = true;
      renderPlayerHand();
      phase = 'player_discard';
    }

    function performPlayerDiscard(tileCode){
      const player = players[0];
      const idx = player.hand.indexOf(tileCode);
      if (idx === -1) return;
      clearActions();
      const [removed] = player.hand.splice(idx,1);
      player.discards.push(removed);
      const discarded = tileDisplay(baseOf(removed));
      logLocalized('log.discardPlayer', () => `Discard: ${discarded}`, { tile: discarded });
      renderPlayerHand();
      renderDiscards();
      phase = 'after_player_discard';
      forcedDiscardIndex = null;
      checkRonOnDiscard(0, removed);
    }

    function checkRonOnDiscard(discarderIdx, tileCode){
      const base = baseOf(tileCode);
      function checkNext(offset){
        for (; offset < players.length; offset++){
          const idx = (discarderIdx + offset) % players.length;
          const player = players[idx];
          if (player.furiten) continue;
          const result = evaluateHand([...player.hand, tileCode], {
            riichi: player.riichi,
            tsumo: false,
            seatWindIdx: seatWindIndex(idx),
            roundWindIdx,
            doraTiles,
            isDealer: dealerIndex === idx
          });
          if (!result) continue;
          const waits = listWaitTiles(player.hand);
          if (player.discards.some(tile => waits.includes(TILE_TO_INDEX[baseOf(tile)]))) continue;

          const claim = () => {
            const tileName = tileDisplay(base);
            logLocalized('log.ronWin', () => `${player.name} won by ron with ${tileName}!`, { player: player.name, tile: tileName });
            handleWin(idx, discarderIdx, result, false);
          };
          if (idx !== 0){ claim(); return; }
          const resumeAt = offset + 1;
          phase = 'player_ron';
          btnRon.disabled = false;
          btnCancel.disabled = false;
          btnRon.onclick = () => {
            if (!running || phase !== 'player_ron') return;
            claim();
          };
          btnCancel.onclick = () => {
            if (!running || phase !== 'player_ron') return;
            phase = 'draw';
            clearActions();
            player.furiten = true;
            checkNext(resumeAt);
          };
          return;
        }
        advanceTurn();
      }
      checkNext(1);
    }

    function handleWin(winnerIdx, discarderIdx, result, tsumo){
      if (roundEnded) return;
      roundEnded = true;
      phase = 'round_end';
      clearActions();
      const winner = players[winnerIdx];
      const description = describePoints(result, winnerIdx === dealerIndex, tsumo);
      logLocalized('log.handWin', () => `${winner.name} wins! ${result.han} han ${result.fu} fu ${description}`, {
        player: winner.name,
        han: result.han,
        fu: result.fu,
        description,
        limit: result.points.limit
      });
      const yakuSeparator = text('log.yakuSeparator', ' / ');
      const yakuLine = result.yaku.join(yakuSeparator);
      logLocalized('log.yaku', () => `Yaku: ${yakuLine}`, { list: yakuLine, separator: yakuSeparator, items: result.yaku });
      const basePoints = result.points;
      if (tsumo){
        if (winnerIdx === dealerIndex){
          players.forEach((p, idx)=>{
            if (idx === winnerIdx) return;
            const pay = basePoints.tsumoDealer;
            p.score -= pay;
            winner.score += pay;
          });
        } else {
          players.forEach((p, idx)=>{
            if (idx === winnerIdx) return;
            if (idx === dealerIndex){
              const pay = basePoints.tsumoNonDealer.dealer;
              p.score -= pay;
              winner.score += pay;
            } else {
              const pay = basePoints.tsumoNonDealer.other;
              p.score -= pay;
              winner.score += pay;
            }
          });
        }
      } else {
        const loser = players[discarderIdx];
        const pay = basePoints.ron;
        loser.score -= pay;
        winner.score += pay;
      }
      if (riichiSticks > 0){
        const bonus = riichiSticks * 1000;
        winner.score += bonus;
        logLocalized('log.riichiBonus', () => `Collected ${riichiSticks} riichi sticks (+${formatNumber(bonus)})`, {
          sticks: formatNumber(riichiSticks),
          bonus: formatNumber(bonus)
        });
        riichiSticks = 0;
      }
      renderScores();
      if (winnerIdx === 0){
        awardXp(tsumo ? 400 : 200, tsumo
          ? { type: 'tsumo', reason: text('rewards.tsumoWin', 'Tsumo win') }
          : { type: 'ron', reason: text('rewards.ronWin', 'Ron win') });
      }
      schedule(endGame, 2000);
    }

    function endInDraw(reason){
      if (roundEnded) return;
      const reasonText = text(`log.drawReason.${reason}`, reason === 'exhaustive' ? 'Exhaustive draw' : reason);
      logLocalized('log.drawRound', () => `Draw (${reasonText})`, { reason: reasonText });
      phase = 'round_end';
      roundEnded = true;
      clearActions();
      const tenpaiPlayers = players.filter((p, idx)=>{
        const waits = listWaitTiles(p.hand.slice());
        if (waits.length > 0){
          p.waitCache = waits;
          return true;
        }
        return false;
      });
      if (tenpaiPlayers.length > 0){
        const list = tenpaiPlayers.map(p=>p.name).join(', ');
        logLocalized('log.tenpaiList', () => `Tenpai: ${list}`, { list });
      } else {
        logLocalized('log.allNoten', 'All players in noten');
      }
      const tenpaiCount = tenpaiPlayers.length;
      const notenCount = 4 - tenpaiCount;
      if (tenpaiCount > 0 && notenCount > 0){
        const notenPenalty = Math.floor(3000 / notenCount);
        const tenpaiReward = Math.floor(3000 / tenpaiCount);
        players.forEach(p => {
          if (p.waitCache && p.waitCache.length){
            p.score += tenpaiReward;
          } else {
            p.score -= notenPenalty;
          }
        });
        logLocalized('log.tenpaiSplit', 'Distributed noten payments');
      }
      renderScores();
      schedule(endGame, 2000);
    }

    function endGame(){
      running = false;
      phase = 'idle';
      const standings = players.map(p=>({ name: p.name, score: p.score })).sort((a,b)=>b.score-a.score);
      const summarySeparator = text('log.summarySeparator', ' / ');
      const summaryItems = standings.map(s=>`${s.name} ${formatNumber(s.score)}`);
      const summary = summaryItems.join(summarySeparator);
      logLocalized('log.finalResult', () => `Final result: ${summary}`, { list: summary, separator: summarySeparator, items: summaryItems });
      awardXp(Math.max(50, Math.floor(players[0].score / 120)), { type: 'end', reason: text('rewards.matchComplete', 'Match complete') });
    }

    function advanceTurn(){
      currentTurn = (currentTurn + 1) % 4;
      if (currentTurn === 0){
        schedulePlayerDraw();
      } else {
        phase = 'draw';
        schedule(aiTurn, 600);
      }
    }

    function aiTurn(){
      if (!running || phase !== 'draw' || roundEnded || currentTurn === 0) return;
      const player = players[currentTurn];
      if (!drawTileFor(currentTurn)) return;
      const tiles = player.hand.slice();
      const result = evaluateHand(tiles, {
        riichi: player.riichi,
        tsumo: true,
        seatWindIdx: seatWindIndex(currentTurn),
        roundWindIdx,
        doraTiles,
        isDealer: dealerIndex === currentTurn
      });
      if (result){
        logLocalized('log.tsumoWin', () => `${player.name} won by tsumo!`, { player: player.name });
        handleWin(currentTurn, null, result, true);
        return;
      }
      if (!player.riichi){
        const waits = listWaitTiles(player.hand.filter(tile => tile !== player.lastDraw));
        if (waits.length > 0 && player.score >= 1000){
          const willRiichi = diffIdx >= 1 ? Math.random() < (0.25 + diffIdx * 0.15) : false;
          if (willRiichi){
            player.riichi = true;
            player.autoRiichi = true;
            player.score -= 1000;
            riichiSticks += 1;
            logLocalized('log.aiRiichi', () => `${player.name} declared riichi!`, { player: player.name });
          }
        }
      }
      let discard = null;
      if (player.riichi){
        discard = player.lastDraw;
      } else {
        discard = chooseAiDiscard(player);
      }
      const idx = player.hand.indexOf(discard);
      player.hand.splice(idx,1);
      player.discards.push(discard);
      const discarded = tileDisplay(baseOf(discard));
      logLocalized('log.discardOther', () => `${player.name} discarded ${discarded}`, { player: player.name, tile: discarded });
      renderDiscards();
      checkRonOnDiscard(currentTurn, discard);
    }

    function chooseAiDiscard(player){
      const hand = player.hand.slice();
      const counts = toCounts(hand);
      const tiles = hand.map(code => ({ code, idx: TILE_TO_INDEX[baseOf(code)] }));
      let worstTile = tiles[0];
      let worstScore = Infinity;
      tiles.forEach(tile => {
        const idx = tile.idx;
        counts[idx]--;
        const score = evaluateTileValue(counts);
        if (score < worstScore){
          worstScore = score;
          worstTile = tile;
        }
        counts[idx]++;
      });
      return worstTile.code;
    }

    function evaluateTileValue(counts){
      let value = 0;
      for(let i=0;i<counts.length;i++){
        const c = counts[i];
        if (c === 0) continue;
        value += c * c * 2;
        if (isSuitTileIndex(i)){
          const num = tileNumber(i);
          if (num > 1) value += counts[i-1] || 0;
          if (num < 9) value += counts[i+1] || 0;
          if (num > 2) value += (counts[i-2] || 0) * 0.5;
          if (num < 8) value += (counts[i+2] || 0) * 0.5;
        } else {
          value += c * 3;
        }
      }
      return value;
    }

    function start(){
      if (running || (started && phase === 'idle')) return;
      running = true;
      if (!started){
        started = true;
        resetRound();
      } else {
        armPending();
      }
    }

    function stop(){
      running = false;
      clearTimeout(timer);
      timer = null;
    }

    function destroy(){
      stop();
      pending = null;
      clearActions();
      try { root.removeChild(container); } catch{}
      try { detachLocale && detachLocale(); } catch{}
    }

    function getScore(){
      return Math.max(0, players[0].score - 25000);
    }

    applyLocalization();
    updateUI();

    return { start, stop, destroy, getScore };
  }

  window.registerMiniGame({
    id: 'riichi_mahjong',
    name: 'Riichi Mahjong Lite', nameKey: 'selection.miniexp.games.riichi_mahjong.name',
    description: 'Streamlined one-hand riichi mahjong against three AI opponents with riichi/tsumo/ron scoring.', descriptionKey: 'selection.miniexp.games.riichi_mahjong.description', categoryIds: ['board'],
    category: 'Board',
    create
  });
})();

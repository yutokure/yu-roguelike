(function(){
  const SIZE = 9;
  const EMPTY = 0;
  const BLACK = 1; // player
  const WHITE = -1; // ai
  const GRID_COLOR = '#4b5563';
  const BOARD_COLOR = '#f1c232';
  const STAR_POINTS = [
    [2,2],[6,2],[2,6],[6,6],[4,4]
  ];
  const KOMI = 6.5;
  const XP_WIN = { EASY: 90, NORMAL: 180, HARD: 320 };
  const CAPTURE_MULT = { EASY: 2, NORMAL: 2.5, HARD: 3 };
  const FALLBACK_MESSAGES = {
    '.buttons.pass': { ja: 'パス', en: 'Pass' },
    '.buttons.resign': { ja: '投了', en: 'Resign' },
    '.info.intro': { ja: '9路盤の囲碁 — あなたが先手（黒）', en: 'Go 9×9 — You play first (Black)' },
    '.hud.turn.player': { ja: 'あなたの番（黒）', en: 'Your turn (Black)' },
    '.hud.turn.ai': { ja: 'AIの番（白）', en: 'AI turn (White)' },
    '.hud.status': {
      ja: (params = {}) => {
        const turn = params.turn ?? '';
        const black = params.blackCaptures ?? 0;
        const white = params.whiteCaptures ?? 0;
        const komi = params.komi ?? '';
        return `${turn} | 黒の捕獲: ${black} | 白の捕獲: ${white} (コミ+${komi})`;
      },
      en: (params = {}) => {
        const turn = params.turn ?? '';
        const black = params.blackCaptures ?? 0;
        const white = params.whiteCaptures ?? 0;
        const komi = params.komi ?? '';
        return `${turn} | Black captures: ${black} | White captures: ${white} (komi+${komi})`;
      }
    },
    '.result.win': { ja: 'あなたの勝ち！', en: 'You win!' },
    '.result.loss': { ja: 'AIの勝ち…', en: 'AI wins…' },
    '.result.draw': { ja: '持碁（引き分け）', en: 'Jigo (Draw)' },
    '.result.summary': {
      ja: (params = {}) => {
        const result = params.result ?? '';
        const black = params.blackScore ?? 0;
        const white = params.whiteScore ?? 0;
        return `${result} | 黒 ${black} - 白 ${white}`;
      },
      en: (params = {}) => {
        const result = params.result ?? '';
        const black = params.blackScore ?? 0;
        const white = params.whiteScore ?? 0;
        return `${result} | Black ${black} - White ${white}`;
      }
    },
    '.actors.ai': { ja: 'AI', en: 'AI' },
    '.actors.player': { ja: 'あなた', en: 'You' },
    '.hud.passNotice': {
      ja: (params = {}) => {
        const actor = params.actor ?? '';
        const count = params.count ?? 0;
        return `${actor}がパスしました（${count}連続）`;
      },
      en: (params = {}) => {
        const actor = params.actor ?? '';
        const count = params.count ?? 0;
        return `${actor} passed (${count} in a row)`;
      }
    },
    '.hud.aiThinking': { ja: 'AIが思考中…', en: 'AI is thinking…' },
    '.messages.koViolation': { ja: 'その手はコウにより打てません。', en: 'That move violates the ko rule.' }
  };

  function create(root, awardXp, opts){
    const difficulty = (opts && opts.difficulty) || 'NORMAL';

    const localization = (opts && opts.localization) || (typeof window !== 'undefined' && typeof window.createMiniGameLocalization === 'function'
      ? window.createMiniGameLocalization({ id: 'go' })
      : null);
    const getLocale = () => {
      try {
        if (localization && typeof localization.getLocale === 'function') {
          const value = localization.getLocale();
          if (value) return String(value).toLowerCase();
        }
      } catch {}
      if (typeof navigator !== 'undefined' && navigator.language) {
        return String(navigator.language || '').toLowerCase();
      }
      return 'ja';
    };

    const resolveFallback = (key, fallback) => {
      const entry = FALLBACK_MESSAGES[key];
      if (!entry) return fallback;
      const locale = getLocale();
      const candidates = [locale, locale.split('-')[0], 'ja', 'en', 'default'];
      for (const candidate of candidates){
        if (!candidate) continue;
        const value = entry[candidate];
        if (value != null) return value;
      }
      return fallback;
    };

    const text = (key, fallback, params) => {
      const resolvedFallback = resolveFallback(key, fallback);
      if (localization && typeof localization.t === 'function') {
        return localization.t(key, resolvedFallback, params);
      }
      if (typeof resolvedFallback === 'function') return resolvedFallback(params || {});
      if (typeof fallback === 'function') return fallback(params || {});
      return resolvedFallback ?? (fallback ?? '');
    };
    const detachLocale = localization && typeof localization.onChange === 'function'
      ? localization.onChange(() => { try { refreshLocalization(); } catch {} })
      : null;

    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.alignItems = 'center';
    container.style.gap = '8px';
    container.style.padding = '8px';

    const infoCard = document.createElement('div');
    infoCard.style.display = 'flex';
    infoCard.style.justifyContent = 'center';
    infoCard.style.alignItems = 'center';
    infoCard.style.padding = '10px 18px';
    infoCard.style.borderRadius = '12px';
    infoCard.style.background = 'rgba(15,23,42,0.9)';
    infoCard.style.border = '1px solid rgba(148,163,184,0.4)';
    infoCard.style.width = '100%';
    infoCard.style.maxWidth = '420px';
    infoCard.style.boxShadow = '0 10px 24px rgba(15,23,42,0.35)';

    const info = document.createElement('div');
    info.style.color = '#f8fafc';
    info.style.fontSize = '16px';
    info.style.textAlign = 'center';
    infoCard.appendChild(info);

    container.appendChild(infoCard);

    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 480;
    canvas.style.background = BOARD_COLOR;
    canvas.style.borderRadius = '10px';
    canvas.style.boxShadow = '0 6px 14px rgba(0,0,0,0.35)';
    canvas.style.touchAction = 'manipulation';
    container.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const buttons = document.createElement('div');
    buttons.style.display = 'flex';
    buttons.style.gap = '12px';

    const passBtn = document.createElement('button');
    passBtn.textContent = text('.buttons.pass', 'Pass');
    passBtn.style.padding = '6px 18px';
    passBtn.style.borderRadius = '999px';
    passBtn.style.border = 'none';
    passBtn.style.background = '#1d4ed8';
    passBtn.style.color = '#f8fafc';
    passBtn.style.cursor = 'pointer';
    passBtn.style.fontSize = '15px';

    const resignBtn = document.createElement('button');
    resignBtn.textContent = text('.buttons.resign', 'Resign');
    resignBtn.style.padding = '6px 18px';
    resignBtn.style.borderRadius = '999px';
    resignBtn.style.border = 'none';
    resignBtn.style.background = '#b91c1c';
    resignBtn.style.color = '#f8fafc';
    resignBtn.style.cursor = 'pointer';
    resignBtn.style.fontSize = '15px';

    buttons.appendChild(passBtn);
    buttons.appendChild(resignBtn);
    container.appendChild(buttons);

    root.appendChild(container);

    let board = Array.from({length: SIZE}, () => Array(SIZE).fill(EMPTY));
    let running = false;
    let ended = false;
    let turn = BLACK;
    let hover = null;
    let lastMove = null; // {x,y,color}
    let consecutivePasses = 0;
    let blackCaptures = 0;
    let whiteCaptures = 0;
    let thinking = false;
    let history = new Set([boardHash(board)]);
    let currentInfoSpec = null;

    updateInfo({ key: '.info.intro', fallback: 'Go 9×9 — You play first (Black)' });

    function inBounds(x,y){ return x>=0 && x<SIZE && y>=0 && y<SIZE; }
    const neighbors = [[1,0],[-1,0],[0,1],[0,-1]];

    function cloneBoard(src){ return src.map(row => row.slice()); }

    function boardHash(target){
      return target.map(row => row.join(',')).join('|');
    }

    function isKoViolation(simBoard){
      return history.has(boardHash(simBoard));
    }

    function collectGroup(target, sx, sy){
      const color = target[sy][sx];
      if (color === EMPTY) return { stones: [], liberties: 0 };
      const stack = [[sx, sy]];
      const seen = new Set([`${sx},${sy}`]);
      const stones = [];
      const liberties = new Set();
      while(stack.length){
        const [x,y] = stack.pop();
        stones.push([x,y]);
        for (const [dx,dy] of neighbors){
          const nx = x+dx, ny = y+dy;
          if (!inBounds(nx,ny)) continue;
          const cell = target[ny][nx];
          if (cell === EMPTY){ liberties.add(`${nx},${ny}`); }
          else if (cell === color){
            const key = `${nx},${ny}`;
            if (!seen.has(key)){ seen.add(key); stack.push([nx,ny]); }
          }
        }
      }
      return { stones, liberties: liberties.size };
    }

    function simulateMove(baseBoard, x, y, color){
      if (baseBoard[y][x] !== EMPTY) return null;
      const next = cloneBoard(baseBoard);
      next[y][x] = color;
      let captured = 0;
      for (const [dx,dy] of neighbors){
        const nx = x+dx, ny = y+dy;
        if (!inBounds(nx,ny)) continue;
        if (next[ny][nx] === -color){
          const grp = collectGroup(next, nx, ny);
          if (grp.liberties === 0){
            for (const [gx,gy] of grp.stones){ next[gy][gx] = EMPTY; captured++; }
          }
        }
      }
      const myGroup = collectGroup(next, x, y);
      if (myGroup.liberties === 0 && captured === 0){
        return null;
      }
      return { board: next, captured, liberties: myGroup.liberties };
    }

    function generateLegalMoves(color){
      const moves = [];
      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          if (board[y][x] !== EMPTY) continue;
          const sim = simulateMove(board, x, y, color);
          if (!sim) continue;
          if (isKoViolation(sim.board)) continue;
          let friendAdj = 0, enemyAdj = 0;
          for (const [dx,dy] of neighbors){
            const nx = x+dx, ny = y+dy;
            if (!inBounds(nx,ny)) continue;
            const cell = board[ny][nx];
            if (cell === color) friendAdj++;
            else if (cell === -color) enemyAdj++;
          }
          moves.push({ x, y, captured: sim.captured, liberties: sim.liberties, friendAdj, enemyAdj, simBoard: sim.board });
        }
      }
      return moves;
    }

    function territoryScore(target){
      const visited = Array.from({length: SIZE}, () => Array(SIZE).fill(false));
      let black = 0, white = 0;
      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          if (target[y][x] !== EMPTY || visited[y][x]) continue;
          const queue = [[x,y]];
          visited[y][x] = true;
          const region = [];
          const borders = new Set();
          while(queue.length){
            const [cx,cy] = queue.shift();
            region.push([cx,cy]);
            for (const [dx,dy] of neighbors){
              const nx = cx+dx, ny = cy+dy;
              if (!inBounds(nx,ny)) continue;
              const cell = target[ny][nx];
              if (cell === EMPTY){
                if (!visited[ny][nx]){ visited[ny][nx] = true; queue.push([nx,ny]); }
              } else {
                borders.add(cell);
              }
            }
          }
          if (borders.size === 1){
            const owner = borders.has(BLACK) ? BLACK : WHITE;
            const size = region.length;
            if (owner === BLACK) black += size;
            else white += size;
          }
        }
      }
      return { black, white };
    }

    function computeScore(target){
      let blackStones = 0, whiteStones = 0;
      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          if (target[y][x] === BLACK) blackStones++;
          else if (target[y][x] === WHITE) whiteStones++;
        }
      }
      const terr = territoryScore(target);
      return {
        black: blackStones + terr.black + blackCaptures,
        white: whiteStones + terr.white + whiteCaptures + KOMI
      };
    }

    function applyInfoSpec(){
      if (currentInfoSpec){
        const spec = currentInfoSpec;
        let params = {};
        try {
          params = typeof spec.getParams === 'function' ? spec.getParams() : (spec.params || {});
        } catch {
          params = spec.params || {};
        }
        const fallback = typeof spec.fallback === 'function'
          ? () => spec.fallback(params)
          : spec.fallback;
        info.textContent = text(spec.key, fallback, params);
        return;
      }
      if (ended){ return; }
      const turnKey = turn === BLACK ? '.hud.turn.player' : '.hud.turn.ai';
      const turnText = text(turnKey, turn === BLACK ? 'Your turn (Black)' : 'AI turn (White)');
      const params = {
        turn: turnText,
        blackCaptures,
        whiteCaptures,
        komi: formatScore(KOMI)
      };
      info.textContent = text('.hud.status', () => `${turnText} | Black captures: ${blackCaptures} | White captures: ${whiteCaptures} (komi +${params.komi})`, params);
    }

    function updateInfo(spec){
      if (spec){
        currentInfoSpec = spec;
      } else {
        currentInfoSpec = null;
      }
      applyInfoSpec();
    }

    function refreshLocalization(){
      passBtn.textContent = text('.buttons.pass', 'Pass');
      resignBtn.textContent = text('.buttons.resign', 'Resign');
      applyInfoSpec();
    }

    function draw(){
      const w = canvas.width;
      const cell = w / (SIZE + 1);
      ctx.clearRect(0,0,w,w);
      ctx.fillStyle = BOARD_COLOR;
      ctx.fillRect(0,0,w,w);
      ctx.strokeStyle = GRID_COLOR;
      ctx.lineWidth = 1.2;
      for (let i=1;i<=SIZE;i++){
        ctx.beginPath();
        ctx.moveTo(cell, i*cell);
        ctx.lineTo(SIZE*cell, i*cell);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i*cell, cell);
        ctx.lineTo(i*cell, SIZE*cell);
        ctx.stroke();
      }
      ctx.fillStyle = '#111827';
      for (const [sx,sy] of STAR_POINTS){
        ctx.beginPath();
        ctx.arc((sx+1)*cell, (sy+1)*cell, cell*0.1, 0, Math.PI*2);
        ctx.fill();
      }
      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          const v = board[y][x];
          if (v === EMPTY) continue;
          ctx.beginPath();
          ctx.arc((x+1)*cell, (y+1)*cell, cell*0.45, 0, Math.PI*2);
          const grad = ctx.createRadialGradient((x+1)*cell - cell*0.18, (y+1)*cell - cell*0.18, cell*0.05, (x+1)*cell, (y+1)*cell, cell*0.45);
          if (v === BLACK){
            grad.addColorStop(0, '#f9fafb');
            grad.addColorStop(1, '#111827');
          } else {
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(1, '#cbd5f5');
          }
          ctx.fillStyle = grad;
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.4)';
          ctx.stroke();
        }
      }
      if (hover && !ended){
        ctx.beginPath();
        ctx.arc((hover.x+1)*cell, (hover.y+1)*cell, cell*0.18, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(15,23,42,0.35)';
        ctx.fill();
      }
      if (lastMove){
        ctx.beginPath();
        ctx.arc((lastMove.x+1)*cell, (lastMove.y+1)*cell, cell*0.52, 0, Math.PI*2);
        ctx.strokeStyle = lastMove.color === BLACK ? 'rgba(148,163,184,0.8)' : 'rgba(15,23,42,0.8)';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    function applyMove(x, y, color, isPlayer){
      const sim = simulateMove(board, x, y, color);
      if (!sim) return false;
      if (isKoViolation(sim.board)){
        if (isPlayer) updateInfo({ key: '.messages.koViolation', fallback: 'That move violates the ko rule.' });
        return false;
      }
      board = sim.board;
      lastMove = { x, y, color };
      if (color === BLACK) blackCaptures += sim.captured;
      else whiteCaptures += sim.captured;
      consecutivePasses = 0;
      history.add(boardHash(board));
      if (isPlayer && awardXp){
        awardXp(1, { type:'place', game:'go' });
        if (sim.captured > 0){
          const base = CAPTURE_MULT[difficulty] || 2;
          const gained = Math.max(1, Math.round(sim.captured * base));
          awardXp(gained, { type:'capture', game:'go', stones: sim.captured });
        }
      }
      draw();
      updateInfo();
      return true;
    }

    let aiTimer = null;
    function cancelAi(){
      clearTimeout(aiTimer);
      aiTimer = null;
      thinking = false;
    }
    function scheduleAi(callback, delay){
      aiTimer = setTimeout(() => {
        aiTimer = null;
        if (running && !ended && turn === WHITE) callback();
      }, delay);
    }

    function endGame(reason, winner){
      if (ended) return;
      ended = true;
      cancelAi();
      const resolution = resolveDeadGroups(board);
      board = resolution.board;
      if (resolution.captures.black) blackCaptures += resolution.captures.black;
      if (resolution.captures.white) whiteCaptures += resolution.captures.white;
      draw();
      const finalScore = computeScore(board);
      const diff = finalScore.black - finalScore.white;
      let resultKey;
      let resultFallback;
      if (winner){
        resultKey = winner === BLACK ? '.result.win' : '.result.loss';
        resultFallback = winner === BLACK ? 'You win!' : 'AI wins…';
      } else {
        if (diff > 0) winner = BLACK;
        else if (diff < 0) winner = WHITE;
        else winner = 0;
        if (diff === 0){
          resultKey = '.result.draw';
          resultFallback = 'Jigo (Draw)';
        } else {
          resultKey = winner === BLACK ? '.result.win' : '.result.loss';
          resultFallback = winner === BLACK ? 'You win!' : 'AI wins…';
        }
      }
      updateInfo({
        key: '.result.summary',
        fallback: (params) => `${params.result} | Black ${params.blackScore} - White ${params.whiteScore}`,
        getParams: () => ({
          result: text(resultKey, resultFallback),
          blackScore: formatScore(finalScore.black),
          whiteScore: formatScore(finalScore.white)
        })
      });
      if (winner === BLACK && awardXp){
        const xp = XP_WIN[difficulty] || XP_WIN.NORMAL;
        awardXp(xp, { type:'win', game:'go', reason });
      }
    }

    function handlePass(isAi){
      if (ended || thinking) return;
      consecutivePasses++;
      lastMove = null;
      const actorKey = isAi ? '.actors.ai' : '.actors.player';
      const actorFallback = isAi ? 'AI' : 'You';
      updateInfo({
        key: '.hud.passNotice',
        fallback: (params) => `${params.actor} passed (${params.count} in a row)`,
        getParams: () => ({
          actor: text(actorKey, actorFallback),
          count: consecutivePasses
        })
      });
      if (consecutivePasses >= 2){
        endGame('pass', null);
        draw();
        return;
      }
      turn = -turn;
      draw();
      if (!isAi && turn === WHITE) scheduleAi(aiMove, 220);
      else updateInfo();
    }

    function aiMove(){
      if (ended) return;
      thinking = true;
      updateInfo({ key: '.hud.aiThinking', fallback: 'AI is thinking…' });
      const moves = generateLegalMoves(WHITE);
      let choice = null;
      if (moves.length > 0){
        let best = -Infinity;
        for (const mv of moves){
          const centerBias = -Math.hypot(mv.x - (SIZE-1)/2, mv.y - (SIZE-1)/2);
          let score = mv.captured * 12 + mv.friendAdj * 1.2 - mv.enemyAdj * 0.5 + mv.liberties * 0.3 + centerBias * 0.8;
          if (difficulty === 'EASY') score += Math.random() * 8 - 4;
          else if (difficulty === 'NORMAL') score += Math.random() * 4 - 2;
          else {
            // Hard: evaluate opponent reply by simple heuristic
            const replyMoves = generateRepliesForBoard(mv.simBoard, BLACK);
            if (replyMoves.length > 0){
              const worst = Math.max(...replyMoves.map(r => r));
              score -= worst * 0.6;
            }
          }
          if (score > best){ best = score; choice = mv; }
        }
      }
      if (!choice){
        thinking = false;
        handlePass(true);
        return;
      }
      scheduleAi(() => {
        applyMove(choice.x, choice.y, WHITE, false);
        thinking = false;
        turn = BLACK;
        updateInfo();
      }, difficulty === 'HARD' ? 160 : 100);
    }

    function generateRepliesForBoard(targetBoard, color){
      const replies = [];
      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          if (targetBoard[y][x] !== EMPTY) continue;
          const sim = simulateMove(targetBoard, x, y, color);
          if (!sim) continue;
          if (isKoViolation(sim.board)) continue;
          replies.push(sim.captured * 6 + sim.liberties * 0.4);
        }
      }
      return replies;
    }

    function click(e){
      if (!running || ended || thinking) return;
      if (turn !== BLACK) return;
      const rect = canvas.getBoundingClientRect();
      const cell = canvas.width / (SIZE + 1);
      const x = Math.round((e.clientX - rect.left) / cell - 1);
      const y = Math.round((e.clientY - rect.top) / cell - 1);
      if (!inBounds(x,y)) return;
      if (!applyMove(x, y, BLACK, true)) return;
      turn = WHITE;
      draw();
      updateInfo();
      scheduleAi(aiMove, 200);
    }

    function mousemove(e){
      if (ended || thinking || turn !== BLACK){ hover = null; draw(); return; }
      const rect = canvas.getBoundingClientRect();
      const cell = canvas.width / (SIZE + 1);
      const x = Math.round((e.clientX - rect.left) / cell - 1);
      const y = Math.round((e.clientY - rect.top) / cell - 1);
      if (!inBounds(x,y) || board[y][x] !== EMPTY){
        if (hover){ hover = null; draw(); }
        return;
      }
      const sim = simulateMove(board, x, y, BLACK);
      if (!sim || isKoViolation(sim.board)){ if (hover){ hover = null; draw(); } return; }
      if (!hover || hover.x !== x || hover.y !== y){
        hover = { x, y };
        draw();
      }
    }

    function mouseleave(){ if (hover){ hover = null; draw(); } }

    function start(){
      if (running) return;
      running = true;
      if (!ended){
        updateInfo();
        if (turn === WHITE) scheduleAi(aiMove, 200);
      }
      draw();
      canvas.addEventListener('click', click);
      canvas.addEventListener('mousemove', mousemove);
      canvas.addEventListener('mouseleave', mouseleave);
      passBtn.addEventListener('click', onPass);
      resignBtn.addEventListener('click', onResign);
    }

    function stop(){
      if (!running) return;
      running = false;
      cancelAi();
      canvas.removeEventListener('click', click);
      canvas.removeEventListener('mousemove', mousemove);
      canvas.removeEventListener('mouseleave', mouseleave);
      passBtn.removeEventListener('click', onPass);
      resignBtn.removeEventListener('click', onResign);
    }

    function destroy(){
      try { stop(); root.removeChild(container); } catch {}
      try { detachLocale && detachLocale(); } catch {}
    }

    function reset(){
      board = Array.from({length: SIZE}, () => Array(SIZE).fill(EMPTY));
      ended = false;
      turn = BLACK;
      hover = null;
      lastMove = null;
      consecutivePasses = 0;
      blackCaptures = 0;
      whiteCaptures = 0;
      thinking = false;
      history = new Set([boardHash(board)]);
      updateInfo({ key: '.info.intro', fallback: 'Go 9×9 — You play first (Black)' });
      draw();
    }

    function onPass(){
      if (!running || ended || thinking) return;
      if (turn !== BLACK) return;
      handlePass(false);
    }

    function onResign(){
      if (!running || ended) return;
      endGame('resign', WHITE);
    }

    function getScore(){
      const final = computeScore(board);
      return final.black - final.white;
    }

    function formatScore(value){
      const rounded = Math.round(value * 10) / 10;
      return Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(1);
    }

    function resolveDeadGroups(base){
      const working = cloneBoard(base);
      const regionId = Array.from({length: SIZE}, () => Array(SIZE).fill(-1));
      const regionOwner = [];
      let regionIndex = 0;

      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          if (working[y][x] !== EMPTY || regionId[y][x] !== -1) continue;
          const queue = [[x,y]];
          regionId[y][x] = regionIndex;
          const borders = new Set();
          while(queue.length){
            const [cx,cy] = queue.shift();
            for (const [dx,dy] of neighbors){
              const nx = cx+dx, ny = cy+dy;
              if (!inBounds(nx,ny)) continue;
              const cell = working[ny][nx];
              if (cell === EMPTY){
                if (regionId[ny][nx] === -1){
                  regionId[ny][nx] = regionIndex;
                  queue.push([nx,ny]);
                }
              } else {
                borders.add(cell);
              }
            }
          }
          let owner = 0;
          if (borders.size === 1){
            owner = borders.has(BLACK) ? BLACK : WHITE;
          }
          regionOwner[regionIndex] = owner;
          regionIndex++;
        }
      }

      const captures = { black: 0, white: 0 };
      const visited = Array.from({length: SIZE}, () => Array(SIZE).fill(false));
      for (let y=0;y<SIZE;y++){
        for (let x=0;x<SIZE;x++){
          if (working[y][x] === EMPTY || visited[y][x]) continue;
          const color = working[y][x];
          const stack = [[x,y]];
          const stones = [];
          const libertyRegions = new Set();
          visited[y][x] = true;
          while(stack.length){
            const [cx,cy] = stack.pop();
            stones.push([cx,cy]);
            for (const [dx,dy] of neighbors){
              const nx = cx+dx, ny = cy+dy;
              if (!inBounds(nx,ny)) continue;
              const cell = working[ny][nx];
              if (cell === EMPTY){
                const rid = regionId[ny][nx];
                if (rid !== -1) libertyRegions.add(rid);
              } else if (cell === color && !visited[ny][nx]){
                visited[ny][nx] = true;
                stack.push([nx,ny]);
              }
            }
          }
          let alive = false;
          if (libertyRegions.size === 0){
            alive = false;
          } else {
            for (const rid of libertyRegions){
              const owner = regionOwner[rid];
              if (owner === 0 || owner === color){
                alive = true;
                break;
              }
            }
          }
          if (!alive){
            for (const [sx,sy] of stones){
              working[sy][sx] = EMPTY;
            }
            if (color === BLACK) captures.white += stones.length;
            else captures.black += stones.length;
          }
        }
      }

      return { board: working, captures };
    }

    // expose restart via pause menu if needed
    container.resetGame = reset;

    refreshLocalization();

    start();

    return { start, stop, destroy, getRecordScore: () => ended ? getScore() : undefined, getScore };
  }

  window.registerMiniGame({
    id: 'go',
    name: '囲碁', nameKey: 'selection.miniexp.games.go.name',
    description: '配置+1 / 捕獲ボーナス / 勝利EXP', descriptionKey: 'selection.miniexp.games.go.description', categoryIds: ['board'],
    create
  });
})();

(function(){
  /** MiniExp: Triomino Columns (トリオミノコラムス) */
  function create(root, awardXp, opts){
    const shortcuts = opts?.shortcuts;
    const i18n = typeof window !== 'undefined' ? window.I18n : null;
    const I18N_PREFIX = 'games.triominoColumns';

    function localize(key, params, fallback){
      const fullKey = `${I18N_PREFIX}.${key}`;
      try {
        if (typeof i18n?.t === 'function'){
          const translated = i18n.t(fullKey, params);
          if (typeof translated === 'string' && translated !== fullKey){
            return translated;
          }
        }
      } catch (error) {
        console.warn('[triomino_columns] Failed to resolve translation for', fullKey, error);
      }
      if (typeof fallback === 'function'){
        return fallback(params || {});
      }
      if (fallback !== undefined){
        return fallback;
      }
      return '';
    }

    function text(key, fallback, params){
      const fb = typeof fallback === 'function' ? fallback : () => fallback;
      return localize(key, params, fb);
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'triomino-columns-root';
    wrapper.style.position = 'relative';
    wrapper.style.width = '100%';
    wrapper.style.height = '100%';
    root.appendChild(wrapper);

    const menu = document.createElement('div');
    menu.className = 'triomino-columns-menu';
    menu.style.position = 'absolute';
    menu.style.inset = '0';
    menu.style.display = 'flex';
    menu.style.flexDirection = 'column';
    menu.style.alignItems = 'center';
    menu.style.justifyContent = 'center';
    menu.style.gap = '16px';
    menu.style.background = 'rgba(5,10,20,0.85)';
    menu.style.backdropFilter = 'blur(4px)';
    function clearMenu(){
      menu.innerHTML = '';
      menu.style.display = 'flex';
    }

    function makeMenuButton(label, handler){
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.style.padding = '12px 18px';
      btn.style.borderRadius = '12px';
      btn.style.background = 'linear-gradient(135deg,#334155,#1e293b)';
      btn.style.color = '#e2e8f0';
      btn.style.border = '1px solid rgba(148,163,184,0.4)';
      btn.style.fontSize = '16px';
      btn.style.cursor = 'pointer';
      btn.style.minWidth = '240px';
      btn.style.boxShadow = '0 8px 24px rgba(15,23,42,0.35)';
      btn.style.transition = 'transform 0.12s ease, box-shadow 0.12s ease';
      btn.addEventListener('pointerenter', () => {
        btn.style.transform = 'translateY(-2px)';
        btn.style.boxShadow = '0 12px 30px rgba(15,23,42,0.45)';
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = 'translateY(0)';
        btn.style.boxShadow = '0 8px 24px rgba(15,23,42,0.35)';
      });
      btn.addEventListener('click', handler);
      return btn;
    }

    function renderMainMenu(){
      clearMenu();
      const title = document.createElement('div');
      title.style.color = '#f8fafc';
      title.style.fontSize = '26px';
      title.style.fontWeight = '600';
      title.style.textShadow = '0 3px 8px rgba(0,0,0,0.4)';
      title.textContent = text('menu.title', 'トリオミノコラムス');
      const subtitle = document.createElement('div');
      subtitle.style.color = '#cbd5f5';
      subtitle.style.fontSize = '14px';
      subtitle.textContent = text('menu.subtitle', 'モードを選んでください');
      menu.appendChild(title);
      menu.appendChild(subtitle);
      const btnWrap = document.createElement('div');
      btnWrap.style.display = 'flex';
      btnWrap.style.flexDirection = 'column';
      btnWrap.style.gap = '12px';
      const configs = [
        {
          label: text('menu.options.endless.label', 'ENDLESS - ゲームオーバーまで'),
          desc: text('menu.options.endless.description', '基本のひとり用モード'),
          handler: () => startMode('ENDLESS')
        },
        {
          label: text('menu.options.vsCpu.label', 'VS.RIVAL - CPU戦'),
          desc: text('menu.options.vsCpu.description', 'GEARSキャラクター達と対戦'),
          handler: () => renderCpuSelect()
        },
        {
          label: text('menu.options.vs2p.label', 'VS.2P - ふたりで対戦'),
          desc: text('menu.options.vs2p.controls', '2P: A/D/S/F, W/R/E, Q'),
          handler: () => startMode('VS_2P')
        }
      ];
      configs.forEach(cfg => {
        const item = document.createElement('div');
        item.style.textAlign = 'center';
        const btn = makeMenuButton(cfg.label, cfg.handler);
        const desc = document.createElement('div');
        desc.textContent = cfg.desc;
        desc.style.fontSize = '12px';
        desc.style.color = '#94a3b8';
        item.appendChild(btn);
        item.appendChild(desc);
        btnWrap.appendChild(item);
      });
      menu.appendChild(btnWrap);
    }

    function renderCpuSelect(){
      clearMenu();
      const title = document.createElement('div');
      title.style.color = '#f8fafc';
      title.style.fontSize = '24px';
      title.style.fontWeight = '600';
      title.textContent = text('cpuSelect.title', 'VS.RIVAL - 対戦相手選択');
      const subtitle = document.createElement('div');
      subtitle.style.color = '#94a3b8';
      subtitle.style.fontSize = '13px';
      subtitle.textContent = text('cpuSelect.subtitle', '挑戦したいライバルを選んでください');
      menu.appendChild(title);
      menu.appendChild(subtitle);
      const grid = document.createElement('div');
      grid.style.display = 'grid';
      grid.style.gridTemplateColumns = 'repeat(2, minmax(200px, 1fr))';
      grid.style.gap = '12px';
      CPU_RIVALS.forEach((rival, idx) => {
        const card = document.createElement('button');
        card.style.display = 'flex';
        card.style.flexDirection = 'column';
        card.style.alignItems = 'flex-start';
        card.style.padding = '14px';
        card.style.borderRadius = '12px';
        card.style.background = 'linear-gradient(135deg,#1e293b,#0f172a)';
        card.style.color = '#e2e8f0';
        card.style.border = '1px solid rgba(148,163,184,0.35)';
        card.style.cursor = 'pointer';
        card.style.transition = 'transform 0.12s ease, box-shadow 0.12s ease';
        card.addEventListener('pointerenter', () => {
          card.style.transform = 'translateY(-2px)';
          card.style.boxShadow = '0 12px 30px rgba(15,23,42,0.45)';
        });
        card.addEventListener('pointerleave', () => {
          card.style.transform = 'translateY(0)';
          card.style.boxShadow = '0 6px 18px rgba(15,23,42,0.3)';
        });
        const locked = isRivalLocked(idx);
        if (locked){
          card.style.opacity = '0.45';
          card.style.cursor = 'not-allowed';
        }
        const name = document.createElement('div');
        name.style.fontSize = '16px';
        name.style.fontWeight = '600';
        const rivalLabel = text(`cpuSelect.rivals.${idx}.name`, rival.name);
        name.textContent = `${idx+1}. ${rivalLabel}`;
        const detail = document.createElement('div');
        detail.style.fontSize = '12px';
        detail.style.color = '#cbd5f5';
        if (locked){
          detail.textContent = lockReason(idx);
        } else {
          const aggression = Math.round(rival.aggression * 100);
          detail.textContent = text('cpuSelect.detail', params => `速さLv.${params.speedLevel} / 攻撃性 ${params.aggression}%`, {
            speedLevel: rival.speedLevel,
            aggression
          });
        }
        card.appendChild(name);
        card.appendChild(detail);
        if (!locked) card.addEventListener('click', () => startVsCpuChain(idx));
        grid.appendChild(card);
      });
      menu.appendChild(grid);
      const hint = document.createElement('div');
      hint.style.fontSize = '11px';
      hint.style.color = '#94a3b8';
      hint.textContent = text('cpuSelect.hint', '※ ハグルマンレディは連勝で解放。？？？はノーコンティニュー＆15分以内で解放。');
      menu.appendChild(hint);
      const back = makeMenuButton(text('cpuSelect.back', '← モード選択に戻る'), () => renderMainMenu());
      back.style.marginTop = '8px';
      menu.appendChild(back);
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(520, Math.min(720, root.clientWidth || 640));
    canvas.height = Math.max(420, Math.min(640, root.clientHeight || 480));
    canvas.style.display = 'block';
    canvas.style.margin = '0 auto';
    canvas.style.background = '#020617';
    canvas.style.borderRadius = '10px';
   canvas.style.boxShadow = '0 12px 28px rgba(8,15,30,0.6)';
   wrapper.appendChild(canvas);
   wrapper.appendChild(menu);
    const overlay = document.createElement('div');
    overlay.style.position = 'absolute';
    overlay.style.inset = '0';
    overlay.style.display = 'none';
    overlay.style.background = 'rgba(2,6,12,0.78)';
    overlay.style.backdropFilter = 'blur(4px)';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.flexDirection = 'column';
    overlay.style.gap = '18px';
    overlay.style.color = '#e2e8f0';
    overlay.style.zIndex = '3';
    overlay.className = 'triomino-columns-overlay';
    wrapper.appendChild(overlay);
    renderMainMenu();

    function hideOverlay(){
      overlay.style.display = 'none';
      overlay.innerHTML = '';
    }

    function showResultOverlay(config){
      overlay.innerHTML = '';
      overlay.style.display = 'flex';
      const title = document.createElement('div');
      title.textContent = config.title || '';
      title.style.fontSize = '24px';
      title.style.fontWeight = '600';
      title.style.textShadow = '0 4px 12px rgba(0,0,0,0.45)';
      overlay.appendChild(title);
      if (config.message){
        const body = document.createElement('div');
        body.style.fontSize = '14px';
        body.style.color = '#cbd5f5';
        body.style.textAlign = 'center';
        body.style.maxWidth = '320px';
        body.textContent = config.message;
        overlay.appendChild(body);
      }
      const btnRow = document.createElement('div');
      btnRow.style.display = 'flex';
      btnRow.style.flexDirection = 'column';
      btnRow.style.gap = '10px';
      (config.buttons || []).forEach(btnCfg => {
        const btn = makeMenuButton(btnCfg.label, () => {
          hideOverlay();
          btnCfg.onClick && btnCfg.onClick();
        });
        if (btnCfg.primary){
          btn.style.background = 'linear-gradient(135deg,#3f83f8,#1d4ed8)';
          btn.style.border = '1px solid rgba(59,130,246,0.6)';
        }
        btnRow.appendChild(btn);
      });
      overlay.appendChild(btnRow);
    }
    const ctx = canvas.getContext('2d');

    const COLS = 5;
    const VISIBLE_ROWS = 10;
    const HIDDEN_ROWS = 2;
    const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

    const GRAVITY_TABLE = {
      ENDLESS: [0.8, 0.65, 0.5, 0.35, 0.25, 0.18, 0.12, 0.08],
      VS_CPU: [0.7, 0.55, 0.42, 0.3, 0.2, 0.14, 0.1, 0.075],
      VS_2P: [0.65, 0.5, 0.38, 0.26, 0.18],
    };

    const MARKS = [
      { id: 'sun', color: '#f97316', name: text('marks.sun', '太陽') },
      { id: 'leaf', color: '#22c55e', name: text('marks.leaf', '葉っぱ') },
      { id: 'aqua', color: '#38bdf8', name: text('marks.aqua', 'しずく') },
      { id: 'berry', color: '#a855f7', name: text('marks.berry', 'ベリー') },
      { id: 'rose', color: '#f43f5e', name: text('marks.rose', 'ローズ') },
      { id: 'amber', color: '#facc15', name: text('marks.amber', 'アンバー') }
    ];
    const MULTI_COLOR = '#e2e8f0';
    const GARBAGE_COLOR = '#0f172a';
    const POST_LOCK_DELAY = 0.18;
    const BASE_SHAPES = {
      I: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }],
      L: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
    };

    function normalizeCells(cells){
      const minX = Math.min(...cells.map(c => c.x));
      const minY = Math.min(...cells.map(c => c.y));
      return cells.map(c => ({ x: c.x - minX, y: c.y - minY }));
    }

    function rotateCellsCW(cells){
      return cells.map(({ x, y }) => ({ x: y, y: -x }));
    }

    function buildShapeRotations(baseCells){
      const variants = [];
      let current = baseCells.map(c => ({ ...c }));
      for (let i = 0; i < 4; i++){
        const norm = normalizeCells(current);
        const width = Math.max(...norm.map(c => c.x)) + 1;
        const height = Math.max(...norm.map(c => c.y)) + 1;
        variants.push({ width, height, cells: norm.map(c => ({ ...c })) });
        current = rotateCellsCW(current);
      }
      return variants;
    }

    const SHAPES = Object.fromEntries(
      Object.entries(BASE_SHAPES).map(([key, cells]) => [key, { rotations: buildShapeRotations(cells) }])
    );
    const SHAPE_KEYS = Object.keys(SHAPES);

    const KEYMAP_P1 = {
      left: ['ArrowLeft'],
      right: ['ArrowRight'],
      soft: ['ArrowDown'],
      hard: ['Space'],
      rotateCW: ['ArrowUp', 'KeyX'],
      rotateCCW: ['KeyZ'],
      hold: ['ShiftRight', 'KeyC'],
      pause: ['Escape'],
    };
    const KEYMAP_P2 = {
      left: ['KeyA'],
      right: ['KeyD'],
      soft: ['KeyS'],
      hard: ['KeyF'],
      rotateCW: ['KeyW', 'KeyR'],
      rotateCCW: ['KeyE'],
      hold: ['KeyQ'],
    };

    const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
    const INPUT_CONFIG = { DAS: 0.14, ARR: 0.05, SOFT_REPEAT: 0.05 };

    function createInputState(){
      return {
        left: false,
        right: false,
        soft: false,
        hardHeld: false,
        holdHeld: false,
        dasTimer: 0,
        arrTimer: 0,
        softTimer: 0,
        lastDirPress: { left: 0, right: 0 },
      };
    }

    function cloneBlocks(blocks){
      return blocks.map(c => ({ ...c }));
    }

    function makeRotationIndex(shapeKey, rotation){
      const defs = SHAPES[shapeKey].rotations;
      const len = defs.length;
      return ((rotation % len) + len) % len;
    }

    function getRotationDefFor(shapeKey, rotation){
      const idx = makeRotationIndex(shapeKey, rotation);
      return SHAPES[shapeKey].rotations[idx];
    }

    function forEachPieceCell(piece, px, py, rotationIndex, callback){
      const rot = getRotationDefFor(piece.shape, rotationIndex);
      const blocks = piece.blocks;
      rot.cells.forEach((pos, idx) => {
        const block = blocks[idx] || blocks[blocks.length - 1] || null;
        callback(px + pos.x, py + pos.y, block, idx);
      });
    }

    function createProtoPiece(shapeKey, blocks, multiInjected){
      return {
        shape: shapeKey,
        rotation: 0,
        blocks: cloneBlocks(blocks),
        multiInjected: multiInjected || 0,
      };
    }

    function activatePiece(proto){
      const piece = {
        shape: proto.shape,
        rotation: makeRotationIndex(proto.shape, proto.rotation || 0),
        blocks: cloneBlocks(proto.blocks),
        multiInjected: proto.multiInjected || 0,
        x: 0,
        y: 0,
        fallTimer: 0,
        lockTimer: 0,
      };
      applyMultiInjection(piece);
      const rot = getRotationDefFor(piece.shape, piece.rotation);
      piece.x = Math.floor((COLS - rot.width) / 2);
      piece.y = -rot.height;
      return piece;
    }

    function detachPiece(piece){
      return {
        shape: piece.shape,
        rotation: 0,
        blocks: cloneBlocks(piece.blocks),
        multiInjected: piece.multiInjected || 0,
      };
    }

    let currentMode = null;
    let running = false;
    let pauseStartedAt = null;
    let rafHandle = 0;
    let lastTs = 0;
    let boards = [];
    let infoMessage = '';
    let infoTimer = 0;

    function createGrid(){
      return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    }

    function cloneGrid(grid){
      return grid.map(row => row.map(cell => cell ? { ...cell } : null));
    }

    function randomMark(){
      const idx = Math.floor(Math.random() * MARKS.length);
      return MARKS[idx];
    }

    function makePiece({ forceMulti = false } = {}){
      const shapeKey = SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
      const blocks = [];
      for (let i = 0; i < 3; i++) {
        const mk = randomMark();
        blocks.push({ mark: mk.id, color: mk.color, name: mk.name, multi: false });
      }
      const proto = createProtoPiece(shapeKey, blocks, forceMulti ? 1 : 0);
      if (forceMulti) {
        proto.blocks[0] = { mark: 'multi', color: MULTI_COLOR, name: text('blocks.multi', 'マルチ'), multi: true };
      }
      applyMultiInjection(proto);
      return proto;
    }

    function spawnPiece(boardState, opts = {}){
      const nextProto = boardState.queue.shift() || makePiece();
      boardState.queue.push(makePiece());
      const piece = activatePiece(nextProto);
      boardState.current = piece;
      boardState.holdLocked = false;
      boardState.pendingSpawn = false;
      if (opts.forceMulti) {
        piece.multiInjected = Math.max(piece.multiInjected || 0, 1);
        applyMultiInjection(piece);
      }
      if (collides(boardState, piece, piece.x, piece.y, piece.rotation)) {
        boardState.alive = false;
        boardState.topOut = true;
      }
    }

    function collides(boardState, piece, px = piece.x, py = piece.y, rotationIndex = piece.rotation){
      let hit = false;
      forEachPieceCell(piece, px, py, rotationIndex, (gx, gy) => {
        if (hit) return;
        if (gx < 0 || gx >= COLS) { hit = true; return; }
        if (gy >= ROWS) { hit = true; return; }
        if (gy >= 0 && boardState.grid[gy][gx]) { hit = true; }
      });
      return hit;
    }

    function movePiece(boardState, dx){
      const piece = boardState.current;
      if (!piece) return;
      const nx = piece.x + dx;
      if (!collides(boardState, piece, nx, piece.y, piece.rotation)) {
        piece.x = nx;
      }
    }

    function rotatePiece(boardState, dir){
      const piece = boardState.current;
      if (!piece) return false;
      const shape = SHAPES[piece.shape];
      const len = shape.rotations.length;
      const targetRot = makeRotationIndex(piece.shape, piece.rotation + dir);
      const kicks = [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }];
      const ox = piece.x;
      const oy = piece.y;
      for (const kick of kicks){
        const nx = ox + kick.x;
        const ny = oy + kick.y;
        if (!collides(boardState, piece, nx, ny, targetRot)) {
          piece.rotation = targetRot;
          piece.x = nx;
          piece.y = ny;
          return true;
        }
      }
      return false;
    }

    function hardDrop(boardState){
      const piece = boardState.current;
      if (!piece) return;
      while (!collides(boardState, piece, piece.x, piece.y + 1, piece.rotation)) {
        piece.y += 1;
      }
      lockPiece(boardState, { hard: true });
    }

    function softDrop(boardState){
      const piece = boardState.current;
      if (!piece) return;
      if (!collides(boardState, piece, piece.x, piece.y + 1, piece.rotation)) {
        piece.y += 1;
        awardXp(0.1, { type: 'softdrop' });
      } else {
        piece.lockTimer += 0.1;
      }
    }

    function holdPiece(boardState){
      if (!boardState.current || boardState.holdLocked) return;
      const currentPiece = boardState.current;
      const proto = detachPiece(currentPiece);
      boardState.current = null;
      if (!boardState.hold) {
        boardState.hold = proto;
        spawnPiece(boardState);
      } else {
        const swappedProto = boardState.hold;
        boardState.hold = proto;
        const nextPiece = activatePiece(swappedProto);
        boardState.current = nextPiece;
        if (collides(boardState, nextPiece, nextPiece.x, nextPiece.y, nextPiece.rotation)) {
          boardState.alive = false;
          boardState.topOut = true;
        }
      }
      boardState.holdLocked = true;
    }

    function lockPiece(boardState, meta = {}){
      const piece = boardState.current;
      if (!piece) return;
      const baseGrid = boardState.grid.map(row => row.slice());
      const newBlocks = [];
      forEachPieceCell(piece, piece.x, piece.y, piece.rotation, (gx, gy, cell) => {
        newBlocks.push({
          x: gx,
          y: gy,
          cell: { mark: cell.mark, color: cell.color, multi: !!cell.multi },
        });
      });

      const { grid: mergedGrid, topOut, settled } = settleNewBlocks(baseGrid, newBlocks);
      boardState.grid = mergedGrid;
      if (settled && settled.length) registerLandingEffects(boardState, settled);
      if (topOut) {
        boardState.alive = false;
        boardState.topOut = true;
      }
      boardState.current = null;
      boardState.lastLockWasHard = !!meta.hard;
      boardState.postSettleTimer = POST_LOCK_DELAY;
      boardState.pendingSpawn = boardState.alive;
    }

    function resolveBoard(boardState){
      let combo = 0;
      let totalCleared = 0;
      let totalSpark = 0;
      let largestGroup = 0;
      let multiRewards = [];
      let multiShowerCount = 0;
      const fallMoves = [];
      let attackMeter = 0;
      const sparkMarks = new Set();

      while (true) {
        const { toClear, groupInfo, sparks } = findMatches(boardState.grid);
        if (!toClear.size) break;
        const effectCells = [];
        toClear.forEach(key => {
          const [cx, cy] = key.split(':').map(Number);
          const cell = boardState.grid[cy]?.[cx];
          effectCells.push({
            x: cx,
            y: cy,
            color: cell?.color,
            multi: !!cell?.multi,
            garbage: !!cell?.garbage,
          });
        });
        combo += 1;
        const cleared = applyClear(boardState.grid, toClear);
        if (effectCells.length) triggerBoardClearEffect(boardState, effectCells, { combo });
        totalCleared += cleared;
        if (sparks.length) {
          sparks.forEach(sp => {
            sparkMarks.add(sp.mark);
          });
          totalSpark += sparks.length;
        }
        const biggest = Math.max(0, ...groupInfo.map(g => g.size));
        if (biggest > largestGroup) largestGroup = biggest;
        groupInfo.forEach(g => {
          if (g.size >= 6 && !g.multiOnly) {
            const count = g.size >= 8 ? 3 : g.size >= 7 ? 2 : 1;
            multiRewards.push(count);
            if (g.size >= 9) multiShowerCount += 1;
          }
          if (g.size >= 3) attackMeter += Math.max(0, g.size - 2);
        });
        if (cleared > 0){
          boardState.boardPulse = Math.max(boardState.boardPulse, 0.28 + combo * 0.05);
        }
        applyGravity(boardState.grid, fallMoves);
      }

      return {
        combo,
        totalCleared,
        totalSpark,
        largestGroup,
        multiRewards,
        multiShowerCount,
        attackMeter,
        sparkMarks: Array.from(sparkMarks),
        fallMoves,
      };
    }

    function registerLandingEffects(boardState, settled){
      const seen = new Set();
      const effects = settled.filter(block => block.y >= HIDDEN_ROWS).map(block => {
        const key = `${block.x}:${block.y}`;
        if (seen.has(key)) return null;
        seen.add(key);
        return {
          type: 'landing',
          x: block.x,
          y: block.y,
          color: block.color || '#94a3b8',
          time: 0,
          duration: 0.28,
        };
      }).filter(Boolean);
      boardState.effects.push(...effects);
      if (effects.length) boardState.boardPulse = Math.max(boardState.boardPulse, 0.2);
    }

    function triggerBoardClearEffect(boardState, cells, meta = {}){
      const valid = cells.filter(cell => cell.y >= HIDDEN_ROWS);
      if (!valid.length) return;
      const comboLevel = Math.max(1, meta.combo || 1);
      boardState.effects.push({
        type: 'burst',
        cells: valid,
        time: 0,
        duration: 0.42,
        combo: comboLevel,
      });
      const total = valid.length;
      if (total){
        const center = valid.reduce((acc, cell) => {
          acc.x += cell.x;
          acc.y += cell.y;
          return acc;
        }, { x: 0, y: 0 });
        const color = meta.color || (comboLevel >= 4 ? 'rgba(250,204,21,0.95)' : comboLevel >= 2 ? 'rgba(96,165,250,0.85)' : 'rgba(148,163,184,0.65)');
        boardState.effects.push({
          type: 'shockwave',
          x: center.x / total,
          y: center.y / total,
          time: 0,
          duration: 0.52,
          color,
          strength: Math.min(1.4, 0.65 + comboLevel * 0.22 + Math.min(0.5, total * 0.04)),
        });
      }
    }

    function addBoardFloatingText(boardState, text, opts = {}){
      const jitterX = opts.jitter ? (Math.random() * 0.6 - 0.3) : 0;
      const jitterY = opts.jitter ? (Math.random() * 0.4 - 0.2) : 0;
      boardState.floatTexts.push({
        text,
        x: (opts.x ?? COLS / 2 - 0.5) + jitterX,
        y: (opts.y ?? VISIBLE_ROWS / 3) + jitterY,
        color: opts.color || '#e2e8f0',
        time: 0,
        duration: opts.duration || 1.3,
      });
    }

    function updateBoardVisuals(boardState, dt){
      boardState.boardPulse = Math.max(0, boardState.boardPulse - dt * 1.6);
      boardState.effects = boardState.effects.filter(effect => {
        effect.time += dt;
        return effect.time < effect.duration;
      });
      boardState.floatTexts = boardState.floatTexts.filter(text => {
        text.time += dt;
        return text.time < text.duration;
      });
    }

    function findMatches(grid){
      const toClear = new Set();
      const groups = [];
      const sparks = [];

      // Line Spark check
      for (let y = 0; y < ROWS; y++){
        let filled = true;
        let base = null;
        let multiCount = 0;
        for (let x = 0; x < COLS; x++){
          const cell = grid[y][x];
          if (!cell || cell.garbage) { filled = false; break; }
          if (cell.multi) { multiCount += 1; continue; }
          if (!base) base = cell.mark;
          else if (cell.mark !== base) { filled = false; break; }
        }
        if (filled && base) {
          sparks.push({ mark: base, row: y });
          for (let x = 0; x < COLS; x++) toClear.add(coordKey(x, y));
          for (let yy = 0; yy < ROWS; yy++)
            for (let xx = 0; xx < COLS; xx++)
              if (grid[yy][xx] && grid[yy][xx].mark === base && !grid[yy][xx].garbage)
                toClear.add(coordKey(xx, yy));
        }
      }

      function consumeRun(run){
        if (run.cells.length >= 3 && run.baseMark){
          const keyCells = [];
          run.cells.forEach(({ x, y }) => {
            toClear.add(coordKey(x, y));
            keyCells.push({ x, y });
          });
          groups.push({ size: run.cells.length, mark: run.baseMark, multiOnly: run.multiCount === run.cells.length, cells: keyCells });
        }
      }

      // Horizontal runs
      for (let y = 0; y < ROWS; y++){
        let run = { cells: [], baseMark: null, multiCount: 0 };
        for (let x = 0; x < COLS; x++){
          const cell = grid[y][x];
          if (!cell || cell.garbage) {
            consumeRun(run);
            run = { cells: [], baseMark: null, multiCount: 0 };
            continue;
          }
          if (cell.multi) {
            run.cells.push({ x, y });
            run.multiCount += 1;
          } else {
            if (!run.baseMark) run.baseMark = cell.mark;
            if (run.baseMark !== cell.mark) {
              consumeRun(run);
              run = { cells: [{ x, y }], baseMark: cell.mark, multiCount: 0 };
            } else {
              run.cells.push({ x, y });
            }
          }
          if (run.cells.length >= 3 && !run.baseMark) run.baseMark = cell && !cell.multi ? cell.mark : run.baseMark;
        }
        consumeRun(run);
      }

      // Vertical runs
      for (let x = 0; x < COLS; x++){
        let run = { cells: [], baseMark: null, multiCount: 0 };
        for (let y = 0; y < ROWS; y++){
          const cell = grid[y][x];
          if (!cell || cell.garbage) {
            consumeRun(run);
            run = { cells: [], baseMark: null, multiCount: 0 };
            continue;
          }
          if (cell.multi) {
            run.cells.push({ x, y });
            run.multiCount += 1;
          } else {
            if (!run.baseMark) run.baseMark = cell.mark;
            if (run.baseMark !== cell.mark) {
              consumeRun(run);
              run = { cells: [{ x, y }], baseMark: cell.mark, multiCount: 0 };
            } else {
              run.cells.push({ x, y });
            }
          }
          if (run.cells.length >= 3 && !run.baseMark) run.baseMark = cell && !cell.multi ? cell.mark : run.baseMark;
        }
        consumeRun(run);
      }

      return { toClear, groupInfo: groups, sparks };
    }

    function coordKey(x, y){ return `${x}:${y}`; }

    function applyClear(grid, toClear){
      const queue = Array.from(toClear, key => key.split(':').map(Number));
      const extra = [];
      queue.forEach(([x, y]) => {
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        dirs.forEach(([dx, dy]) => {
          const nx = x + dx, ny = y + dy;
          if (ny >= 0 && ny < ROWS && nx >= 0 && nx < COLS){
            const ncell = grid[ny][nx];
            if (ncell && ncell.garbage) extra.push(`${nx}:${ny}`);
          }
        });
      });
      extra.forEach(k => toClear.add(k));
      let cleared = 0;
      toClear.forEach(key => {
        const [x, y] = key.split(':').map(Number);
        if (grid[y] && grid[y][x]) {
          grid[y][x] = null;
          cleared += 1;
        }
      });
      return cleared;
    }

    function applyGravity(grid, movesOut){
      for (let x = 0; x < COLS; x++){
        let writeRow = ROWS - 1;
        for (let y = ROWS - 1; y >= 0; y--){
          const cell = grid[y][x];
          if (cell) {
            if (writeRow !== y) {
              if (movesOut){
                movesOut.push({ fromX: x, fromY: y, toX: x, toY: writeRow, cell });
              }
              grid[writeRow][x] = cell;
              grid[y][x] = null;
            }
            writeRow -= 1;
          }
        }
        for (let y = writeRow; y >= 0; y--) grid[y][x] = null;
      }
    }

    function settleNewBlocks(baseGrid, blocks){
      const snapshot = baseGrid.map(row => row.slice());
      const active = blocks.map(block => ({
        x: block.x,
        y: block.y,
        cell: { mark: block.cell.mark, color: block.cell.color, multi: !!block.cell.multi },
        settled: false,
      }));

      const coordKey = (x, y) => `${x}:${y}`;
      const settledSet = new Set();
      let iterations = 0;
      while (true) {
        let moved = false;
        let anyUnsettled = false;
        // process from lowest y to highest so bottom blocks settle first
        active.sort((a, b) => b.y - a.y);
        for (const block of active) {
          if (block.settled) continue;
          const belowY = block.y + 1;
          let supported = false;
          if (belowY >= ROWS) {
            supported = true;
          } else if (snapshot[belowY][block.x]) {
            supported = true;
          } else if (settledSet.has(coordKey(block.x, belowY))) {
            supported = true;
          }
          if (supported) {
            block.settled = true;
            settledSet.add(coordKey(block.x, block.y));
          } else {
            anyUnsettled = true;
          }
        }

        if (!active.some(b => !b.settled)) {
          break;
        }

        for (const block of active) {
          if (block.settled) continue;
          block.y += 1;
          moved = true;
        }

        iterations += 1;
        if (!moved || iterations > ROWS * 4) {
          // Force settle remaining to avoid infinite loop
          active.forEach(block => {
            if (!block.settled) {
              block.settled = true;
              settledSet.add(coordKey(block.x, block.y));
            }
          });
          break;
        }
      }

      const newGrid = snapshot.map(row => row.slice());
      let topOut = false;
      for (const block of active) {
        if (block.y < 0) {
          topOut = true;
          continue;
        }
        if (block.y >= ROWS) continue;
        newGrid[block.y][block.x] = {
          mark: block.cell.mark,
          color: block.cell.color,
          multi: !!block.cell.multi,
          garbage: false,
        };
      }

      if (!topOut && isOverTop(newGrid)) topOut = true;

      const settledBlocks = active.map(block => ({
        x: block.x,
        y: block.y,
        color: block.cell.color,
        multi: !!block.cell.multi,
      }));

      return { grid: newGrid, topOut, settled: settledBlocks };
    }

    function handleAfterClear(boardState, result){
      if (!result) return;
      if (result.totalCleared > 0) {
        boardState.stats.lines += result.totalCleared;
        if (!boardState.cpu) awardXp(result.totalCleared * 0.6, { type: 'clear', cells: result.totalCleared, mode: currentMode });
        addBoardFloatingText(
          boardState,
          text('floating.clear', params => `${params.count} CLEAR`, { count: result.totalCleared }),
          { color: '#cbd5f5', jitter: true, duration: 1.1 }
        );
      }
      if (result.combo >= 2) {
        boardState.stats.combos += 1;
        showInfo(text('messages.combo', params => `${params.target}: ${params.combo}連鎖!`, { target: boardState.name, combo: result.combo }));
        if (!boardState.cpu) awardXp(result.combo * 2, { type: 'combo', combo: result.combo });
        addBoardFloatingText(
          boardState,
          text('floating.combo', params => `${params.combo}連鎖!`, { combo: result.combo }),
          { color: '#fbbf24', jitter: true, duration: 1.4 }
        );
      }
      if (result.totalSpark > 0) {
        boardState.stats.spark += result.totalSpark;
        showInfo(text('messages.lineSpark', 'ラインスパーク!'));
        addBoardFloatingText(boardState, text('floating.spark', 'SPARK!'), { color: '#38bdf8', jitter: true });
        if (boards.length > 1) {
          boards.forEach(other => {
            if (other !== boardState && other.alive) {
              other.pendingGarbage += result.totalSpark;
            }
          });
        }
      }
      if (result.multiRewards && result.multiRewards.length) {
        applyMultiRewards(boardState, result.multiRewards);
      }
      if (result.multiShowerCount) {
        boardState.multiShower += result.multiShowerCount;
      }
      if (result.attackMeter > 0 && boards.length > 1) {
        boardState.attackGauge += result.attackMeter;
      }
    }

    function applyMultiRewards(boardState, rewards){
      rewards.forEach(count => injectMultiToFuturePiece(boardState, count));
    }

    function injectMultiToFuturePiece(boardState, count){
      if (!boardState.queue || !boardState.queue.length) return;
      const desired = Math.max(1, Math.min(3, count | 0));
      let targetIndex = 1;
      while (true) {
        while (boardState.queue.length <= targetIndex) {
          boardState.queue.push(makePiece());
        }
        const piece = boardState.queue[targetIndex];
        const current = piece.multiInjected || 0;
        if (current >= 3) {
          targetIndex += 1;
          continue;
        }
        piece.multiInjected = Math.max(current, desired);
        applyMultiInjection(piece);
        break;
      }
    }

    function applyMultiInjection(piece){
      if (!piece || !piece.blocks) return;
      const order = [1, 0, 2];
      const desired = Math.min(piece.blocks.length, Math.min(3, Math.max(0, piece.multiInjected | 0)));
      if (!desired) return;
      let existing = piece.blocks.reduce((acc, block) => acc + (block && block.multi ? 1 : 0), 0);
      for (let i = 0; i < order.length && existing < desired; i++){
        const idx = order[i];
        const base = piece.blocks[idx] || {};
        if (base.multi) continue;
        piece.blocks[idx] = { mark: 'multi', color: MULTI_COLOR, name: text('blocks.multi', 'マルチ'), multi: true, garbage: false };
        existing += 1;
      }
      piece.multiInjected = Math.max(desired, existing);
    }

    function processPostSettle(boardState){
      boardState.postSettleTimer = 0;
      if (!boardState.alive) {
        boardState.pendingSpawn = false;
        return;
      }
      const result = resolveBoard(boardState);
      handleAfterClear(boardState, result);
      if (result && result.fallMoves && result.fallMoves.length){
        boardState.fallAnim = { moves: result.fallMoves, time: 0, duration: 0.22 };
        return;
      }
      if (boardState.pendingSpawn) {
        spawnPiece(boardState);
        boardState.pendingSpawn = false;
      }
    }

    function pushGarbage(boardState, rows, opts = {}){
      for (let r = 0; r < rows; r++) {
        for (let y = 0; y < ROWS - 1; y++)
          for (let x = 0; x < COLS; x++)
            boardState.grid[y][x] = boardState.grid[y+1][x];
        const newRow = Array.from({ length: COLS }, () => ({ mark: 'garbage', color: GARBAGE_COLOR, garbage: true, multi: false }));
        boardState.grid[ROWS - 1] = newRow;
      }
      if (boardState.current){
        boardState.current.y = Math.max(boardState.current.y - rows, -3);
      }
      if (opts.fromLineSpark) {
        showInfo(text('messages.garbageAttack', params => `${params.target}におじゃま!`, { target: boardState.name }));
      }
      if (isOverTop(boardState.grid)) {
        boardState.alive = false;
        boardState.topOut = true;
      }
    }

    function isOverTop(grid){
      for (let y = 0; y < HIDDEN_ROWS; y++)
        for (let x = 0; x < COLS; x++)
          if (grid[y][x]) return true;
      return false;
    }

    function showInfo(msg){
      infoMessage = msg;
      infoTimer = 2.2;
    }

    function startMode(mode, opts = {}){
      currentMode = mode;
      menu.style.display = 'none';
      hideOverlay();
      if (mode !== 'VS_CPU') vsCpuState = null;
      setupMode(mode, opts);
      runMatch();
    }

    function runMatch(){
      running = true;
      if (currentMode === 'VS_2P') shortcuts?.disableKey('r');
      lastTs = 0;
      rafHandle = requestAnimationFrame(loop);
    }

    const CPU_RIVALS = [
      { name: 'カラクリン', speedLevel: 1, aggression: 0.6 },
      { name: 'ハグルマンJr.', speedLevel: 2, aggression: 0.7 },
      { name: 'からくり忍者', speedLevel: 3, aggression: 0.75 },
      { name: 'ハグルマン2号', speedLevel: 4, aggression: 0.8 },
      { name: 'ハグルマン3号', speedLevel: 5, aggression: 0.85 },
      { name: 'シャドウハグル', speedLevel: 6, aggression: 0.9 },
      { name: 'ハグルマンレディ', speedLevel: 7, aggression: 0.95 },
      { name: '？？？', speedLevel: 8, aggression: 1.0 }
    ];

    let vsCpuProgress = { bestReached: 0, ladyUnlocked: false, hiddenUnlocked: false, fastestClear: null };
    let vsCpuState = null;

    function isRivalLocked(idx){
      if (idx === 0) return false;
      if (idx === 6) {
        if (vsCpuProgress.ladyUnlocked) return false;
        return vsCpuProgress.bestReached < 5;
      }
      if (idx === 7) {
        return !vsCpuProgress.hiddenUnlocked;
      }
      return idx > vsCpuProgress.bestReached + 1;
    }

    function lockReason(idx){
      if (idx === 6) return text('cpuSelect.lockReasons.lady', '条件: 連勝でハグルマン軍を突破');
      if (idx === 7) return text('cpuSelect.lockReasons.hidden', '条件: ノーコンティニュー15分以内で解放');
      return text('cpuSelect.lockReasons.default', '条件: 直前のライバルに勝利');
    }

    function startVsCpuChain(index, opts = {}){
      const now = nowMs();
      vsCpuState = {
        rivalIndex: index,
        totalRunTime: opts.totalRunTime || 0,
        wins: opts.wins || 0,
        noContinue: opts.noContinue !== false,
        originIndex: typeof opts.originIndex === 'number' ? opts.originIndex : index,
        matchStart: now,
      };
      startMode('VS_CPU', { rivalIndex: index });
    }

    function continueVsCpu(index){
      if (!vsCpuState) {
        startVsCpuChain(index);
        return;
      }
      startVsCpuChain(index, {
        totalRunTime: vsCpuState.totalRunTime,
        wins: vsCpuState.wins,
        noContinue: vsCpuState.noContinue,
        originIndex: vsCpuState.originIndex,
      });
    }

    function goToMainMenu(){
      running = false;
      currentMode = null;
      boards = [];
      vsCpuState = null;
      menu.style.display = 'flex';
      renderMainMenu();
      draw();
    }

    function goToCpuSelect(){
      running = false;
      currentMode = null;
      boards = [];
      vsCpuState = null;
      menu.style.display = 'flex';
      renderCpuSelect();
      draw();
    }

    function createBoardState(name, opts = {}){
      return {
        name,
        grid: createGrid(),
        current: null,
        queue: [makePiece(), makePiece(), makePiece(), makePiece()],
        hold: null,
        holdLocked: false,
        alive: true,
        topOut: false,
        stats: { lines: 0, combos: 0, spark: 0, wins: 0 },
        pendingGarbage: 0,
        attackGauge: 0,
        multiShower: 0,
        inputs: createInputState(),
        cpu: opts.cpu || null,
        dropLevel: 0,
        lastAttackAt: 0,
        postSettleTimer: 0,
        pendingSpawn: false,
        effects: [],
        floatTexts: [],
        boardPulse: 0,
      };
    }

    function setupMode(mode, opts = {}){
      boards = [];
      if (mode === 'ENDLESS'){
        const player = createBoardState(text('boards.player', 'プレイヤー'));
        boards.push(player);
        spawnPiece(player);
      } else if (mode === 'VS_CPU') {
        const rivalIndex = typeof opts.rivalIndex === 'number' ? opts.rivalIndex : (vsCpuState ? vsCpuState.rivalIndex : 0);
        const rivalInfo = CPU_RIVALS[rivalIndex] || CPU_RIVALS[0];
        const rivalName = text(`cpuSelect.rivals.${rivalIndex}.name`, rivalInfo.name);
        const player = createBoardState(text('boards.player', 'プレイヤー'));
        const rival = createBoardState(rivalName, { cpu: { rivalIndex, plan: null, info: rivalInfo } });
        boards.push(player, rival);
        spawnPiece(player);
        spawnPiece(rival);
        showInfo(text('messages.vsCpuStart', params => `VS RIVAL: ${params.name}`, { name: rivalName }));
        if (!vsCpuState) vsCpuState = { rivalIndex, totalRunTime: 0, wins: 0, noContinue: true, matchStart: nowMs(), originIndex: rivalIndex };
        vsCpuState.rivalIndex = rivalIndex;
        vsCpuState.matchStart = nowMs();
      } else if (mode === 'VS_2P') {
        const p1 = createBoardState(text('boards.p1', 'P1'));
        const p2 = createBoardState(text('boards.p2', 'P2'));
        boards.push(p1, p2);
        spawnPiece(p1);
        spawnPiece(p2);
        showInfo(text('messages.vs2pStart', 'VS 2P スタート!'));
      }
    }

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);

    function onKeyDown(e){
      if (e.defaultPrevented || !running || !currentMode) return;
      if (currentMode === 'ENDLESS' || currentMode === 'VS_CPU') handlePlayerInput(boards[0], e, true);
      else if (currentMode === 'VS_2P') {
        handlePlayerInput(boards[0], e, true, KEYMAP_P1);
        handlePlayerInput(boards[1], e, true, KEYMAP_P2);
      }
    }

    function onKeyUp(e){
      if (e.defaultPrevented || !running || !currentMode) return;
      if (currentMode === 'ENDLESS' || currentMode === 'VS_CPU') handlePlayerInput(boards[0], e, false);
      else if (currentMode === 'VS_2P') {
        handlePlayerInput(boards[0], e, false, KEYMAP_P1);
        handlePlayerInput(boards[1], e, false, KEYMAP_P2);
      }
    }

    function resolveAction(code, keymap){
      const entries = Object.entries(keymap);
      for (const [action, codes] of entries){
        if (codes.includes(code)) return action;
      }
      return null;
    }

    function handlePlayerInput(boardState, e, pressed, keymap = KEYMAP_P1){
      if (!boardState.alive) return;
      const action = resolveAction(e.code, keymap);
      if (!action) return;
      const inputs = boardState.inputs || (boardState.inputs = createInputState());
      const now = nowMs();
      if (action === 'left' || action === 'right'){
        inputs[action] = pressed;
        if (pressed){
          inputs.lastDirPress[action] = now;
          movePiece(boardState, action === 'left' ? -1 : 1);
          inputs.dasTimer = INPUT_CONFIG.DAS;
          inputs.arrTimer = INPUT_CONFIG.ARR;
        } else {
          inputs.dasTimer = 0;
          inputs.arrTimer = 0;
        }
        e.preventDefault();
        return;
      }
      if (action === 'soft'){
        inputs.soft = pressed;
        if (pressed){
          inputs.softTimer = 0;
          softDrop(boardState);
        }
        e.preventDefault();
        return;
      }
      if (action === 'hard'){
        if (pressed && !inputs.hardHeld){
          hardDrop(boardState);
          inputs.hardHeld = true;
        } else if (!pressed) {
          inputs.hardHeld = false;
        }
        e.preventDefault();
        return;
      }
      if (action === 'hold'){
        if (pressed && !inputs.holdHeld){
          holdPiece(boardState);
          inputs.holdHeld = true;
        } else if (!pressed){
          inputs.holdHeld = false;
        }
        e.preventDefault();
        return;
      }
      if (pressed && action === 'rotateCW'){
        if (rotatePiece(boardState, 1)) awardXp(0.05, { type:'rotate', dir:'cw' });
        e.preventDefault();
        return;
      }
      if (pressed && action === 'rotateCCW'){
        if (rotatePiece(boardState, -1)) awardXp(0.05, { type:'rotate', dir:'ccw' });
        e.preventDefault();
        return;
      }
    }

    function update(dt){
      if (!running) return;
      infoTimer = Math.max(0, infoTimer - dt);
      if (currentMode === 'VS_CPU') updateVsCpu(dt);
      boards.forEach((board, idx) => {
        updateBoardVisuals(board, dt);
        if (!board.alive) return;
        if (board.fallAnim){
          board.fallAnim.time += dt;
          if (board.fallAnim.time >= board.fallAnim.duration){
            board.fallAnim = null;
            if (board.pendingSpawn) {
              spawnPiece(board);
              board.pendingSpawn = false;
            }
          }
          return;
        }
        processInputRepeat(board, dt);
        if (board.postSettleTimer > 0) {
          board.postSettleTimer -= dt;
          if (board.postSettleTimer <= 0) {
            processPostSettle(board);
          }
          return;
        }
        if (!board.current) {
          if (board.pendingSpawn) {
            spawnPiece(board);
            board.pendingSpawn = false;
          }
          return;
        }
        const level = Math.min(GRAVITY_TABLE[currentMode].length - 1, Math.floor(board.stats.lines / 30));
        board.dropLevel = level;
        const gravity = GRAVITY_TABLE[currentMode][level];
        const piece = board.current;
        piece.fallTimer += dt;
        const lockDelay = 0.6;
        if (!collides(board, piece, piece.x, piece.y + 1, piece.rotation)){
          if (piece.fallTimer >= gravity){
            piece.y += 1;
            piece.fallTimer = 0;
          }
          piece.lockTimer = 0;
        } else {
          piece.lockTimer += dt;
          if (piece.lockTimer >= lockDelay) {
            lockPiece(board);
          }
        }
        if (board.multiShower > 0) {
          dropMultiShower(board);
          board.multiShower -= 1;
        }
      });
      if (boards.some(b => b.fallAnim)) return;
      resolveAttacks();
      checkWinConditions();
    }

    function processInputRepeat(boardState, dt){
      const inputs = boardState.inputs || (boardState.inputs = createInputState());
      const dir = resolveHeldDirection(inputs);
      if (dir){
        if (inputs.dasTimer > 0){
          inputs.dasTimer -= dt;
          if (inputs.dasTimer <= 0){
            movePiece(boardState, dir === 'left' ? -1 : 1);
            inputs.arrTimer = INPUT_CONFIG.ARR;
          }
        } else {
          inputs.arrTimer -= dt;
          if (inputs.arrTimer <= 0){
            movePiece(boardState, dir === 'left' ? -1 : 1);
            inputs.arrTimer = INPUT_CONFIG.ARR;
          }
        }
      }
      if (inputs.soft){
        inputs.softTimer -= dt;
        if (inputs.softTimer <= 0){
          softDrop(boardState);
          inputs.softTimer = INPUT_CONFIG.SOFT_REPEAT;
        }
      }
    }

    function resolveHeldDirection(inputs){
      if (inputs.left && inputs.right){
        return inputs.lastDirPress.right > inputs.lastDirPress.left ? 'right' : 'left';
      }
      if (inputs.left) return 'left';
      if (inputs.right) return 'right';
      return null;
    }

    function dropMultiShower(board){
      const row = Array.from({ length: COLS }, () => ({ mark: 'multi', color: MULTI_COLOR, multi: true, garbage: false }));
      board.grid.unshift(row);
      board.grid.pop();
    }

    function resolveAttacks(){
      if (boards.length <= 1) return;
      const [a, b] = boards;
      transferAttack(a, b);
      transferAttack(b, a);
    }

    function transferAttack(src, dst){
      if (!src.alive || !dst.alive) return;
      const threshold = 6;
      while (src.attackGauge >= threshold){
        src.attackGauge -= threshold;
        dst.pendingGarbage += 1;
      }
      if (dst.pendingGarbage > 0){
        pushGarbage(dst, dst.pendingGarbage, { fromLineSpark: true });
        dst.pendingGarbage = 0;
      }
    }

    function checkWinConditions(){
      if (currentMode === 'ENDLESS'){
        if (!boards[0].alive) finishGame(text('results.gameOver', 'Game Over'), boards[0]);
      } else {
        const alive = boards.filter(b => b.alive);
        if (alive.length === 1){
          const winner = alive[0];
          winner.stats.wins += 1;
          if (!winner.cpu) awardXp(40, { type: 'victory', mode: currentMode, name: winner.name });
          finishGame(text('results.victoryTitle', params => `${params.name} Win!`, { name: winner.name }), winner);
        } else if (alive.length === 0) {
          finishGame(text('results.drawTitle', 'Draw'), null);
        }
      }
    }

    function finishGame(message, winner){
      running = false;
      if (currentMode === 'VS_2P') shortcuts?.enableKey('r');
      showInfo(message);
      const now = nowMs();
      if (currentMode === 'ENDLESS'){
        const stats = boards[0]?.stats || { lines:0, combos:0, spark:0 };
        showResultOverlay({
          title: message,
          message: text('results.endlessStats', params => `ライン ${params.lines} / コンボ ${params.combos} / スパーク ${params.spark}`, {
            lines: stats.lines,
            combos: stats.combos,
            spark: stats.spark
          }),
          buttons: [
            { label: text('results.buttons.retryEndless', 'もう一度ENDLESS'), primary: true, onClick: () => startMode('ENDLESS') },
            { label: text('results.buttons.backToMenu', 'モード選択に戻る'), onClick: () => goToMainMenu() }
          ]
        });
        return;
      }

      if (currentMode === 'VS_CPU'){
        const player = boards[0];
        const cpu = boards[1];
        const playerWin = winner && winner === player;
        const duration = vsCpuState ? ((now - vsCpuState.matchStart) / 1000) : 0;
        if (vsCpuState) {
          vsCpuState.totalRunTime += duration;
          if (!playerWin) vsCpuState.noContinue = false;
          if (playerWin) vsCpuState.wins += 1;
        }
        if (playerWin){
          vsCpuProgress.bestReached = Math.max(vsCpuProgress.bestReached, vsCpuState?.rivalIndex ?? 0);
          if ((vsCpuState?.rivalIndex ?? 0) >= 5) vsCpuProgress.ladyUnlocked = true;
          if ((vsCpuState?.rivalIndex ?? 0) === 6 && vsCpuState && vsCpuState.noContinue && vsCpuState.totalRunTime <= 900){
            vsCpuProgress.hiddenUnlocked = true;
            if (!vsCpuProgress.fastestClear || vsCpuState.totalRunTime < vsCpuProgress.fastestClear){
              vsCpuProgress.fastestClear = vsCpuState.totalRunTime;
            }
          }
        }
        const nextIndex = Math.min(CPU_RIVALS.length - 1, (vsCpuState?.rivalIndex ?? 0) + 1);
        const buttons = [];
        const durationText = duration.toFixed(1);
        const totalText = (vsCpuState?.totalRunTime ?? 0).toFixed(1);
        const infoMessage = playerWin
          ? text('results.vsCpu.victoryMessage', params => `勝利！タイム ${params.duration}秒 / 総経過 ${params.total}秒`, { duration: durationText, total: totalText })
          : text('results.vsCpu.defeatMessage', params => `敗北… タイム ${params.duration}秒`, { duration: durationText });
        if (playerWin && nextIndex < CPU_RIVALS.length && !isRivalLocked(nextIndex)){
          const nextName = text(`cpuSelect.rivals.${nextIndex}.name`, CPU_RIVALS[nextIndex].name);
          buttons.push({ label: text('results.vsCpu.nextRival', params => `次のライバル (${params.name})`, { name: nextName }), primary: true, onClick: () => continueVsCpu(nextIndex) });
        }
        buttons.push({ label: text('results.vsCpu.retrySame', '同じ相手に再挑戦'), onClick: () => continueVsCpu(vsCpuState?.rivalIndex ?? 0) });
        buttons.push({ label: text('results.vsCpu.backToSelect', '対戦相手選択に戻る'), onClick: () => goToCpuSelect() });
        buttons.push({ label: text('results.buttons.backToMenu', 'モード選択に戻る'), onClick: () => goToMainMenu() });
        showResultOverlay({ title: message, message: infoMessage, buttons });
        return;
      }

      if (currentMode === 'VS_2P'){
        const buttons = [
          { label: text('results.vs2p.retry', 'もう一度対戦'), primary: true, onClick: () => startMode('VS_2P') },
          { label: text('results.buttons.backToMenu', 'モード選択に戻る'), onClick: () => goToMainMenu() }
        ];
        showResultOverlay({ title: message, message: text('results.vs2p.hint', 'キーボード同士で再戦できます。'), buttons });
      }
    }

    function updateVsCpu(dt){
      const cpu = boards[1];
      if (!cpu || !cpu.alive) return;
      if (!cpu.cpu.plan || cpu.cpu.plan.pieceId !== cpu.current){
        cpu.cpu.plan = planCpuMove(cpu);
      }
      executeCpu(cpu, dt);
    }

    function planCpuMove(boardState){
      const current = boardState.current;
      if (!current) return null;
      const proto = detachPiece(current);
      const aggression = boardState.cpu?.info?.aggression || 0.7;
      const nextProto = boardState.queue && boardState.queue[0] ? detachPiece(boardState.queue[0]) : null;
      const shape = SHAPES[proto.shape];
      let best = null;
      for (let rotIdx = 0; rotIdx < shape.rotations.length; rotIdx++){
        const rot = shape.rotations[rotIdx];
        for (let col = 0; col <= COLS - rot.width; col++){
          const sim = simulatePlacement(boardState.grid, proto, rotIdx, col);
          if (!sim) continue;
          let score = evaluatePlacement(sim, aggression);
          if (nextProto && sim.grid){
            const look = bestNextPlacement(sim.grid, nextProto, aggression);
            if (look) score += look.score * 0.65;
          }
          if (!best || score > best.score){
            best = {
              column: col,
              rotation: rotIdx,
              score,
              pieceId: boardState.current,
            };
          }
        }
      }
      return best;
    }

    function simulatePlacement(grid, proto, rotationIdx, startX){
      const baseGrid = grid.map(row => row.slice());
      const rot = getRotationDefFor(proto.shape, rotationIdx);
      let y = -rot.height;
      while (!collidesWithGrid(baseGrid, proto, startX, y + 1, rotationIdx)) {
        y += 1;
      }
      const blocks = [];
      let hasVisibleCell = false;
      forEachPieceCell(proto, startX, y, rotationIdx, (gx, gy, block) => {
        if (gy >= 0) hasVisibleCell = true;
        blocks.push({ x: gx, y: gy, cell: { mark: block.mark, color: block.color, multi: !!block.multi } });
      });
      if (!hasVisibleCell) return null;
      const { grid: mergedGrid } = settleNewBlocks(baseGrid, blocks);
      const simGrid = mergedGrid.map(row => row.slice());
      const result = resolveSimGrid(simGrid);
      const stats = computeBoardStats(simGrid);
      return { cleared: result.cleared, combo: result.combo, spark: result.spark, height: stats.topHeight, holes: stats.holes, heightVar: stats.heightVar, grid: simGrid };
    }

    function collidesWithGrid(grid, proto, px, py, rotationIdx){
      const rot = getRotationDefFor(proto.shape, rotationIdx);
      for (const cell of rot.cells){
        const gx = px + cell.x;
        const gy = py + cell.y;
        if (gx < 0 || gx >= COLS) return true;
        if (gy >= ROWS) return true;
        if (gy >= 0 && grid[gy][gx]) return true;
      }
      return false;
    }

    function resolveSimGrid(simGrid){
      let combo = 0;
      let cleared = 0;
      let spark = 0;
      while (true){
        const { toClear, sparks } = findMatches(simGrid);
        if (!toClear.size) break;
        combo += 1;
        const c = applyClear(simGrid, toClear);
        cleared += c;
        if (sparks.length) spark += sparks.length;
        applyGravity(simGrid);
      }
      return { combo, cleared, spark };
    }

    function computeBoardHeight(grid){
      for (let y = 0; y < ROWS; y++){
        for (let x = 0; x < COLS; x++){
          if (grid[y][x]) return ROWS - y;
        }
      }
      return 0;
    }

    function computeBoardStats(grid){
      let topHeight = 0;
      let holes = 0;
      const heights = [];
      for (let x = 0; x < COLS; x++){
        let colHeight = 0;
        let seen = false;
        let colHoles = 0;
        for (let y = 0; y < ROWS; y++){
          const cell = grid[y][x];
          if (cell){
            seen = true;
            colHeight = ROWS - y;
          } else if (seen){
            colHoles += 1;
          }
        }
        topHeight = Math.max(topHeight, colHeight);
        holes += colHoles;
        heights.push(colHeight);
      }
      const mean = heights.reduce((a,b) => a + b, 0) / heights.length;
      const variance = heights.reduce((a,h) => a + Math.pow(h - mean, 2), 0) / heights.length;
      return { topHeight, holes, heightVar: Math.sqrt(variance) };
    }

    function evaluatePlacement(simResult, aggression){
      const attackValue = simResult.cleared * 3 + simResult.combo * 5 + simResult.spark * 8;
      const defensePenalty = simResult.holes * 1.6 + simResult.heightVar * 0.5 + simResult.height * 0.6;
      return attackValue * (0.85 + aggression * 0.5) - defensePenalty;
    }

    function bestNextPlacement(grid, proto, aggression){
      const shape = SHAPES[proto.shape];
      let best = null;
      for (let rotIdx = 0; rotIdx < shape.rotations.length; rotIdx++){
        const rot = shape.rotations[rotIdx];
        for (let col = 0; col <= COLS - rot.width; col++){
          const sim = simulatePlacement(grid, proto, rotIdx, col);
          if (!sim) continue;
          const score = evaluatePlacement(sim, aggression);
          if (!best || score > best.score){
            best = { score };
          }
        }
      }
      return best;
    }

    function executeCpu(boardState, dt){
      const plan = boardState.cpu.plan;
      if (!plan || !boardState.current) return;
      if (plan.pieceId !== boardState.current) {
        boardState.cpu.plan = null;
        return;
      }
      const piece = boardState.current;
      const shape = SHAPES[piece.shape];
      const rotationTarget = makeRotationIndex(piece.shape, plan.rotation);
      if (piece.rotation !== rotationTarget) {
        const diff = (rotationTarget - piece.rotation + shape.rotations.length) % shape.rotations.length;
        if (diff === 1 || (shape.rotations.length > 2 && diff === 3)) rotatePiece(boardState, diff === 3 ? -1 : 1);
        else rotatePiece(boardState, diff > 1 ? -1 : 1);
        return;
      }
      if (piece.x < plan.column) {
        movePiece(boardState, 1);
        return;
      }
      if (piece.x > plan.column) {
        movePiece(boardState, -1);
        return;
      }
      hardDrop(boardState);
      boardState.cpu.plan = null;
    }

    function loop(timestamp){
      const now = timestamp * 0.001;
      const dt = lastTs ? Math.min(0.033, now - lastTs) : 0;
      lastTs = now;
      update(dt);
      draw();
      if (running) rafHandle = requestAnimationFrame(loop);
    }

    function draw(){
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle = '#020617';
      ctx.fillRect(0,0,canvas.width,canvas.height);
      const boardCount = boards.length || 1;
      const margin = 32;
      const infoHeight = 60;
      const availableW = canvas.width - margin * 2;
      const boardSpacing = 40;
      const widthBased = Math.floor((availableW - boardSpacing * (boardCount - 1)) / (COLS * boardCount));
      const heightRoom = canvas.height - (margin + infoHeight) - 120;
      const heightBased = Math.floor(heightRoom / VISIBLE_ROWS);
      const cellSize = Math.max(20, Math.min(48, widthBased, heightBased));
      const boardWidth = cellSize * COLS;
      const boardHeight = cellSize * VISIBLE_ROWS;
      const top = margin + infoHeight;
      boards.forEach((board, idx) => {
        const left = margin + idx * (boardWidth + boardSpacing);
        drawBoard(board, left, top, boardWidth, boardHeight, cellSize, idx, boardCount);
      });
      drawHud();
      if (infoTimer > 0 && infoMessage){
        ctx.fillStyle = `rgba(248,250,252,${Math.min(1, infoTimer)})`;
        ctx.font = '22px "M PLUS Rounded 1c", system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(infoMessage, canvas.width/2, margin + 28);
        ctx.textAlign = 'start';
      }
    }

    function drawBoard(board, left, top, width, height, cellSize, boardIndex, totalBoards){
      ctx.save();
      ctx.translate(left, top);
      drawRoundRectPath(ctx, 0, 0, width, height, 10);
      ctx.clip();
      ctx.fillStyle = '#0b1120';
      ctx.fillRect(0,0,width,height);
      if (board.boardPulse > 0){
        const glow = Math.min(1, board.boardPulse * 2.1);
        const grad = ctx.createRadialGradient(width/2, height/2, cellSize * 1.5, width/2, height/2, Math.max(width, height));
        grad.addColorStop(0, `rgba(59,130,246,${0.18 * glow})`);
        grad.addColorStop(1, 'rgba(59,130,246,0)');
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = grad;
        ctx.fillRect(0,0,width,height);
        ctx.restore();
      }
      // grid
      const animDestMask = new Set(
        (board.fallAnim?.moves || []).map(m => coordKey(m.toX, m.toY))
      );
      for (let y = 0; y < VISIBLE_ROWS; y++){
        for (let x = 0; x < COLS; x++){
          const gy = y + HIDDEN_ROWS;
          const cell = board.grid[gy][x];
          const px = x * cellSize;
          const py = y * cellSize;
          ctx.strokeStyle = 'rgba(148,163,184,0.15)';
          ctx.strokeRect(px + 0.5, py + 0.5, cellSize - 1, cellSize - 1);
          if (cell && !animDestMask.has(coordKey(x, gy))) {
            ctx.fillStyle = cell.multi ? MULTI_COLOR : (cell.garbage ? GARBAGE_COLOR : cell.color || '#94a3b8');
            ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
          }
        }
      }
      // active piece
      if (board.current && board.alive) {
        forEachPieceCell(board.current, board.current.x, board.current.y, board.current.rotation, (gx, gy, cell) => {
          if (gy < HIDDEN_ROWS || gy >= ROWS) return;
          const displayY = gy - HIDDEN_ROWS;
          if (displayY < 0 || displayY >= VISIBLE_ROWS) return;
          const px = gx * cellSize;
          const py = displayY * cellSize;
          const color = cell && (cell.multi ? MULTI_COLOR : (cell.color || '#94a3b8'));
          ctx.fillStyle = color || '#94a3b8';
          ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
          ctx.strokeStyle = 'rgba(15,23,42,0.6)';
          ctx.strokeRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
        });
      }
      drawBoardEffects(board, cellSize);
      ctx.restore();
      ctx.save();
      ctx.translate(left, top);
      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1.2;
      drawRoundRectPath(ctx, 0, 0, width, height, 10);
      ctx.stroke();
      ctx.restore();
      // side panels
      if (totalBoards === 1) {
        drawPanels(board, left + width + 10, top, cellSize);
      } else {
        drawMiniStats(board, left, top + height + 10, width);
      }
      // name tag
      ctx.fillStyle = board.alive ? '#e2e8f0' : 'rgba(226,232,240,0.4)';
      ctx.font = '16px "M PLUS Rounded 1c", system-ui';
      ctx.fillText(board.name, left, top - 8);
    }

    function drawBoardEffects(board, cellSize){
      board.effects.forEach(effect => {
        const progress = effect.time / effect.duration;
        if (progress >= 1) return;
        if (effect.type === 'burst'){
          const alpha = 1 - progress;
          const scale = 1 + progress * 0.4;
          effect.cells.forEach(cell => {
            const displayY = cell.y - HIDDEN_ROWS;
            if (displayY < 0 || displayY >= VISIBLE_ROWS) return;
            const px = cell.x * cellSize + cellSize / 2;
            const py = displayY * cellSize + cellSize / 2;
            const size = cellSize * scale - 4;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = cell.color || (cell.multi ? MULTI_COLOR : '#cbd5f5');
            ctx.beginPath();
            ctx.arc(px, py, Math.max(4, size / 2), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });
        } else if (effect.type === 'landing'){
          const displayY = effect.y - HIDDEN_ROWS;
          if (displayY < 0 || displayY >= VISIBLE_ROWS) return;
          const px = effect.x * cellSize + cellSize / 2;
          const py = displayY * cellSize + cellSize / 2;
          const radius = cellSize * (0.4 + progress * 0.9);
          ctx.save();
          ctx.globalAlpha = 1 - progress;
          ctx.strokeStyle = effect.color || 'rgba(148,197,255,0.85)';
          ctx.lineWidth = Math.max(1.2, cellSize * 0.12);
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (effect.type === 'shockwave'){
          const displayY = effect.y - HIDDEN_ROWS + 0.5;
          if (displayY < -0.5 || displayY > VISIBLE_ROWS + 0.5) return;
          const px = effect.x * cellSize + cellSize / 2;
          const py = displayY * cellSize;
          const intensity = effect.strength || 1;
          const radius = cellSize * (0.85 + progress * 3 * intensity);
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - progress) * 0.65;
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = effect.color || 'rgba(96,165,250,0.85)';
          ctx.lineWidth = Math.max(1.4, cellSize * 0.16 * (1 - progress * 0.55));
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      });
      board.floatTexts.forEach(text => {
        const progress = text.time / text.duration;
        if (progress >= 1) return;
        const alpha = 1 - progress;
        const px = (text.x + 0.5) * cellSize;
        const py = text.y * cellSize - progress * cellSize * 0.8;
        ctx.save();
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = text.color || '#f1f5f9';
        ctx.font = 'bold 18px "M PLUS Rounded 1c", system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(text.text, px, py);
        ctx.textAlign = 'start';
        ctx.restore();
      });
      if (board.fallAnim){
        const prog = Math.min(1, board.fallAnim.time / board.fallAnim.duration);
        const ease = 1 - Math.pow(1 - prog, 2);
        board.fallAnim.moves.forEach(move => {
          const startY = move.fromY - HIDDEN_ROWS;
          const endY = move.toY - HIDDEN_ROWS;
          if (endY < 0 || startY >= VISIBLE_ROWS) return;
          const px = move.toX * cellSize;
          const py = (startY + (endY - startY) * ease) * cellSize;
          const cell = move.cell;
          ctx.save();
          ctx.fillStyle = cell.multi ? MULTI_COLOR : (cell.garbage ? GARBAGE_COLOR : cell.color || '#94a3b8');
          ctx.fillRect(px + 2, py + 2, cellSize - 4, cellSize - 4);
          ctx.restore();
        });
      }
    }

    function drawPanels(board, x, y, cellSize){
      const queueBoxH = 120;
      const holdBoxH = 80;
      drawPanelBox(x, y, 120, queueBoxH, text('panel.next', 'NEXT'));
      board.queue.slice(0,3).forEach((piece, idx) => {
        drawPiecePreview(piece, x + 60, y + 26 + idx * 36, cellSize * 0.5);
      });
      drawPanelBox(x, y + queueBoxH + 12, 120, holdBoxH, text('panel.hold', 'HOLD'));
      if (board.hold) drawPiecePreview(board.hold, x + 60, y + queueBoxH + 12 + 44, cellSize * 0.6);
      drawPanelBox(x, y + queueBoxH + holdBoxH + 24, 120, 120, text('panel.stats', 'STATS'));
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px system-ui';
      const statY = y + queueBoxH + holdBoxH + 48;
      ctx.fillText(text('panel.lines', params => `Lines: ${params.value}`, { value: board.stats.lines }), x + 12, statY);
      ctx.fillText(text('panel.combo', params => `Combo: ${params.value}`, { value: board.stats.combos }), x + 12, statY + 16);
      ctx.fillText(text('panel.spark', params => `Spark: ${params.value}`, { value: board.stats.spark }), x + 12, statY + 32);
      if (currentMode !== 'ENDLESS') ctx.fillText(text('panel.attack', params => `Attack: ${params.value}`, { value: Math.floor(board.attackGauge) }), x + 12, statY + 48);
    }

    function drawPanelBox(x,y,w,h,title){
      ctx.save();
      drawRoundRectPath(ctx, x, y, w, h, 10);
      ctx.clip();
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '11px system-ui';
      ctx.fillText(title, x + 10, y + 16);
    }

    function drawMiniStats(board, x, y, width){
      ctx.save();
      drawRoundRectPath(ctx, x, y, width, 48, 10);
      ctx.clip();
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.fillRect(x, y, width, 48);
      ctx.restore();
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '12px system-ui';
      ctx.fillText(text('miniStats.lines', params => `Lines ${params.value}`, { value: board.stats.lines }), x + 12, y + 20);
      ctx.fillText(text('miniStats.comboSpark', params => `Combo ${params.combo} / Spark ${params.spark}`, { combo: board.stats.combos, spark: board.stats.spark }), x + 12, y + 36);
    }

    function drawPiecePreview(pieceProto, cx, cy, size){
      if (!pieceProto) return;
      const shapeKey = pieceProto.shape || 'I';
      const rotation = makeRotationIndex(shapeKey, pieceProto.rotation || 0);
      const rot = getRotationDefFor(shapeKey, rotation);
      const blocks = pieceProto.blocks || [];
      const blockSize = Math.max(8, size - 4);
      const offsetX = cx - (rot.width * size) / 2;
      const offsetY = cy - (rot.height * size) / 2;
      rot.cells.forEach((pos, idx) => {
        const block = blocks[idx] || blocks[blocks.length - 1] || { color: '#94a3b8' };
        const px = offsetX + pos.x * size + (size - blockSize) / 2;
        const py = offsetY + pos.y * size + (size - blockSize) / 2;
        ctx.fillStyle = block.multi ? MULTI_COLOR : (block.color || '#94a3b8');
        ctx.save();
        drawRoundRectPath(ctx, px, py, blockSize, blockSize, 6);
        ctx.fill();
        drawRoundRectPath(ctx, px, py, blockSize, blockSize, 6);
        ctx.strokeStyle = 'rgba(8,15,30,0.45)';
        ctx.stroke();
        ctx.restore();
      });
    }

    function drawHud(){
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '18px "M PLUS Rounded 1c", system-ui';
      ctx.fillText(modeLabel(currentMode), 30, 36);
    }

    function modeLabel(mode){
      if (!mode) return '';
      if (mode === 'ENDLESS') return text('modeLabels.endless', 'ENDLESS モード');
      if (mode === 'VS_CPU') return text('modeLabels.vsCpu', 'VS.RIVAL モード');
      if (mode === 'VS_2P') return text('modeLabels.vs2p', 'VS.2P モード');
      return mode;
    }

    function drawRoundRectPath(ctx, x, y, w, h, r){
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function start(){
      wrapper.inert = false;
      if (pauseStartedAt == null) return;
      if (vsCpuState) vsCpuState.matchStart += nowMs() - pauseStartedAt;
      pauseStartedAt = null;
      runMatch();
    }

    function stop(){
      wrapper.inert = true;
      if (!running) return;
      pauseStartedAt = nowMs();
      running = false;
      cancelAnimationFrame(rafHandle);
      for (const board of boards) board.inputs = createInputState();
      if (currentMode === 'VS_2P') shortcuts?.enableKey('r');
    }

    function destroy(){
      stop();
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      try { wrapper.remove(); } catch {}
    }

    draw();

    return { start, stop, destroy };
  }

  window.registerMiniGame({
    id: 'triomino_columns',
    name: 'トリオミノコラムス', nameKey: 'selection.miniexp.games.triomino_columns.name',
    description: 'トリオトスDX風の5列落ち物パズル。ラインスパーク＆マルチブロック搭載。', descriptionKey: 'selection.miniexp.games.triomino_columns.description', categoryIds: ['puzzle'],
    create
  });
})();

(function(){
  const EMPTY = 0;
  const BLACK = 1;
  const WHITE = -1;
  const WALL = 2;
  const DIRS = [
    [1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]
  ];

  const STYLE_ID = 'exothello-inline-style';

  function ensureInlineStyles(){
    if (typeof document === 'undefined') return;
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
/* Ex-Othello mini game */
.exothello-wrapper {
    display: flex;
    flex-direction: column;
    gap: 24px;
    width: min(960px, 100%);
    margin: 0 auto;
    padding: 24px 28px 40px;
    border-radius: 22px;
    background: linear-gradient(135deg, rgba(236, 253, 245, 0.92), rgba(219, 234, 254, 0.88));
    box-shadow: 0 30px 70px rgba(22, 101, 52, 0.22);
    border: 1px solid rgba(13, 148, 136, 0.18);
    backdrop-filter: blur(14px);
}

.exothello-heading {
    text-align: center;
    font-size: 28px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #064e3b;
    margin: 0;
}

.exothello-subtitle {
    margin: -6px auto 4px;
    text-align: center;
    max-width: 640px;
    color: rgba(4, 47, 46, 0.72);
    font-size: 0.95rem;
    line-height: 1.6;
}

.exothello-control-card {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 22px 24px 26px;
    border-radius: 18px;
    background: linear-gradient(140deg, rgba(13, 148, 136, 0.12), rgba(59, 130, 246, 0.08));
    box-shadow: 0 24px 50px rgba(15, 118, 110, 0.18);
    border: 1px solid rgba(14, 116, 144, 0.18);
}

.exothello-section-title {
    font-size: 1.05rem;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: 0.05em;
    text-transform: uppercase;
}

.exothello-section-description {
    margin: -8px 0 8px;
    color: rgba(15, 23, 42, 0.7);
    font-size: 0.9rem;
}

.exothello-control-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 18px;
}

.exothello-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.exothello-field__label {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(15, 23, 42, 0.68);
}

.exothello-field__control {
    width: 100%;
}

.exothello-input {
    appearance: none;
    border-radius: 14px;
    border: 1px solid rgba(14, 116, 144, 0.28);
    background: rgba(255, 255, 255, 0.92);
    color: #0f2f21;
    font-size: 0.95rem;
    font-weight: 600;
    padding: 10px 14px;
    box-shadow: 0 10px 26px rgba(15, 118, 110, 0.16);
    transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.exothello-input:focus {
    outline: none;
    border-color: rgba(15, 118, 110, 0.6);
    box-shadow: 0 12px 30px rgba(15, 118, 110, 0.26);
    transform: translateY(-1px);
}

.exothello-input--compact {
    max-width: 92px;
    text-align: center;
}

.exothello-size-control {
    display: flex;
    align-items: center;
    gap: 8px;
}

.exothello-size-multiply {
    font-weight: 700;
    color: rgba(15, 23, 42, 0.6);
}

.exothello-action-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
}

.exothello-action-bar__group {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
}

.exothello-inline-control {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 0.85rem;
    font-weight: 600;
    color: rgba(15, 23, 42, 0.75);
}

.exothello-primary {
    appearance: none;
    border: none;
    border-radius: 999px;
    padding: 12px 26px;
    font-weight: 700;
    font-size: 1rem;
    letter-spacing: 0.04em;
    color: #ecfdf5;
    background: linear-gradient(130deg, rgba(15, 118, 110, 0.95), rgba(14, 165, 233, 0.95));
    box-shadow: 0 16px 38px rgba(14, 165, 233, 0.3);
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.exothello-primary:hover,
.exothello-primary:focus-visible {
    transform: translateY(-1px);
    box-shadow: 0 20px 44px rgba(14, 165, 233, 0.38);
    outline: none;
}

.exothello-secondary {
    appearance: none;
    border-radius: 999px;
    padding: 10px 22px;
    font-weight: 600;
    font-size: 0.95rem;
    letter-spacing: 0.03em;
    color: #0f172a;
    background: rgba(255, 255, 255, 0.86);
    border: 1px solid rgba(14, 116, 144, 0.34);
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.exothello-secondary:hover,
.exothello-secondary:focus-visible {
    transform: translateY(-1px);
    background: rgba(14, 116, 144, 0.14);
    box-shadow: 0 12px 30px rgba(14, 116, 144, 0.22);
    outline: none;
}

.exothello-status-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 16px 18px;
    border-radius: 16px;
    background: linear-gradient(120deg, rgba(56, 189, 248, 0.14), rgba(16, 185, 129, 0.16));
    border: 1px solid rgba(13, 148, 136, 0.24);
    color: #0f172a;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
}

.exothello-status {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.exothello-status__message {
    font-size: 1.05rem;
    font-weight: 700;
    letter-spacing: 0.01em;
}

.exothello-status__description {
    font-size: 0.9rem;
    font-weight: 500;
    color: rgba(15, 23, 42, 0.75);
    line-height: 1.5;
}

.exothello-status__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.exothello-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(236, 254, 255, 0.9);
    border: 1px solid rgba(13, 148, 136, 0.3);
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: rgba(4, 47, 46, 0.9);
}

.exothello-scoreboard {
    display: flex;
    flex-direction: column;
    gap: 6px;
}

.exothello-scoreboard__labels {
    display: flex;
    justify-content: space-between;
    font-size: 0.84rem;
    font-weight: 600;
    color: rgba(15, 23, 42, 0.8);
}

.exothello-scoreboard__label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
}

.exothello-scoreboard__label--black::before,
.exothello-scoreboard__label--white::before {
    content: '';
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    border: 1px solid rgba(15, 23, 42, 0.4);
}

.exothello-scoreboard__label--black::before {
    background: #111;
}

.exothello-scoreboard__label--white::before {
    background: #f5f5f5;
}

.exothello-scoreboard__bar {
    position: relative;
    height: 12px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.72);
    overflow: hidden;
    box-shadow: inset 0 1px 4px rgba(31, 64, 55, 0.28);
}

.exothello-scoreboard__fill {
    position: absolute;
    top: 0;
    height: 100%;
    transition: width 0.24s ease;
}

.exothello-scoreboard__fill--black {
    left: 0;
    background: linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 64, 175, 0.85));
}

.exothello-scoreboard__fill--white {
    right: 0;
    background: linear-gradient(135deg, rgba(248, 250, 252, 0.96), rgba(226, 232, 240, 0.88));
}

.exothello-scoreboard__note {
    font-size: 0.8rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    color: rgba(15, 23, 42, 0.7);
}

.exothello-history-card {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 18px 22px;
    border-radius: 16px;
    background: linear-gradient(135deg, rgba(13, 148, 136, 0.08), rgba(59, 130, 246, 0.05));
    border: 1px solid rgba(14, 116, 144, 0.16);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.45);
}

.exothello-history-card__title {
    font-size: 0.85rem;
    letter-spacing: 0.08em;
    font-weight: 700;
    text-transform: uppercase;
    color: rgba(15, 23, 42, 0.68);
}

.exothello-history-card__controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
}

.exothello-history-card__button {
    appearance: none;
    border: none;
    border-radius: 999px;
    padding: 8px 16px;
    font-size: 0.85rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    background: rgba(15, 118, 110, 0.16);
    color: #0f172a;
    box-shadow: 0 12px 26px rgba(15, 118, 110, 0.16);
    transition: transform 0.16s ease, box-shadow 0.16s ease, background 0.16s ease;
    cursor: pointer;
}

.exothello-history-card__button:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 16px 32px rgba(15, 118, 110, 0.24);
    background: rgba(15, 118, 110, 0.24);
}

.exothello-history-card__button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    box-shadow: none;
    transform: none;
}

.exothello-history-card__position {
    font-size: 0.85rem;
    font-weight: 600;
    color: rgba(15, 23, 42, 0.76);
    min-width: 140px;
}

.exothello-history-card__detail {
    font-size: 0.8rem;
    color: rgba(15, 23, 42, 0.62);
}

.exothello-history-card__hint {
    font-size: 0.75rem;
    color: rgba(15, 23, 42, 0.54);
    line-height: 1.4;
}

.exothello-board-shell {
    padding: 24px;
    border-radius: 20px;
    background: radial-gradient(circle at top left, rgba(16, 185, 129, 0.2), rgba(13, 148, 136, 0.18));
    box-shadow: 0 32px 64px rgba(15, 118, 110, 0.28);
    display: flex;
    justify-content: center;
    align-items: center;
}

.exothello-board {
    display: block;
    border-radius: 14px;
    background: #0b6623;
    box-shadow: inset 0 0 20px rgba(0, 0, 0, 0.3);
}

.exothello-info {
    text-align: center;
    font-size: 0.85rem;
    color: rgba(15, 23, 42, 0.75);
    font-weight: 600;
    margin: 0;
}

.exothello-sandbox-card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 18px 22px;
    border-radius: 16px;
    background: linear-gradient(135deg, rgba(14, 165, 233, 0.12), rgba(99, 102, 241, 0.1));
    box-shadow: 0 22px 40px rgba(59, 130, 246, 0.18);
    border: 1px solid rgba(59, 130, 246, 0.24);
}

.exothello-subheading {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(15, 23, 42, 0.64);
}

.exothello-sandbox-mode-row {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
}

.exothello-sandbox-tools {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.exothello-sandbox-section {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.exothello-sandbox-size-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
}

.exothello-sandbox-textarea {
    min-height: 120px;
    resize: vertical;
    border-radius: 14px;
    border: 1px solid rgba(14, 116, 144, 0.28);
    background: rgba(255, 255, 255, 0.92);
    color: #0f2f21;
    font-size: 0.95rem;
    font-weight: 600;
    padding: 12px 14px;
    box-shadow: 0 10px 26px rgba(15, 118, 110, 0.16);
    transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
}

.exothello-sandbox-textarea:focus {
    outline: none;
    border-color: rgba(15, 118, 110, 0.6);
    box-shadow: 0 12px 30px rgba(15, 118, 110, 0.26);
    transform: translateY(-1px);
}

.exothello-sandbox-button-row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

.exothello-chip-button {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border-radius: 999px;
    border: 1px solid rgba(14, 116, 144, 0.3);
    background: rgba(255, 255, 255, 0.78);
    font-weight: 600;
    color: #0f2f21;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.exothello-chip-button:hover,
.exothello-chip-button:focus-visible {
    transform: translateY(-1px);
    box-shadow: 0 14px 28px rgba(15, 118, 110, 0.22);
    outline: none;
}

.exothello-chip-button--active {
    background: linear-gradient(130deg, rgba(15, 118, 110, 0.92), rgba(14, 165, 233, 0.9));
    color: #ecfdf5;
    box-shadow: 0 16px 34px rgba(15, 118, 110, 0.3);
    border-color: transparent;
}

.exothello-chip-button--tool {
    font-size: 0.85rem;
    padding: 8px 14px;
}

.exothello-tool-swatch {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 1px solid rgba(15, 23, 42, 0.35);
    display: inline-block;
}

.exothello-tool-swatch--square {
    border-radius: 4px;
}

@media (max-width: 640px) {
    .exothello-wrapper {
        padding: 20px 16px 32px;
        border-radius: 18px;
    }

    .exothello-control-card {
        padding: 18px 16px 22px;
    }

    .exothello-control-grid {
        grid-template-columns: 1fr;
    }

    .exothello-action-bar {
        justify-content: center;
    }

    .exothello-status-card {
        padding: 14px 16px;
        gap: 6px;
    }

    .exothello-status__meta {
        gap: 4px;
    }

    .exothello-scoreboard__labels {
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
    }
}
`;
    document.head.appendChild(style);
  }

  const MODE_TEXT = {
    normal: {
      label: { ja: '通常', en: 'Standard' },
      description: {
        ja: '基本のオセロルール。盤面サイズを自由にカスタマイズできます。',
        en: 'Classic Othello rules on a flexible board size.'
      }
    },
    corner_walls: {
      label: { ja: '角壁', en: 'Corner Walls' },
      description: {
        ja: '四隅が固定の壁。序盤の定石が変わるステージです。',
        en: 'Corner squares are locked as walls, reshaping opening play.'
      }
    },
    least: {
      label: { ja: '少ない方が勝ち', en: 'Low Count' },
      description: {
        ja: '最終的に石が少ないプレイヤーが勝利する変則ルールです。',
        en: 'Aim for the fewest discs to win instead of the most.'
      }
    },
    river64: {
      label: { ja: 'リバー 64×32', en: 'River 64×32' },
      description: {
        ja: '壁に挟まれた64×32の水路で長期戦を戦います。',
        en: 'Fight along a 64×32 river channel carved through solid walls.'
      }
    },
    sandbox: {
      label: { ja: 'サンドボックス', en: 'Sandbox' },
      description: {
        ja: '盤面を自由に編集して、オリジナルの局面を試せます。',
        en: 'Free-build board editor for crafting and testing layouts.'
      }
    },
    dungeon: {
      label: { ja: 'ダンジョン', en: 'Dungeon' },
      description: {
        ja: 'ランダム生成されたダンジョンで通路と部屋を制圧しましょう。',
        en: 'Battle through a procedurally carved dungeon of rooms and corridors.'
      }
    }
  };

  const VICTORY_TEXT = {
    most: { ja: '石が多い方が勝ち', en: 'Most discs win' },
    least: { ja: '石が少ない方が勝ち', en: 'Fewest discs win' }
  };

  function isDungeonFloor(tile){
    if (tile === 0) return true;
    if (tile === null || tile === undefined) return false;
    if (typeof tile === 'number') return tile === 0;
    if (typeof tile === 'string'){
      const normalized = tile.trim().toLowerCase();
      if (!normalized) return false;
      if (normalized === '0') return true;
      if (normalized === 'wall' || normalized === 'solid' || normalized === 'void' || normalized === 'blocked'){
        return false;
      }
      if (normalized === 'floor' || normalized === 'room' || normalized === 'path' || normalized === 'corridor' || normalized === 'hall' || normalized === 'hallway'){
        return true;
      }
      const numeric = Number(normalized);
      if (!Number.isNaN(numeric)) return numeric === 0;
      return false;
    }
    if (typeof tile === 'object'){
      if ('walkable' in tile && tile.walkable != null){
        return !!tile.walkable;
      }
      if ('passable' in tile && tile.passable != null){
        return !!tile.passable;
      }
      if ('solid' in tile && tile.solid != null){
        return !tile.solid;
      }
      if ('type' in tile && tile.type != null){
        return isDungeonFloor(tile.type);
      }
      if ('id' in tile && tile.id != null){
        return isDungeonFloor(tile.id);
      }
      if ('value' in tile && tile.value != null){
        return isDungeonFloor(tile.value);
      }
    }
    return false;
  }

  const MODE_CONFIGS = [
    {
      id: 'normal',
      defaultSize: { width: 8, height: 8 },
      allowSizeChange: true,
      descriptionKey: 'miniexp.games.exothello.modes.normal',
      descriptionDefault: 'Classic Othello rules on a flexible board size.',
      labelKey: 'miniexp.games.exothello.modes.normal.short',
      setup(state) {
        const width = clampSize(state.settings.width, 4, 32);
        const height = clampSize(state.settings.height, 4, 32);
        const board = createBoard(width, height, EMPTY);
        placeStandardOpening(board);
        const victory = state.settings.victory === 'least' ? 'least' : 'most';
        return Promise.resolve({ board, victory });
      }
    },
    {
      id: 'corner_walls',
      defaultSize: { width: 8, height: 8 },
      allowSizeChange: true,
      descriptionKey: 'miniexp.games.exothello.modes.cornerWalls',
      descriptionDefault: 'Corner squares are locked as walls, reshaping opening play.',
      labelKey: 'miniexp.games.exothello.modes.cornerWalls.short',
      setup(state) {
        const width = clampSize(state.settings.width, 6, 32);
        const height = clampSize(state.settings.height, 6, 32);
        const board = createBoard(width, height, EMPTY);
        placeStandardOpening(board);
        board[0][0] = WALL;
        board[0][width-1] = WALL;
        board[height-1][0] = WALL;
        board[height-1][width-1] = WALL;
        return Promise.resolve({ board, victory: state.settings.victory });
      }
    },
    {
      id: 'least',
      defaultSize: { width: 8, height: 8 },
      allowSizeChange: true,
      descriptionKey: 'miniexp.games.exothello.modes.least',
      descriptionDefault: 'Aim for the fewest discs to win instead of the most.',
      labelKey: 'miniexp.games.exothello.modes.least.short',
      setup(state) {
        const width = clampSize(state.settings.width, 6, 32);
        const height = clampSize(state.settings.height, 6, 32);
        const board = createBoard(width, height, EMPTY);
        placeStandardOpening(board);
        return Promise.resolve({ board, victory: 'least' });
      }
    },
    {
      id: 'river64',
      defaultSize: { width: 64, height: 32 },
      allowSizeChange: false,
      descriptionKey: 'miniexp.games.exothello.modes.river',
      descriptionDefault: 'Fight along a 64×32 river channel carved through solid walls.',
      labelKey: 'miniexp.games.exothello.modes.river.short',
      setup(){
        const width = 64;
        const height = 32;
        const board = createBoard(width, height, WALL);
        const channelWidth = 8;
        const margin = Math.floor((height - channelWidth) / 2);
        for (let y = margin; y < margin + channelWidth; y++){
          for (let x = 0; x < width; x++){
            board[y][x] = EMPTY;
          }
        }
        placeStandardOpening(board);
        return Promise.resolve({ board, victory: 'most' });
      }
    },
    {
      id: 'sandbox',
      defaultSize: { width: 8, height: 8 },
      allowSizeChange: true,
      descriptionKey: 'miniexp.games.exothello.modes.sandbox',
      descriptionDefault: 'Free-build board editor for crafting and testing layouts.',
      labelKey: 'miniexp.games.exothello.modes.sandbox.short',
      setup(state){
        const width = clampSize(state.settings.width, 4, 64);
        const height = clampSize(state.settings.height, 4, 64);
        const board = createBoard(width, height, EMPTY);
        return Promise.resolve({ board, victory: state.settings.victory, sandbox: true });
      }
    },
    {
      id: 'dungeon',
      defaultSize: { width: 16, height: 16 },
      allowSizeChange: true,
      descriptionKey: 'miniexp.games.exothello.modes.dungeon',
      descriptionDefault: 'Battle through a procedurally carved dungeon of rooms and corridors.',
      labelKey: 'miniexp.games.exothello.modes.dungeon.short',
      async setup(state){
        const dungeonApi = state.opts?.dungeon;
        const width = clampSize(state.settings.width, 8, 40);
        const height = clampSize(state.settings.height, 8, 40);
        if (!dungeonApi || typeof dungeonApi.generateStage !== 'function'){
          const board = createBoard(width, height, EMPTY);
          placeRandomWalls(board, Math.floor(width * height * 0.12));
          placeClusterOpening(board);
          return { board, victory: state.settings.victory };
        }
        const generated = await dungeonApi.generateStage({
          type: 'mixed',
          tilesX: width,
          tilesY: height,
          tileSize: 18
        });
        const board = createBoard(width, height, WALL);
        const floors = [];
        for (let y = 0; y < height; y++){
          for (let x = 0; x < width; x++){
            const tile = generated?.tiles?.[y]?.[x];
            if (isDungeonFloor(tile)){
              board[y][x] = EMPTY;
              floors.push({ x, y });
            }
          }
        }
        if (floors.length === 0){
          for (let y = 0; y < height; y++){
            for (let x = 0; x < width; x++){
              board[y][x] = EMPTY;
            }
          }
        }
        placeClusterOpening(board, { floors });
        return { board, victory: state.settings.victory };
      }
    }
  ];

  function clampSize(value, min, max){
    if (typeof value !== 'number' || Number.isNaN(value)) return min;
    return Math.min(Math.max(Math.floor(value), min), max);
  }

  function createBoard(width, height, fill){
    return Array.from({ length: height }, () => Array(width).fill(fill));
  }

  // Lightweight clone utility used by mini-evaluator/search
  function cloneBoard(board){
    return board.map(row => row.slice());
  }

  // ---- Pattern-based evaluation (corners/edges with walls) ----
  // Symbols used in pattern encoding (from the perspective of `color`):
  // M = my disc, O = opponent disc, E = empty, W = wall/out-of-bounds
  // Global tuning knobs (used by benchmark or advanced users)
  const TUNING = { enablePatterns: false, patternScale: 1.0, edgeParityPrefersEven: true, edgeHeuristicScale: 1.0, avoidCornerAdjacencyStrong: false, enableOpeningBook: false };

  // Structure cache keyed by static wall layout and board size.
  const __STRUCT_CACHE = new Map();

  function computeWallSignature(board){
    let s = `${board[0].length}x${board.length}|`;
    for (let y = 0; y < board.length; y++){
      const row = board[y];
      for (let x = 0; x < row.length; x++){
        s += (row[x] === WALL ? '1' : '0');
      }
      s += ':';
    }
    return s;
  }

  function isWallOrOOB(board, x, y){
    return (y < 0 || y >= board.length || x < 0 || x >= board[0].length) || board[y][x] === WALL;
  }

  // Detect blocks of consecutive blocked directions around a cell (for pseudo-corners)
  function blockedRunCount(board, x, y){
    // 8-neighborhood order clockwise starting from up
    const dirs = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
    let maxRun = 0;
    let current = 0;
    // iterate circularly twice to capture wrap-around
    for (let i = 0; i < dirs.length * 2; i++){
      const [dx, dy] = dirs[i % 8];
      const blocked = isWallOrOOB(board, x + dx, y + dy);
      if (blocked){
        current++;
        if (current > maxRun) maxRun = current;
      } else {
        current = 0;
      }
      if (i >= 8 && maxRun >= 8) break;
    }
    return maxRun;
  }

  // Analyze walls and outer boundary to identify structural corners and edges (including pseudo)
  function analyzeBoardStructure(board){
    const key = computeWallSignature(board);
    const cached = __STRUCT_CACHE.get(key);
    if (cached) return cached;

    const height = board.length;
    const width = board[0].length;

    const cornersNormal = [];
    const cornersPseudo = [];
    const edgesNormal = [];
    const edgesPseudo = [];

    // Normal corners: four outer corners if not walls
    const normalCornerCoords = [
      { x: 0, y: 0 },
      { x: width - 1, y: 0 },
      { x: 0, y: height - 1 },
      { x: width - 1, y: height - 1 }
    ];
    for (const c of normalCornerCoords){
      if (board[c.y]?.[c.x] !== WALL){
        cornersNormal.push(c);
      }
    }

    // Pseudo-corners: cells where >=3 consecutive directions around are blocked by wall/OOB
    for (let y = 0; y < height; y++){
      for (let x = 0; x < width; x++){
        if (board[y][x] === WALL) continue;
        const run = blockedRunCount(board, x, y);
        if (run >= 3){
          cornersPseudo.push({ x, y });
        }
      }
    }

    // Build normal edge segments (outer boundary), split by walls
    // Horizontal top/bottom
    const pushSegment = (segments, cells, dir, insideDX, insideDY) => {
      if (cells.length >= 2){
        segments.push({ dir, cells: cells.slice(), inside: [insideDX, insideDY] });
      }
      cells.length = 0;
    };
    // Top row (inside is +y)
    let acc = [];
    for (let x = 0; x < width; x++){
      if (board[0][x] !== WALL) acc.push({ x, y: 0 });
      else pushSegment(edgesNormal, acc, 'H', 0, 1);
    }
    pushSegment(edgesNormal, acc, 'H', 0, 1);
    // Bottom row (inside is -y)
    acc = [];
    for (let x = 0; x < width; x++){
      if (board[height - 1][x] !== WALL) acc.push({ x, y: height - 1 });
      else pushSegment(edgesNormal, acc, 'H', 0, -1);
    }
    pushSegment(edgesNormal, acc, 'H', 0, -1);
    // Left column (inside is +x)
    acc = [];
    for (let y = 0; y < height; y++){
      if (board[y][0] !== WALL) acc.push({ x: 0, y });
      else pushSegment(edgesNormal, acc, 'V', 1, 0);
    }
    pushSegment(edgesNormal, acc, 'V', 1, 0);
    // Right column (inside is -x)
    acc = [];
    for (let y = 0; y < height; y++){
      if (board[y][width - 1] !== WALL) acc.push({ x: width - 1, y });
      else pushSegment(edgesNormal, acc, 'V', -1, 0);
    }
    pushSegment(edgesNormal, acc, 'V', -1, 0);

    // Pseudo edges: straight runs adjacent to a wall strip on one side and non-wall on the other
    // Horizontal runs where the above or below is wall across the run
    for (let y = 0; y < height; y++){
      let run = [];
      let side = null; // 'up' or 'down'
      for (let x = 0; x < width; x++){
        const cell = board[y][x];
        if (cell === WALL){
          if (run.length){
            const insideDY = side === 'up' ? 1 : -1;
            pushSegment(edgesPseudo, run, 'H', 0, insideDY);
            run = [];
            side = null;
          }
          continue;
        }
        const upBlocked = isWallOrOOB(board, x, y - 1);
        const downBlocked = isWallOrOOB(board, x, y + 1);
        const newSide = upBlocked && !downBlocked ? 'up' : (downBlocked && !upBlocked ? 'down' : null);
        if (!newSide){
          if (run.length){
            const insideDY = side === 'up' ? 1 : -1;
            pushSegment(edgesPseudo, run, 'H', 0, insideDY);
            run = [];
            side = null;
          }
          continue;
        }
        if (!run.length){
          run.push({ x, y });
          side = newSide;
        } else if (side === newSide){
          run.push({ x, y });
        } else {
          const insideDY = side === 'up' ? 1 : -1;
          pushSegment(edgesPseudo, run, 'H', 0, insideDY);
          run = [{ x, y }];
          side = newSide;
        }
      }
      if (run.length){
        const insideDY = side === 'up' ? 1 : -1;
        pushSegment(edgesPseudo, run, 'H', 0, insideDY);
      }
    }
    // Vertical runs where the left or right is wall across the run
    for (let x = 0; x < width; x++){
      let run = [];
      let side = null; // 'left' or 'right'
      for (let y = 0; y < height; y++){
        const cell = board[y][x];
        if (cell === WALL){
          if (run.length){
            const insideDX = side === 'left' ? 1 : -1;
            pushSegment(edgesPseudo, run, 'V', insideDX, 0);
            run = [];
            side = null;
          }
          continue;
        }
        const leftBlocked = isWallOrOOB(board, x - 1, y);
        const rightBlocked = isWallOrOOB(board, x + 1, y);
        const newSide = leftBlocked && !rightBlocked ? 'left' : (rightBlocked && !leftBlocked ? 'right' : null);
        if (!newSide){
          if (run.length){
            const insideDX = side === 'left' ? 1 : -1;
            pushSegment(edgesPseudo, run, 'V', insideDX, 0);
            run = [];
            side = null;
          }
          continue;
        }
        if (!run.length){
          run.push({ x, y });
          side = newSide;
        } else if (side === newSide){
          run.push({ x, y });
        } else {
          const insideDX = side === 'left' ? 1 : -1;
          pushSegment(edgesPseudo, run, 'V', insideDX, 0);
          run = [{ x, y }];
          side = newSide;
        }
      }
      if (run.length){
        const insideDX = side === 'left' ? 1 : -1;
        pushSegment(edgesPseudo, run, 'V', insideDX, 0);
      }
    }

    // Build quick lookup sets
    const cornerSet = new Set();
    for (const c of cornersNormal) cornerSet.add(`${c.x},${c.y}`);
    for (const c of cornersPseudo) cornerSet.add(`${c.x},${c.y}`);

    const edgeCellToIndex = new Map();
    const edgeCellSet = new Set();
    const allEdges = edgesNormal.concat(edgesPseudo);
    for (let i = 0; i < allEdges.length; i++){
      const seg = allEdges[i];
      for (const c of seg.cells){
        const k = `${c.x},${c.y}`;
        edgeCellToIndex.set(k, i);
        edgeCellSet.add(k);
      }
    }

    const analyzed = {
      corners: {
        normal: cornersNormal,
        pseudo: cornersPseudo,
        all: cornersNormal.concat(cornersPseudo),
        set: cornerSet
      },
      edges: {
        normal: edgesNormal,
        pseudo: edgesPseudo,
        all: allEdges,
        cellToIndex: edgeCellToIndex,
        cellSet: edgeCellSet
      }
    };
    __STRUCT_CACHE.set(key, analyzed);
    return analyzed;
  }

  // 3x3 transforms (D4 group): indices mapping for rotations/reflections
  const T3 = {
    // indices 0..8 in row-major
    id:    [0,1,2,3,4,5,6,7,8],
    rot90: [6,3,0,7,4,1,8,5,2],
    rot180:[8,7,6,5,4,3,2,1,0],
    rot270:[2,5,8,1,4,7,0,3,6],
    flipH: [2,1,0,5,4,3,8,7,6],
    flipV: [6,7,8,3,4,5,0,1,2],
    flipD: [0,3,6,1,4,7,2,5,8], // main diagonal (transpose)
    flipA: [8,5,2,7,4,1,6,3,0]  // anti-diagonal
  };

  const T3_LIST = [T3.id, T3.rot90, T3.rot180, T3.rot270, T3.flipH, T3.flipV, T3.flipD, T3.flipA];

  function transform3x3(pattern, map){
    let out = '';
    for (let i = 0; i < 9; i++){
      out += pattern[map[i]];
    }
    return out;
  }

  function encodeCellFor(color, cellValue){
    if (cellValue === WALL) return 'W';
    if (cellValue === EMPTY) return 'E';
    if (cellValue === color) return 'M';
    if (cellValue === -color) return 'O';
    return 'E';
  }

  function extract3x3(board, cx, cy, color){
    let s = '';
    for (let dy = -1; dy <= 1; dy++){
      for (let dx = -1; dx <= 1; dx++){
        const x = cx + dx;
        const y = cy + dy;
        if (y < 0 || y >= board.length || x < 0 || x >= board[0].length){
          s += 'W';
        } else {
          s += encodeCellFor(color, board[y][x]);
        }
      }
    }
    return s;
  }

  function patternMatch(str, pat){
    // '.' in pattern works as wildcard
    for (let i = 0; i < pat.length; i++){
      const pc = pat[i];
      if (pc !== '.' && str[i] !== pc) return false;
    }
    return true;
  }

  // Corner 3x3 patterns with scores (wildcards allowed). Keep table compact; rely on symmetry via transforms.
  const CORNER_3x3_PATTERNS = [
    // Strong: occupying a (pseudo-)corner center (centerMustBe handles the check)
    { pattern: '.........', score: +1200, note: 'Own corner secured (center M).', centerMustBe: 'M' },
    // Opponent on X-square while center empty: creates corner-taking threat
    { pattern: '.........', score: -900, note: 'Opponent on X-square (diag) with center empty', centerMustBe: 'E', diagOnly: true }
  ];

  // Edge patterns. Strings may use '-' to indicate boundary/edge padding (treated as E/W).
  const EDGE_PATTERNS = [
    // Strong continuous ownership along edge, buffered by edge padding/wall
    { pattern: '-MMMM-', score: +300 },
    { pattern: 'WMMMM-', score: +500 },
    { pattern: '-MMMMW', score: +500 },
    // Safer near continuous sequences
    { pattern: '-MMMN-', score: +180 } // N is not used; kept for table symmetry (see below)
  ].filter(Boolean);

  // Expand with a few risk shapes commonly seen (mountain-like and traps)
  EDGE_PATTERNS.push(
    { pattern: 'EMME', score: -400 }, // mountain
    { pattern: 'EOMME', score: -420 },
    { pattern: 'EMMMO', score: -420 },
    { pattern: 'OMMO', score: -250 },
    { pattern: 'EOMO', score: -260 }
  );

  function encodeLinearFor(color, cells){
    // cells: array of {x,y}
    let s = '';
    for (const { x, y } of cells){
      s += encodeCellFor(color, board[y][x]);
    }
    return s;
  }

  function edgeTokenFor(color, cell){
    if (cell === 'B') return 'W';
    return cell;
  }

  function matchEdgePatternAt(seq, start, pat){
    // '-' in pattern matches either E or W or boundary 'B'
    for (let i = 0; i < pat.length; i++){
      const pc = pat[i];
      const sc = seq[start + i];
      if (pc === '-'){
        if (!(sc === 'E' || sc === 'W' || sc === 'B')) return false;
      } else if (pc !== '.' && sc !== pc){
        return false;
      }
    }
    return true;
  }

  function evaluateCornerPatterns(board, color, structure){
    let total = 0;
    const centers = structure?.corners?.all || [];
    if (!centers.length) return 0;
    for (const { x, y } of centers){
      if (board[y]?.[x] === WALL) continue;
      const s = extract3x3(board, x, y, color);
      // Evaluate against pattern table under all symmetries
      for (const entry of CORNER_3x3_PATTERNS){
        // Optional center constraint
        if (entry.centerMustBe){
          const centerChar = s[4];
          if (centerChar !== entry.centerMustBe) continue;
        }
        let matched = false;
        for (const map of T3_LIST){
          const t = transform3x3(s, map);
          if (entry.diagOnly){
            // Check if any of the diagonals is 'O' while center is E
            const diagOK = (t[0] === 'O' || t[2] === 'O' || t[6] === 'O' || t[8] === 'O');
            if (diagOK){ matched = true; break; }
          } else if (patternMatch(t, entry.pattern)){
            matched = true; break;
          }
        }
        if (matched){ total += entry.score; }
      }
      // Supplemental logic-based heuristics for corner shapes
      const center = s[4];
      // Extra reward if my corner piece is adjacent to multiple walls (more stable)
      if (center === 'M'){
        let wCount = 0;
        for (let i = 0; i < 9; i++) if (i !== 4 && s[i] === 'W') wCount++;
        if (wCount >= 1) total += Math.min(2, wCount) * 300;
        if (wCount >= 3) total += 600; // strong enclosure by walls
      }
      // Penalize C-plays: center empty and any orthogonal neighbor is my stone (risky)
      if (center === 'E'){
        const orth = [1,3,5,7];
        let orthM = 0;
        for (const idx of orth){ if (s[idx] === 'M') orthM++; }
        if (orthM > 0){
          total -= 1000 * orthM;
          // Wall-adjacent C is even worse if any neighbor is a wall
          let nearWall = false;
          for (let i = 0; i < 9; i++) if (i !== 4 && s[i] === 'W') { nearWall = true; break; }
          if (nearWall) total -= 500;
        }
      }
    }
    return total;
  }

  function evaluateEdgePatterns(board, color, structure){
    let total = 0;
    const segments = structure?.edges?.all || [];
    for (const seg of segments){
      if (seg.cells.length === 0) continue;
      // Build sequence with padding at both ends (boundary marker 'B')
      const padded = ['B'];
      for (const c of seg.cells){
        const ch = encodeCellFor(color, board[c.y][c.x]);
        padded.push(ch);
      }
      padded.push('B');
      // Slide windows and match patterns (both forward and reversed)
      const seq = padded.join('');
      const rseq = padded.slice().reverse().join('');
      for (const entry of EDGE_PATTERNS){
        const L = entry.pattern.length;
        for (let i = 0; i + L <= seq.length; i++){
          const window = seq.slice(i, i + L);
          const rwindow = rseq.slice(i, i + L);
          if (matchEdgePatternAt(window, 0, entry.pattern) || matchEdgePatternAt(rwindow, 0, entry.pattern)){
            total += entry.score;
          }
        }
      }
    }
    return total;
  }

  function evaluatePatternScore(board, color){
    const structure = analyzeBoardStructure(board);
    let score = 0;
    score += evaluateCornerPatterns(board, color, structure);
    score += evaluateEdgePatterns(board, color, structure);
    return score;
  }

  function placeStandardOpening(board){
    const height = board.length;
    const width = board[0].length;
    const midX = Math.floor(width / 2);
    const midY = Math.floor(height / 2);
    if (width < 2 || height < 2) return;
    const upperRow = board[midY - 1];
    const lowerRow = board[midY];

    if (upperRow){
      if (midX - 1 >= 0 && midX - 1 < upperRow.length) upperRow[midX - 1] = WHITE;
      if (midX >= 0 && midX < upperRow.length) upperRow[midX] = BLACK;
    }

    if (lowerRow){
      if (midX >= 0 && midX < lowerRow.length) lowerRow[midX] = WHITE;
      if (midX - 1 >= 0 && midX - 1 < lowerRow.length) lowerRow[midX - 1] = BLACK;
    }
  }

  function placeRandomWalls(board, count){
    const height = board.length;
    const width = board[0].length;
    let placed = 0;
    while (placed < count){
      const x = (Math.random() * width) | 0;
      const y = (Math.random() * height) | 0;
      if (board[y][x] === EMPTY){
        board[y][x] = WALL;
        placed++;
      }
    }
  }

  function placeClusterOpening(board, options = {}){
    const height = board.length;
    const width = board[0].length;
    const origins = [];
    const allowedOrigins = Array.isArray(options.floors) && options.floors.length
      ? options.floors
      : null;
    const tryPushOrigin = (x, y) => {
      if (x < 0 || y < 0 || x + 1 >= width || y + 1 >= height) return;
      const cells = [
        board[y][x], board[y][x + 1],
        board[y + 1][x], board[y + 1][x + 1]
      ];
      if (cells.every(cell => cell === EMPTY)){
        origins.push({ x, y });
      }
    };
    if (allowedOrigins){
      for (const { x, y } of allowedOrigins){
        tryPushOrigin(x, y);
      }
    }
    if (!origins.length){
      for (let y = 0; y < height - 1; y++){
        for (let x = 0; x < width - 1; x++){
          tryPushOrigin(x, y);
        }
      }
    }
    shuffle(origins);
    const origin = origins[0];
    if (!origin){
      placeStandardOpening(board);
      return;
    }
    const { x, y } = origin;
    board[y][x] = WHITE;
    board[y][x + 1] = BLACK;
    board[y + 1][x] = BLACK;
    board[y + 1][x + 1] = WHITE;
  }

  function shuffle(arr){
    for (let i = arr.length - 1; i > 0; i--){
      const j = (Math.random() * (i + 1)) | 0;
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  function legalMoves(board, color){
    const height = board.length;
    const width = board[0].length;
    const moves = [];
    for (let y = 0; y < height; y++){
      for (let x = 0; x < width; x++){
        const flips = flipsAt(board, x, y, color);
        if (flips.length > 0){
          moves.push({ x, y, flips });
        }
      }
    }
    return moves;
  }

  function flipsAt(board, x, y, color){
    const height = board.length;
    const width = board[0].length;
    if (x < 0 || y < 0 || x >= width || y >= height) return [];
    if (board[y][x] !== EMPTY) return [];
    const flips = [];
    for (const [dx, dy] of DIRS){
      let cx = x + dx;
      let cy = y + dy;
      const line = [];
      while (cx >= 0 && cy >= 0 && cx < width && cy < height){
        const cell = board[cy][cx];
        if (cell === WALL || cell === EMPTY){
          line.length = 0;
          break;
        }
        if (cell === color){
          if (line.length > 0){ flips.push(...line); }
          break;
        }
        line.push([cx, cy]);
        cx += dx;
        cy += dy;
      }
    }
    return flips;
  }

  function applyMove(board, move, color){
    board[move.y][move.x] = color;
    for (const [fx, fy] of move.flips){
      board[fy][fx] = color;
    }
  }

  function countPieces(board){
    const counts = { black: 0, white: 0, empty: 0, wall: 0 };
    for (const row of board){
      for (const cell of row){
        if (cell === BLACK) counts.black++;
        else if (cell === WHITE) counts.white++;
        else if (cell === EMPTY) counts.empty++;
        else if (cell === WALL) counts.wall++;
      }
    }
    return counts;
  }

  function countWallNeighbors(board, x, y){
    let count = 0;
    for (const [dx, dy] of DIRS){
      const nx = x + dx;
      const ny = y + dy;
      if (ny < 0 || ny >= board.length || nx < 0 || nx >= board[0].length){
        count++;
        continue;
      }
      if (board[ny][nx] === WALL){
        count++;
      }
    }
    return count;
  }

  const AXIS_PAIRS = [
    [0, 1],
    [2, 3],
    [4, 7],
    [5, 6]
  ];

  function analyzeDirection(board, x, y, dx, dy, color){
    const height = board.length;
    const width = board[0].length;
    let steps = 0;
    let opponentCount = 0;
    let nx = x + dx;
    let ny = y + dy;
    while (ny >= 0 && ny < height && nx >= 0 && nx < width){
      steps++;
      const cell = board[ny][nx];
      if (cell === WALL){
        return { status: 'blocked', steps, opponentCount };
      }
      if (cell === EMPTY){
        return { status: 'open', steps, opponentCount };
      }
      if (cell === color){
        return { status: opponentCount > 0 ? 'anchored' : 'ally', steps, opponentCount };
      }
      opponentCount++;
      nx += dx;
      ny += dy;
    }
    return { status: 'blocked', steps, opponentCount };
  }

  function directionSafetyScore(info){
    switch (info.status){
      case 'blocked':
        return 1.1 + Math.max(0, 0.35 - 0.08 * Math.max(0, info.steps - 1));
      case 'ally':
        return 0.9 - Math.min(0.5, 0.07 * Math.max(0, info.steps - 1));
      case 'anchored':
        return 1.25 - Math.min(0.45, 0.06 * Math.max(0, info.steps - 1)) + Math.min(0.9, info.opponentCount * 0.25);
      case 'open':
        return -0.95 - Math.min(0.75, 0.18 * Math.max(0, info.steps - 1));
      default:
        return 0;
    }
  }

  function scoreAxisPair(infoA, infoB){
    const safeA = infoA.status !== 'open';
    const safeB = infoB.status !== 'open';
    let score = directionSafetyScore(infoA) + directionSafetyScore(infoB);
    if (safeA && safeB){
      score += 1.2;
      if (infoA.status === 'blocked' && infoB.status === 'blocked'){
        score += 1.1;
      } else if ((infoA.status === 'anchored' || infoA.status === 'ally') && (infoB.status === 'anchored' || infoB.status === 'ally')){
        score += 0.7;
      }
    } else if (!safeA && !safeB){
      score -= 1.1;
    }
    return score;
  }

  function computeLocalSurroundStrength(board, x, y, color){
    if (!board[y] || board[y][x] !== color){
      return 0;
    }
    const height = board.length;
    const width = board[0].length;
    let wallNeighbors = 0;
    let friendlyNeighbors = 0;
    let openNeighbors = 0;
    let opponentNeighbors = 0;
    let adjacencyScore = 0;

    for (const [dx, dy] of DIRS){
      const nx = x + dx;
      const ny = y + dy;
      if (ny < 0 || ny >= height || nx < 0 || nx >= width){
        wallNeighbors++;
        adjacencyScore += 1.3;
        continue;
      }
      const cell = board[ny][nx];
      if (cell === WALL){
        wallNeighbors++;
        adjacencyScore += 1.15;
      } else if (cell === color){
        friendlyNeighbors++;
        adjacencyScore += 0.85;
      } else if (cell === -color){
        opponentNeighbors++;
        adjacencyScore -= 0.95;
      } else {
        openNeighbors++;
        adjacencyScore -= 0.55;
      }
    }

    const directionInfos = DIRS.map(([dx, dy]) => analyzeDirection(board, x, y, dx, dy, color));
    let axisScore = 0;
    let fullyClosedAxes = 0;
    let anchoredAxes = 0;
    let looseAxes = 0;

    for (const [aIndex, bIndex] of AXIS_PAIRS){
      const infoA = directionInfos[aIndex];
      const infoB = directionInfos[bIndex];
      axisScore += scoreAxisPair(infoA, infoB);
      const safeA = infoA.status !== 'open';
      const safeB = infoB.status !== 'open';
      if (safeA && safeB){
        if (infoA.status === 'blocked' && infoB.status === 'blocked'){
          fullyClosedAxes++;
        } else {
          anchoredAxes++;
        }
      } else if (!safeA || !safeB){
        looseAxes++;
      }
    }

    let surroundScore = adjacencyScore + axisScore;
    surroundScore += fullyClosedAxes * 2.2;
    surroundScore += anchoredAxes * 1.1;
    surroundScore -= looseAxes * 0.7;
    surroundScore += Math.max(0, wallNeighbors - 1) * 0.8;
    surroundScore += Math.max(0, friendlyNeighbors - 2) * 0.5;
    surroundScore -= openNeighbors * 0.4;
    surroundScore -= opponentNeighbors * 0.5;

    if (wallNeighbors >= 4){
      surroundScore += 2;
    } else if (wallNeighbors >= 3 && friendlyNeighbors >= 2){
      surroundScore += 1.5;
    }
    if (openNeighbors === 0){
      surroundScore += 1.8;
    }

    return Math.max(-12, Math.min(18, surroundScore));
  }

  function computeSurroundDelta(before, after, move, color){
    const affected = new Set();
    const add = (x, y) => {
      if (y < 0 || y >= after.length || x < 0 || x >= after[0].length) return;
      affected.add(`${x},${y}`);
    };
    add(move.x, move.y);
    for (const [fx, fy] of move.flips){
      add(fx, fy);
    }
    for (const entry of Array.from(affected)){
      const [cx, cy] = entry.split(',').map(Number);
      for (const [dx, dy] of DIRS){
        add(cx + dx, cy + dy);
      }
    }
    const beforeCache = new Map();
    const afterCache = new Map();
    const read = (cache, boardSource, x, y, pieceColor) => {
      const key = `${pieceColor}:${x},${y}`;
      if (cache.has(key)) return cache.get(key);
      const value = computeLocalSurroundStrength(boardSource, x, y, pieceColor);
      cache.set(key, value);
      return value;
    };
    let delta = 0;
    for (const entry of affected){
      const [x, y] = entry.split(',').map(Number);
      const beforeCell = before[y]?.[x];
      if (beforeCell === color){
        delta -= read(beforeCache, before, x, y, color);
      } else if (beforeCell === -color){
        delta += read(beforeCache, before, x, y, -color);
      }
      const afterCell = after[y]?.[x];
      if (afterCell === color){
        delta += read(afterCache, after, x, y, color);
      } else if (afterCell === -color){
        delta -= read(afterCache, after, x, y, -color);
      }
    }
    return delta;
  }

  function stabilityScore(board, x, y, color){
    let score = 0;
    for (const [dx, dy] of DIRS){
      const nx = x + dx;
      const ny = y + dy;
      if (ny < 0 || ny >= board.length || nx < 0 || nx >= board[0].length){
        score += 0.5;
        continue;
      }
      const cell = board[ny][nx];
      if (cell === color){
        score += 0.75;
      } else if (cell === WALL){
        score += 0.5;
      }
    }
    return score;
  }

  function createWeights(width, height, board){
    const weights = Array.from({ length: height }, () => Array(width).fill(4));
    const maxEdge = Math.max(width, height);
    const edgeBonus = Math.max(6, Math.floor(maxEdge / 3));
    const cornerBonus = edgeBonus * 4;
    for (let y = 0; y < height; y++){
      for (let x = 0; x < width; x++){
        let value = 2;
        const minDistX = Math.min(x, width - 1 - x);
        const minDistY = Math.min(y, height - 1 - y);
        const dist = Math.min(minDistX, minDistY);
        value += dist;
        if (x === 0 || y === 0 || x === width - 1 || y === height - 1){
          value += edgeBonus;
        }
        if ((x === 0 || x === width - 1) && (y === 0 || y === height - 1)){
          value += cornerBonus;
        }
        if (minDistX <= 1 && minDistY <= 1 && dist === 0){
          value -= Math.floor(edgeBonus / 2);
        }
        if (board && board[y] && board[y][x] === WALL){
          value = -Infinity;
        } else if (board){
          const walls = countWallNeighbors(board, x, y);
          value += walls * 2;
        }
        weights[y][x] = value;
      }
    }
    return weights;
  }

  function evaluateBoard(board, weights, victoryCondition){
    let score = 0;
    const height = board.length;
    const width = board[0].length;

    let whiteCount = 0;
    let blackCount = 0;
    let whiteStability = 0;
    let blackStability = 0;
    let whiteFrontier = 0;
    let blackFrontier = 0;
    let whitePotential = 0;
    let blackPotential = 0;
    let emptyCount = 0;
    let playableCount = 0;

    for (let y = 0; y < height; y++){
      for (let x = 0; x < width; x++){
        const cell = board[y][x];
        if (cell === WALL){
          continue;
        }
        playableCount++;
        if (cell === WHITE){
          const weight = weights?.[y]?.[x] ?? 0;
          score += weight;
          whiteCount++;
          whiteStability += stabilityScore(board, x, y, WHITE);
          if (isFrontierCell(board, x, y)){
            whiteFrontier++;
          }
        } else if (cell === BLACK){
          const weight = weights?.[y]?.[x] ?? 0;
          score -= weight;
          blackCount++;
          blackStability += stabilityScore(board, x, y, BLACK);
          if (isFrontierCell(board, x, y)){
            blackFrontier++;
          }
        } else if (cell === EMPTY){
          emptyCount++;
          const potential = potentialMobilityAt(board, x, y);
          whitePotential += potential.white;
          blackPotential += potential.black;
        }
      }
    }

    const phase = playableCount > 0 ? 1 - (emptyCount / playableCount) : 1;
    const mobilityWhite = legalMoves(board, WHITE).length;
    const mobilityBlack = legalMoves(board, BLACK).length;

    const discWeight = 2 + 8 * phase;
    const mobilityWeight = 3 + 6 * (1 - phase);
    const stabilityWeight = 1.5 + 6.5 * phase;
    const frontierWeight = 1 + 4 * (1 - phase);
    const potentialWeight = 1 + 3 * (1 - phase);

    const countDiff = (whiteCount - blackCount) * discWeight;
    const mobilityDiff = (mobilityWhite - mobilityBlack) * mobilityWeight;
    const stabilityDiff = (whiteStability - blackStability) * stabilityWeight;
    const frontierDiff = (blackFrontier - whiteFrontier) * frontierWeight;
    const potentialDiff = (whitePotential - blackPotential) * potentialWeight;

    score += countDiff + mobilityDiff + stabilityDiff + frontierDiff + potentialDiff;

    // Pattern-based evaluation (corner/edge shapes with walls)
    // Compute from both perspectives and take the difference (white-positive)
    if (TUNING.enablePatterns){
      const patternWeight = (0.5 + phase * 1.5) * (TUNING.patternScale ?? 1);
      try {
        const pWhite = evaluatePatternScore(board, WHITE);
        const pBlack = evaluatePatternScore(board, BLACK);
        const patternDiff = pWhite - pBlack;
        score += patternDiff * patternWeight;
      } catch (e) {
        // fail-safe: ignore pattern errors to avoid breaking gameplay
      }
    }
    return score;
  }

  function evaluateBoardForColor(board, weights, victoryCondition, color){
    const baseScore = evaluateBoard(board, weights, victoryCondition);
    return color === WHITE ? baseScore : -baseScore;
  }

  function computeStageFromCounts(counts){
    const playable = counts.black + counts.white + counts.empty;
    if (playable <= 0) return 1;
    return (playable - counts.empty) / playable;
  }

  function updateCountsAfterMove(counts, move, color){
    const flipCount = move.flips.length;
    return {
      black: counts.black + (color === BLACK ? 1 + flipCount : -flipCount),
      white: counts.white + (color === WHITE ? 1 + flipCount : -flipCount),
      empty: Math.max(0, counts.empty - 1),
      wall: counts.wall
    };
  }

  function isFrontierCell(board, x, y){
    for (const [dx, dy] of DIRS){
      const nx = x + dx;
      const ny = y + dy;
      if (ny < 0 || ny >= board.length || nx < 0 || nx >= board[0].length) continue;
      if (board[ny][nx] === EMPTY) return true;
    }
    return false;
  }

  function potentialMobilityAt(board, x, y){
    let white = 0;
    let black = 0;
    for (const [dx, dy] of DIRS){
      const nx = x + dx;
      const ny = y + dy;
      if (ny < 0 || ny >= board.length || nx < 0 || nx >= board[0].length) continue;
      const cell = board[ny][nx];
      if (cell === WHITE){
        black++;
      } else if (cell === BLACK){
        white++;
      }
    }
    return { white, black };
  }

  function oppositeColor(color){
    return color === BLACK ? WHITE : BLACK;
  }

  // (legacy weighted random choice removed)

  // ---- Mini Othello compatible helpers (for replacing AI logic) ----
  function isCornerVar(board, x, y){
    const h = board.length | 0;
    const w = (board[0]?.length) | 0;
    if (w <= 0 || h <= 0) return false;
    const isCorner = ((x === 0 || x === w - 1) && (y === 0 || y === h - 1));
    return !!isCorner && board[y]?.[x] !== WALL;
  }

  function isEdgeVar(board, x, y){
    const h = board.length | 0;
    const w = (board[0]?.length) | 0;
    const atEdge = (x === 0 || x === w - 1 || y === 0 || y === h - 1);
    return !!atEdge && board[y]?.[x] !== WALL;
  }

  function applyMoveOnBoard(srcBoard, mv, color){
    const next = cloneBoard(srcBoard);
    applyMove(next, mv, color);
    return next;
  }

  function getEmptyCount(board){
    const c = countPieces(board);
    return c.empty | 0;
  }

  // ---- Simple Othello-like evaluation (for compatibility with mini Othello) ----
  function isAdjacentToEmptyCornerClassic(board, x, y){
    const h = board.length | 0;
    const w = (board[0]?.length) | 0;
    const corners = [
      [0,0], [0,h-1], [w-1,0], [w-1,h-1]
    ];
    for (const [cx, cy] of corners){
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      if (board[cy]?.[cx] === EMPTY){
        if (Math.abs(cx - x) <= 1 && Math.abs(cy - y) <= 1 && !(cx === x && cy === y)){
          return true;
        }
      }
    }
    return false;
  }

  function evaluateMoveMini(board, weights, move, color){
    // Clone and apply to compute mobility deltas similar to games/othello.js
    const next = cloneBoard(board);
    applyMove(next, move, color);
    const myFollow = legalMoves(next, color).length;
    const oppFollow = legalMoves(next, -color).length;
    let score = 0;
    // flip count significance
    score += move.flips.length * 1.6;
    // positional weight (generalized by exothello dynamic weights)
    const wv = weights?.[move.y]?.[move.x] ?? 0;
    score += wv;
    // avoid placing next to an empty corner (classic heuristic)
    if (isAdjacentToEmptyCornerClassic(board, move.x, move.y)) score -= 15;
    // mobility preference (favor our options, restrict opponent)
    score += (myFollow - oppFollow) * 1.2;
    return score;
  }

  function evaluateBoardMiniForColor(board, aiColor, weights){
    // Lightweight board evaluator: position weights + mobility + disc balance
    let value = 0;
    let whiteCount = 0, blackCount = 0;
    for (let y = 0; y < board.length; y++){
      const row = board[y];
      for (let x = 0; x < row.length; x++){
        const v = row[x];
        const wv = weights?.[y]?.[x] ?? 0;
        if (v === WHITE){ value += wv; whiteCount++; }
        else if (v === BLACK){ value -= wv; blackCount++; }
      }
    }
    const mobility = legalMoves(board, WHITE).length - legalMoves(board, BLACK).length;
    value += mobility * 5;
    value += (whiteCount - blackCount) * 1.5;
    return (aiColor === WHITE) ? value : -value;
  }

  function miniNegamax(board, depth, currentColor, aiColor, weights, alpha, beta, deadline){
    if (deadline && Date.now() >= deadline){
      return { value: evaluateBoardMiniForColor(board, aiColor, weights), timeout: true };
    }
    if (depth <= 0){
      return { value: evaluateBoardMiniForColor(board, aiColor, weights), timeout: false };
    }
    const moves = legalMoves(board, currentColor);
    if (moves.length === 0){
      const oppMoves = legalMoves(board, -currentColor);
      if (oppMoves.length === 0){
        return { value: evaluateBoardMiniForColor(board, aiColor, weights), timeout: false };
      }
      const passRes = miniNegamax(board, depth - 1, -currentColor, aiColor, weights, -beta, -alpha, deadline);
      if (passRes.timeout) return passRes;
      return { value: -passRes.value, timeout: false };
    }
    let best = -Infinity;
    for (const mv of moves){
      const next = cloneBoard(board);
      applyMove(next, mv, currentColor);
      const child = miniNegamax(next, depth - 1, -currentColor, aiColor, weights, -beta, -alpha, deadline);
      if (child.timeout) return child;
      const score = -child.value;
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
      if (deadline && Date.now() >= deadline){
        return { value: alpha, timeout: true };
      }
    }
    return { value: best, timeout: false };
  }

  function chooseMiniWeak(moves, config, board, aiColor, weights){
    // Weighted towards worse moves using the simple mini evaluation
    if (!moves.length) return null;
    const exponent = Math.max(0.5, config.exponent ?? 2.4);
    const randomBlunderChance = Math.max(0, config.randomBlunderChance ?? 0);
    const preferSecondWhenLimited = !!config.preferSecondWhenLimited;
    if (randomBlunderChance > 0 && Math.random() < randomBlunderChance){
      return moves[(Math.random() * moves.length) | 0];
    }
    if (preferSecondWhenLimited && moves.length <= 2){
      return moves[1 % moves.length];
    }
    const scored = moves.map(mv => ({ mv, value: evaluateMoveMini(board, weights, mv, aiColor) }));
    scored.sort((a,b) => a.value - b.value); // worse to better
    let total = 0; const weightsArr = [];
    for (let i = 0; i < scored.length; i++){
      const w = Math.pow(scored.length - i, exponent);
      weightsArr.push(w); total += w;
    }
    let r = Math.random() * total;
    for (let i = 0; i < scored.length; i++){
      r -= weightsArr[i];
      if (r <= 0) return scored[i].mv;
    }
    return scored[0].mv;
  }

  // (legacy mini heuristic/search helpers removed)

  // ---- Weakest Othello HARD-equivalent move selection ----
  function evaluateMoveSabotage(board, mv, aiColor){
    const next = applyMoveOnBoard(board, mv, aiColor);
    const counts = countPieces(next);
    const oppMoves = legalMoves(next, -aiColor);
    const myMoves = legalMoves(next, aiColor);
    let value = 0;
    if (isCornerVar(board, mv.x, mv.y)) value -= 250;
    else if (isEdgeVar(board, mv.x, mv.y)) value -= 15;
    if (isAdjacentToEmptyCornerClassic(board, mv.x, mv.y)) value += 80;
    const oppCornerChances = oppMoves.filter(m => isCornerVar(board, m.x, m.y)).length;
    value += oppCornerChances * 140;
    if (oppMoves.length === 0) value -= 40;
    if (myMoves.length === 0 && oppMoves.length > 0) value += 60;
    value += (oppMoves.length - myMoves.length) * 10;
    value += (counts.black - counts.white) * 6;
    value -= mv.flips.length * 3;
    value += Math.random();
    return value;
  }

  function pickWeakMove(moves, exponent = 5, options = {}, board, aiColor, weights){
    if (!moves.length) return null;
    const { randomBlunderChance = 0, preferSecondWhenLimited = false } = options;
    if (randomBlunderChance > 0 && Math.random() < randomBlunderChance){
      return moves[(Math.random() * moves.length) | 0];
    }
    if (preferSecondWhenLimited && moves.length <= 2){
      return moves[1 % moves.length];
    }
    const scored = moves.map(mv => ({ mv, value: evaluateMoveMini(board, weights, mv, aiColor) }));
    scored.sort((a, b) => a.value - b.value);
    let total = 0; const ws = [];
    for (let i = 0; i < scored.length; i++){
      const w = Math.pow(scored.length - i, exponent);
      ws.push(w); total += w;
    }
    let r = Math.random() * total;
    for (let i = 0; i < scored.length; i++){
      r -= ws[i];
      if (r <= 0) return scored[i].mv;
    }
    return scored[0].mv;
  }

  function compareScores(playerScore, opponentScore, victoryCondition){
    if (victoryCondition === 'least'){
      if (playerScore < opponentScore) return 1;
      if (playerScore > opponentScore) return -1;
      return 0;
    }
    if (playerScore > opponentScore) return 1;
    if (playerScore < opponentScore) return -1;
    return 0;
  }

  // (legacy heuristic profile + complex evaluator removed)

  function cloneBoard(board){
    return board.map(row => row.slice());
  }

  // (legacy move ordering removed)

  // (legacy transposition key removed)

  // ---- Search tunables and helpers ----
  // (legacy search tuning removed)

  // (legacy quiescence helpers removed)

  // (legacy corner-cell helper removed)

  // (legacy noisy move generator removed)

  // (legacy quiescence search removed)

  // (legacy negamax search removed)

  // (legacy negamax root removed)

  // (legacy depth adjuster removed)

  // ---- Endgame exact reading (solve to end when empties are small) ----
  // (legacy endgame switch removed)

  // (legacy exact-solve key removed)

  // (legacy terminal evaluator removed)

  // (legacy endgame move ordering removed)

  // (legacy endgame negamax removed)

  // (legacy endgame root removed)

  // (legacy deliberate mistake picker removed)

  // (legacy chooseHeuristicMove removed)

  // (legacy chooseSearchMove removed)

  // (legacy chooseIterativeMove removed)

  const MISERE_DIFFICULTY_ROUTING = {
    VERY_EASY: 'VERY_HARD',
    EASY: 'HARD',
    NORMAL: 'NORMAL',
    HARD: 'EASY',
    VERY_HARD: 'VERY_EASY'
  };

  function resolveEffectiveDifficulty(displayDifficulty, victoryCondition){
    // Misère（石が少ない方が勝ち）のときは EASY<->HARD を入れ替え、NORMALは据え置き。
    if (victoryCondition === 'least'){
      return MISERE_DIFFICULTY_ROUTING[displayDifficulty] || displayDifficulty;
    }
    return displayDifficulty;
  }

  const DIFFICULTY_CONFIG = {
    VERY_EASY: {
      type: 'weakest_hard',
      randomTopBand: 30,
      fallbackExponent: 6.0,
      preferSecondWhenLimited: true,
      randomBlunderChance: 0.25
    },
    // EASY -> Weakest Othello HARD 相当（自滅志向）
    EASY: {
      type: 'weakest_hard',
      randomTopBand: 20,          // トップ帯の幅（othello_weak.js相当）
      fallbackExponent: 5.0,      // pickWeakMove の指数（HARD）
      preferSecondWhenLimited: true,
      randomBlunderChance: 0.15
    },
    // NORMAL -> Othello NORMAL 相当（単純ヒューリスティック）
    NORMAL: {
      type: 'othello_normal'
    },
    // HARD -> Othello HARD 相当（ミニマックス）
    HARD: {
      type: 'othello_hard',
      baseDepth: 4,
      endgameExtraDepthThreshold: 10, // 空きが10以下で+1
      timeLimitMs: 1200
    },
    VERY_HARD: {
      type: 'othello_hard',
      baseDepth: 6,
      endgameExtraDepthThreshold: 12,
      timeLimitMs: 2400
    }
  };

  // (legacy corner adjacency helpers removed)

  // ---- Opening Book (8x8, standard rules) ----
  // Lightweight opening database used only on HARD or above to make early moves instant.
  // - Active when: 8x8 board, no walls, normal victory, early stage (<= ~14 plies)
  // - Position keyed by exact board layout (no canonicalization required) and side to move
  // - Symmetry-expanded from a few principal lines generated with the engine
  // - If a book move is not legal (e.g., player deviated), we fall back to normal search

  // (opening book state removed)

  function hasAnyWalls(board){
    for (let y = 0; y < board.length; y++){
      for (let x = 0; x < board[0].length; x++){
        if (board[y][x] === WALL) return true;
      }
    }
    return false;
  }

  function isStandard8x8(board){
    return Array.isArray(board) && board.length === 8 && Array.isArray(board[0]) && board[0].length === 8;
  }

  function algebraToXY(s){
    if (!s || typeof s !== 'string') return null;
    const m = s.trim().toLowerCase().match(/^([a-h])([1-8])$/);
    if (!m) return null;
    const x = m[1].charCodeAt(0) - 97; // 'a' -> 0
    const y = parseInt(m[2], 10) - 1;  // '1' -> 0 (top-left origin)
    return { x, y };
  }

  function xyToAlgebra(x, y){
    return String.fromCharCode(97 + x) + String(1 + y);
  }

  // D8 symmetries for square boards (size n)
  const SYM8 = [
    (x, y, n) => ({ x, y }),                          // id
    (x, y, n) => ({ x: n - 1 - y, y: x }),            // rot90
    (x, y, n) => ({ x: n - 1 - x, y: n - 1 - y }),    // rot180
    (x, y, n) => ({ x: y, y: n - 1 - x }),            // rot270
    (x, y, n) => ({ x: n - 1 - x, y }),               // flipH
    (x, y, n) => ({ x, y: n - 1 - y }),               // flipV
    (x, y, n) => ({ x: y, y: x }),                    // flip main diagonal
    (x, y, n) => ({ x: n - 1 - y, y: n - 1 - x })     // flip anti-diagonal
  ];

  function transformBoardSquare(board, sym){
    const n = board.length;
    const out = createBoard(n, n, EMPTY);
    for (let y = 0; y < n; y++){
      for (let x = 0; x < n; x++){
        const t = sym(x, y, n);
        out[t.y][t.x] = board[y][x];
      }
    }
    return out;
  }

  function transformXYSquare(x, y, size, sym){
    const t = sym(x, y, size);
    return { x: t.x, y: t.y };
  }

  function boardKey8x8(board, color){
    // Key: side|8x8|cells (row-major). Cells: B,W,E,S(=wall)
    const side = color === WHITE ? 'w' : 'b';
    let s = `${side}|8x8|`;
    for (let y = 0; y < 8; y++){
      for (let x = 0; x < 8; x++){
        const v = board[y][x];
        s += (v === BLACK) ? 'B' : (v === WHITE) ? 'W' : (v === EMPTY) ? 'E' : 'S';
      }
      s += ':';
    }
    return s;
  }

  function cloneBoardApplyMoveByXY(board, x, y, color){
    const mv = legalMoves(board, color).find(m => m.x === x && m.y === y);
    if (!mv) return null;
    const next = cloneBoard(board);
    applyMove(next, mv, color);
    return next;
  }

  // Principal lines (algebraic, top-left origin). These were generated by the engine at HARD.
  // Lines start from the initial position with Black to move.
  const OPENING_LINES_ALGEBRA_8x8 = [
    // If W replies f4
    ['f5','f4','e3','d6','e6','f6','c6','c5','c4','d3','f3','b3'],
    // If W replies f6
    ['f5','f6','e6','f4','f3','d6','c6','e3','d3','c4','c5','c3'],
    // If W replies d6
    ['f5','d6','c6','f6','e6','f4','f3','c5','c4','e3','d3','c3'],
    // Default engine-continuation if no reply constraint
    ['f5','f6','e6','f4','f3','d6','c6','e3','d3','c4','c5','c3']
  ];

  function buildOpeningBook8x8(){
    const map = new Map();
    try {
      for (const line of OPENING_LINES_ALGEBRA_8x8){
        // Simulate along the line and record each position -> next move
        let b = createBoard(8, 8, EMPTY);
        placeStandardOpening(b);
        let color = BLACK;
        for (let ply = 0; ply < line.length; ply++){
          const rec = algebraToXY(line[ply]);
          if (!rec) break;
          // Record this position across all symmetries
          for (const sym of SYM8){
            const tb = transformBoardSquare(b, sym);
            const key = boardKey8x8(tb, color);
            const tmove = transformXYSquare(rec.x, rec.y, 8, sym);
            if (!map.has(key)){
              map.set(key, { x: tmove.x, y: tmove.y, ply });
            }
          }
          // Advance the position using the recommended move in original orientation
          const next = cloneBoardApplyMoveByXY(b, rec.x, rec.y, color);
          if (!next) break; // stop recording this line if it becomes illegal under some context
          b = next;
          color = -color;
        }
      }
    } catch (e){ /* graceful: if book build fails, we just skip */ }
    return map;
  }

  function ensureOpeningBook(){
    if (!__OPENING_BOOK_STATE.map){
      __OPENING_BOOK_STATE.map = buildOpeningBook8x8();
    }
    return __OPENING_BOOK_STATE.map;
  }

  function tryOpeningBookMove(board, aiColor, victoryCondition, difficulty){
    if (!TUNING.enableOpeningBook) return null;
    if (victoryCondition === 'least') return null; // Book is for standard victory assumptions
    if (!(difficulty === 'HARD' || difficulty === 'VERY_HARD')) return null;
    if (!isStandard8x8(board)) return null;
    if (hasAnyWalls(board)) return null;
    const counts = countPieces(board);
    const pliesPlayed = (counts.black + counts.white) - 4; // after standard 4 discs
    if (pliesPlayed < 0 || pliesPlayed > OPENING_MAX_PLIES) return null;
    const key = boardKey8x8(board, aiColor);
    const book = ensureOpeningBook();
    const entry = book.get(key);
    if (!entry) return null;
    // Validate against current legal moves just in case the position matches but move is not allowed
    const mv = legalMoves(board, aiColor).find(m => m.x === entry.x && m.y === entry.y);
    return mv ? { x: mv.x, y: mv.y, flips: mv.flips } : null;
  }

  function pickAIMove(board, weights, victoryCondition, difficulty, aiColor){
    const moves = legalMoves(board, aiColor);
    if (moves.length === 0) return null;
    const counts = countPieces(board);
    const effectiveDifficulty = resolveEffectiveDifficulty(difficulty, victoryCondition);
    const config = DIFFICULTY_CONFIG[effectiveDifficulty] || DIFFICULTY_CONFIG.NORMAL;
    switch (config.type){
      case 'weakest_hard': {
        const sabotage = moves.map(mv => ({ mv, value: evaluateMoveSabotage(board, mv, aiColor) }));
        sabotage.sort((a,b) => b.value - a.value);
        const topVal = sabotage[0]?.value ?? -Infinity;
        const band = Math.max(0, config.randomTopBand | 0);
        const candidates = sabotage.filter(s => (topVal - s.value) <= band);
        if (candidates.length > 0){
          return candidates[(Math.random() * candidates.length) | 0].mv;
        }
        return pickWeakMove(
          moves,
          config.fallbackExponent ?? 5.0,
          { preferSecondWhenLimited: !!config.preferSecondWhenLimited, randomBlunderChance: config.randomBlunderChance ?? 0 },
          board,
          aiColor,
          weights
        ) || moves[0];
      }
      case 'othello_normal': {
        let best = moves[0]; let bestScore = -Infinity;
        for (const mv of moves){
          const s = evaluateMoveMini(board, weights, mv, aiColor);
          if (s > bestScore){ bestScore = s; best = mv; }
        }
        return best;
      }
      case 'othello_hard': {
        let depth = Math.max(1, config.baseDepth | 0);
        const empties = counts.empty | 0;
        if (empties <= (config.endgameExtraDepthThreshold ?? 10)) depth += 1;
        const deadline = Date.now() + (config.timeLimitMs ?? 1200);
        let best = moves[0]; let bestVal = -Infinity;
        for (const mv of moves){
          const next = applyMoveOnBoard(board, mv, aiColor);
          const res = miniNegamax(next, depth - 1, -aiColor, aiColor, weights, -Infinity, Infinity, deadline);
          const val = res.timeout ? -Infinity : -res.value;
          if (val > bestVal){ bestVal = val; best = mv; }
        }
        return best;
      }
      default: {
        // fallback to simple heuristic best
        let best = moves[0]; let bestScore = -Infinity;
        for (const mv of moves){
          const s = evaluateMoveMini(board, weights, mv, aiColor);
          if (s > bestScore){ bestScore = s; best = mv; }
        }
        return best;
      }
    }
  }

  function create(root, awardXp, opts){
    ensureInlineStyles();
    const localization = (opts && opts.localization) || (typeof window !== 'undefined' && typeof window.createMiniGameLocalization
      === 'function'
      ? window.createMiniGameLocalization({ id: 'exothello' })
      : null);
    const formatText = (value, params) => {
      if (!params) return value;
      return value;
    };

    const getLocaleCode = () => {
      const raw = localization?.getLocale?.();
      if (typeof raw === 'string' && raw) return raw.toLowerCase();
      return 'en';
    };

    const pickLocalized = (entry, fallbackValue) => {
      if (!entry || typeof entry !== 'object') return fallbackValue;
      const locale = getLocaleCode();
      if (locale.startsWith('ja') && entry.ja) return entry.ja;
      if (locale.startsWith('en') && entry.en) return entry.en;
      const base = locale.split('-')[0];
      if (base && entry[base]) return entry[base];
      return entry.en || entry.ja || fallbackValue;
    };

    const getModeLabelFallback = (modeId) => {
      const entry = MODE_TEXT[modeId]?.label;
      const defaultLabel = MODE_TEXT[modeId]?.label?.en || modeId;
      return pickLocalized(entry, defaultLabel);
    };

    const getModeDescriptionFallback = (modeId) => {
      const entry = MODE_TEXT[modeId]?.description;
      const defaultDescription = MODE_TEXT[modeId]?.description?.en
        || MODE_TEXT.normal.description.en;
      return pickLocalized(entry, defaultDescription);
    };

    const getVictoryLabelFallback = (victory) => {
      const entry = VICTORY_TEXT[victory];
      const defaultLabel = VICTORY_TEXT[victory]?.en || victory;
      return pickLocalized(entry, defaultLabel);
    };

    const getColorLabelFallback = (color) => {
      const locale = getLocaleCode();
      const isBlack = color === BLACK ? 'black' : 'white';
      if (locale.startsWith('ja')) return isBlack === 'black' ? '黒' : '白';
      return isBlack === 'black' ? 'Black' : 'White';
    };

    const getParticipantLabel = (participant) => {
      const locale = getLocaleCode();
      if (participant === 'player') return locale.startsWith('ja') ? 'あなた' : 'You';
      return locale.startsWith('ja') ? 'AI' : 'AI';
    };

    const formatScoreLabel = (color, count) => {
      const locale = getLocaleCode();
      const name = getColorLabelFallback(color);
      const sep = locale.startsWith('ja') ? '：' : ': ';
      return `${name}${sep}${count}`;
    };

    let statusMessageState = { key: null, fallback: null, params: null };
    let statusDescriptionState = { key: null, fallback: null, params: null };

    const text = (key, fallback, params) => {
      if (localization && typeof localization.t === 'function') {
        return localization.t(key, fallback, params);
      }

      let result = (typeof fallback === 'function') ? fallback() : fallback;
      if (typeof result === 'string' && params) {
        result = result.replace(/\$\{?(\w+)\}?/g, (match, token) => {
          const value = params[token];
          return value !== undefined ? String(value) : match;
        });
      }
      return result ?? '';
    };
    const wrapper = document.createElement('div');
    wrapper.className = 'exothello-wrapper';
    root.appendChild(wrapper);

    const heading = document.createElement('div');
    heading.className = 'exothello-heading';
    heading.textContent = text('miniexp.games.exothello.title', 'Ex-Othello');
    wrapper.appendChild(heading);

    const headingNote = document.createElement('p');
    headingNote.className = 'exothello-subtitle';
    headingNote.textContent = text(
      'miniexp.games.exothello.subtitle',
      'Assemble your ideal ruleset and dive into a tactical Othello duel.'
    );
    wrapper.appendChild(headingNote);

    const controlPanel = document.createElement('section');
    controlPanel.className = 'exothello-control-card';
    wrapper.appendChild(controlPanel);

    const controlHeading = document.createElement('div');
    controlHeading.className = 'exothello-section-title';
    controlHeading.textContent = text('miniexp.games.exothello.controls.sectionTitle', 'Match setup');
    controlPanel.appendChild(controlHeading);

    const controlDescription = document.createElement('p');
    controlDescription.className = 'exothello-section-description';
    controlDescription.textContent = text(
      'miniexp.games.exothello.controls.sectionDescription',
      'Choose a mode, tweak the board, and set the win conditions before starting.'
    );
    controlPanel.appendChild(controlDescription);

    const controlGrid = document.createElement('div');
    controlGrid.className = 'exothello-control-grid';
    controlPanel.appendChild(controlGrid);

    const modeSelect = document.createElement('select');
    modeSelect.className = 'exothello-input';
    for (const mode of MODE_CONFIGS){
      const option = document.createElement('option');
      option.value = mode.id;
      option.textContent = text(mode.labelKey, () => getModeLabelFallback(mode.id));
      modeSelect.appendChild(option);
    }
    controlGrid.appendChild(labeled(text('miniexp.games.exothello.controls.mode', 'Mode'), modeSelect));

    const widthInput = document.createElement('input');
    widthInput.type = 'number';
    widthInput.min = '4';
    widthInput.max = '64';
    widthInput.value = '8';
    widthInput.className = 'exothello-input exothello-input--compact';
    const heightInput = document.createElement('input');
    heightInput.type = 'number';
    heightInput.min = '4';
    heightInput.max = '64';
    heightInput.value = '8';
    heightInput.className = 'exothello-input exothello-input--compact';
    const sizeContainer = document.createElement('div');
    sizeContainer.className = 'exothello-size-control';
    sizeContainer.appendChild(widthInput);
    const mul = document.createElement('span');
    mul.textContent = '×';
    mul.className = 'exothello-size-multiply';
    sizeContainer.appendChild(mul);
    sizeContainer.appendChild(heightInput);
    controlGrid.appendChild(labeled(text('miniexp.games.exothello.controls.size', 'Size'), sizeContainer));

    const victorySelect = document.createElement('select');
    victorySelect.className = 'exothello-input';
    victorySelect.appendChild(new Option(
      text('miniexp.games.exothello.controls.victoryMost', () => getVictoryLabelFallback('most')),
      'most'
    ));
    victorySelect.appendChild(new Option(
      text('miniexp.games.exothello.controls.victoryLeast', () => getVictoryLabelFallback('least')),
      'least'
    ));
    controlGrid.appendChild(labeled(text('miniexp.games.exothello.controls.victoryLabel', 'Victory'), victorySelect));

    const playerColorSelect = document.createElement('select');
    playerColorSelect.className = 'exothello-input';
    playerColorSelect.appendChild(new Option(text('miniexp.games.exothello.controls.playerBlack', 'Play Black (First)'), 'black'));
    playerColorSelect.appendChild(new Option(text('miniexp.games.exothello.controls.playerWhite', 'Play White (Second)'), 'white'));
    controlGrid.appendChild(labeled(text('miniexp.games.exothello.controls.playerColor', 'Turn Order'), playerColorSelect));

    const difficultySelect = document.createElement('select');
    difficultySelect.className = 'exothello-input';
    const difficultyOptions = [
      { value: 'VERY_EASY', key: 'miniexp.games.exothello.controls.difficultyVeryEasy', fallback: 'Very Easy' },
      { value: 'EASY', key: 'miniexp.games.exothello.controls.difficultyEasy', fallback: 'Easy' },
      { value: 'NORMAL', key: 'miniexp.games.exothello.controls.difficultyNormal', fallback: 'Normal' },
      { value: 'HARD', key: 'miniexp.games.exothello.controls.difficultyHard', fallback: 'Hard' },
      { value: 'VERY_HARD', key: 'miniexp.games.exothello.controls.difficultyVeryHard', fallback: 'Very Hard' }
    ];
    for (const optionDef of difficultyOptions){
      difficultySelect.appendChild(new Option(text(optionDef.key, optionDef.fallback), optionDef.value));
    }
    controlGrid.appendChild(labeled(text('miniexp.games.exothello.controls.difficultyLabel', 'Difficulty'), difficultySelect));

    const startButton = document.createElement('button');
    startButton.textContent = text('miniexp.games.exothello.controls.start', 'Start Game');
    startButton.className = 'exothello-button exothello-button--primary';

    const resetButton = document.createElement('button');
    resetButton.textContent = text('miniexp.games.exothello.controls.reset', 'Reset');
    resetButton.className = 'exothello-button exothello-button--ghost';
    resetButton.disabled = true;

    const actionBar = document.createElement('div');
    actionBar.className = 'exothello-action-bar';
    actionBar.appendChild(startButton);
    actionBar.appendChild(resetButton);
    controlPanel.appendChild(actionBar);

    const statusCard = document.createElement('div');
    statusCard.className = 'exothello-status-card';
    const statusBox = document.createElement('div');
    statusBox.className = 'exothello-status';
    const statusMessageEl = document.createElement('div');
    statusMessageEl.className = 'exothello-status__message';
    statusBox.appendChild(statusMessageEl);
    const statusDescriptionEl = document.createElement('div');
    statusDescriptionEl.className = 'exothello-status__description';
    statusBox.appendChild(statusDescriptionEl);
    const statusMetaEl = document.createElement('div');
    statusMetaEl.className = 'exothello-status__meta';
    const modeBadgeEl = document.createElement('span');
    modeBadgeEl.className = 'exothello-badge exothello-badge--mode';
    statusMetaEl.appendChild(modeBadgeEl);
    const victoryBadgeEl = document.createElement('span');
    victoryBadgeEl.className = 'exothello-badge exothello-badge--victory';
    statusMetaEl.appendChild(victoryBadgeEl);
    const scoreboardEl = document.createElement('div');
    scoreboardEl.className = 'exothello-scoreboard';
    const scoreboardLabelsEl = document.createElement('div');
    scoreboardLabelsEl.className = 'exothello-scoreboard__labels';
    const blackLabelEl = document.createElement('span');
    blackLabelEl.className = 'exothello-scoreboard__label exothello-scoreboard__label--black';
    const whiteLabelEl = document.createElement('span');
    whiteLabelEl.className = 'exothello-scoreboard__label exothello-scoreboard__label--white';
    scoreboardLabelsEl.appendChild(blackLabelEl);
    scoreboardLabelsEl.appendChild(whiteLabelEl);
    const scoreboardBarEl = document.createElement('div');
    scoreboardBarEl.className = 'exothello-scoreboard__bar';
    const blackFillEl = document.createElement('div');
    blackFillEl.className = 'exothello-scoreboard__fill exothello-scoreboard__fill--black';
    const whiteFillEl = document.createElement('div');
    whiteFillEl.className = 'exothello-scoreboard__fill exothello-scoreboard__fill--white';
    scoreboardBarEl.appendChild(blackFillEl);
    scoreboardBarEl.appendChild(whiteFillEl);
    const scoreboardNoteEl = document.createElement('div');
    scoreboardNoteEl.className = 'exothello-scoreboard__note';
    scoreboardEl.appendChild(scoreboardLabelsEl);
    scoreboardEl.appendChild(scoreboardBarEl);
    scoreboardEl.appendChild(scoreboardNoteEl);

    const historyCard = document.createElement('div');
    historyCard.className = 'exothello-history-card';
    const historyTitle = document.createElement('div');
    historyTitle.className = 'exothello-history-card__title';
    historyTitle.textContent = text('miniexp.games.exothello.history.title', 'Timeline controls');
    historyCard.appendChild(historyTitle);
    const historyControlsRow = document.createElement('div');
    historyControlsRow.className = 'exothello-history-card__controls';
    const historyStartButton = document.createElement('button');
    historyStartButton.type = 'button';
    historyStartButton.className = 'exothello-history-card__button';
    historyStartButton.textContent = '⏮';
    historyStartButton.title = text('miniexp.games.exothello.history.toStart', 'Jump to beginning');
    const historyPrevButton = document.createElement('button');
    historyPrevButton.type = 'button';
    historyPrevButton.className = 'exothello-history-card__button';
    historyPrevButton.textContent = '◀';
    historyPrevButton.title = text('miniexp.games.exothello.history.previous', 'Previous step');
    const historyPositionEl = document.createElement('div');
    historyPositionEl.className = 'exothello-history-card__position';
    const historyNextButton = document.createElement('button');
    historyNextButton.type = 'button';
    historyNextButton.className = 'exothello-history-card__button';
    historyNextButton.textContent = '▶';
    historyNextButton.title = text('miniexp.games.exothello.history.next', 'Next step');
    const historyEndButton = document.createElement('button');
    historyEndButton.type = 'button';
    historyEndButton.className = 'exothello-history-card__button';
    historyEndButton.textContent = '⏭';
    historyEndButton.title = text('miniexp.games.exothello.history.toEnd', 'Jump to latest');
    historyControlsRow.appendChild(historyStartButton);
    historyControlsRow.appendChild(historyPrevButton);
    historyControlsRow.appendChild(historyPositionEl);
    historyControlsRow.appendChild(historyNextButton);
    historyControlsRow.appendChild(historyEndButton);
    historyCard.appendChild(historyControlsRow);
    const historyDetailEl = document.createElement('div');
    historyDetailEl.className = 'exothello-history-card__detail';
    historyCard.appendChild(historyDetailEl);
    const historyHintEl = document.createElement('div');
    historyHintEl.className = 'exothello-history-card__hint';
    historyCard.appendChild(historyHintEl);
    statusCard.appendChild(statusBox);
    statusCard.appendChild(statusMetaEl);
    statusCard.appendChild(scoreboardEl);
    statusCard.appendChild(historyCard);
    wrapper.appendChild(statusCard);

    const boardContainer = document.createElement('div');
    boardContainer.className = 'exothello-board-shell';
    wrapper.appendChild(boardContainer);

    const canvas = document.createElement('canvas');
    canvas.className = 'exothello-board';
    canvas.style.touchAction = 'none';
    boardContainer.appendChild(canvas);
    const ctx = canvas.getContext('2d');

    const infoBox = document.createElement('div');
    infoBox.className = 'exothello-info';
    wrapper.appendChild(infoBox);

    const sandboxControls = document.createElement('div');
    sandboxControls.className = 'exothello-sandbox-card';
    sandboxControls.style.display = 'none';
    wrapper.appendChild(sandboxControls);

    const sandboxModeLabel = document.createElement('div');
    sandboxModeLabel.textContent = text('miniexp.games.exothello.sandbox.modeLabel', 'Sandbox modes');
    sandboxModeLabel.className = 'exothello-subheading';
    sandboxControls.appendChild(sandboxModeLabel);

    const sandboxModeRow = document.createElement('div');
    sandboxModeRow.className = 'exothello-sandbox-mode-row';
    sandboxControls.appendChild(sandboxModeRow);

    const sandboxEditButton = document.createElement('button');
    sandboxEditButton.type = 'button';
    sandboxEditButton.textContent = text('miniexp.games.exothello.sandbox.edit', 'Edit board');
    sandboxEditButton.className = 'exothello-chip-button';
    sandboxModeRow.appendChild(sandboxEditButton);

    const sandboxPlayButton = document.createElement('button');
    sandboxPlayButton.type = 'button';
    sandboxPlayButton.textContent = text('miniexp.games.exothello.sandbox.play', 'Play test');
    sandboxPlayButton.className = 'exothello-chip-button';
    sandboxModeRow.appendChild(sandboxPlayButton);

    const sandboxPaletteLabel = document.createElement('div');
    sandboxPaletteLabel.textContent = text('miniexp.games.exothello.sandbox.paletteLabel', 'Paint tools');
    sandboxPaletteLabel.className = 'exothello-subheading';
    sandboxControls.appendChild(sandboxPaletteLabel);

    const sandboxPaletteRow = document.createElement('div');
    sandboxPaletteRow.className = 'exothello-sandbox-tools';
    sandboxControls.appendChild(sandboxPaletteRow);

    const sandboxSizeSection = document.createElement('div');
    sandboxSizeSection.className = 'exothello-sandbox-section';
    sandboxControls.appendChild(sandboxSizeSection);

    const sandboxSizeLabel = document.createElement('div');
    sandboxSizeLabel.className = 'exothello-subheading';
    sandboxSizeLabel.textContent = text('miniexp.games.exothello.sandbox.sizeLabel', 'Board size');
    sandboxSizeSection.appendChild(sandboxSizeLabel);

    const sandboxSizeControls = document.createElement('div');
    sandboxSizeControls.className = 'exothello-sandbox-size-controls';
    sandboxSizeSection.appendChild(sandboxSizeControls);

    const sandboxWidthInput = document.createElement('input');
    sandboxWidthInput.type = 'number';
    sandboxWidthInput.min = '4';
    sandboxWidthInput.max = '64';
    sandboxWidthInput.value = '8';
    sandboxWidthInput.className = 'exothello-input exothello-input--compact';
    sandboxSizeControls.appendChild(sandboxWidthInput);

    const sandboxSizeMultiply = document.createElement('span');
    sandboxSizeMultiply.textContent = '×';
    sandboxSizeMultiply.className = 'exothello-size-multiply';
    sandboxSizeControls.appendChild(sandboxSizeMultiply);

    const sandboxHeightInput = document.createElement('input');
    sandboxHeightInput.type = 'number';
    sandboxHeightInput.min = '4';
    sandboxHeightInput.max = '64';
    sandboxHeightInput.value = '8';
    sandboxHeightInput.className = 'exothello-input exothello-input--compact';
    sandboxSizeControls.appendChild(sandboxHeightInput);

    const sandboxResizeButton = document.createElement('button');
    sandboxResizeButton.type = 'button';
    sandboxResizeButton.textContent = text('miniexp.games.exothello.sandbox.sizeApply', 'Apply size');
    sandboxResizeButton.className = 'exothello-chip-button';
    sandboxSizeControls.appendChild(sandboxResizeButton);

    const sandboxDataSection = document.createElement('div');
    sandboxDataSection.className = 'exothello-sandbox-section';
    sandboxControls.appendChild(sandboxDataSection);

    const sandboxDataLabel = document.createElement('div');
    sandboxDataLabel.className = 'exothello-subheading';
    sandboxDataLabel.textContent = text('miniexp.games.exothello.sandbox.dataLabel', 'Board data');
    sandboxDataSection.appendChild(sandboxDataLabel);

    const sandboxDataTextarea = document.createElement('textarea');
    sandboxDataTextarea.className = 'exothello-sandbox-textarea';
    sandboxDataTextarea.placeholder = text(
      'miniexp.games.exothello.sandbox.dataHint',
      'Use B for black, W for white, . for empty, # for wall.'
    );
    sandboxDataTextarea.spellcheck = false;
    sandboxDataSection.appendChild(sandboxDataTextarea);

    const sandboxDataButtons = document.createElement('div');
    sandboxDataButtons.className = 'exothello-sandbox-button-row';
    sandboxDataSection.appendChild(sandboxDataButtons);

    const sandboxImportButton = document.createElement('button');
    sandboxImportButton.type = 'button';
    sandboxImportButton.textContent = text('miniexp.games.exothello.sandbox.import', 'Import board');
    sandboxImportButton.className = 'exothello-chip-button';
    sandboxDataButtons.appendChild(sandboxImportButton);

    const sandboxExportButton = document.createElement('button');
    sandboxExportButton.type = 'button';
    sandboxExportButton.textContent = text('miniexp.games.exothello.sandbox.export', 'Export board');
    sandboxExportButton.className = 'exothello-chip-button';
    sandboxDataButtons.appendChild(sandboxExportButton);

    const sandboxToolButtons = new Map();
    const sandboxTools = [
      { id: 'empty', label: text('miniexp.games.exothello.sandbox.tool.empty', 'Erase'), preview: '#d3e8d0' },
      { id: 'black', label: text('miniexp.games.exothello.sandbox.tool.black', 'Black stone'), preview: '#0f0f0f' },
      { id: 'white', label: text('miniexp.games.exothello.sandbox.tool.white', 'White stone'), preview: '#f5f5f5' },
      { id: 'wall', label: text('miniexp.games.exothello.sandbox.tool.wall', 'Wall'), preview: '#3a3a3a' }
    ];

    for (const tool of sandboxTools){
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = tool.label;
      button.dataset.tool = tool.id;
      button.className = 'exothello-chip-button exothello-chip-button--tool';
      const swatch = document.createElement('span');
      swatch.className = 'exothello-tool-swatch';
      if (tool.id === 'wall'){
        swatch.classList.add('exothello-tool-swatch--square');
      }
      swatch.style.background = tool.preview;
      button.prepend(swatch);
      sandboxPaletteRow.appendChild(button);
      sandboxToolButtons.set(tool.id, button);
      button.addEventListener('click', () => {
        state.sandboxTool = tool.id;
        updateSandboxToolButtons();
      });
    }

    const initialBoard = createBoard(8, 8, EMPTY);

    const state = {
      opts,
      board: initialBoard,
      weights: createWeights(8, 8, initialBoard),
      turn: BLACK,
      running: false,
      ended: false,
      isSandbox: false,
      sandboxMode: null,
      sandboxTool: 'black',
      isPainting: false,
      lastMove: null,
      legal: [],
      history: [],
      historyIndex: -1,
      isReviewingHistory: false,
      settings: { width: 8, height: 8, victory: 'most' },
      modeId: 'normal',
      difficulty: 'NORMAL',
      victory: 'most',
      playerColor: BLACK,
      aiColor: WHITE,
      matchStarted: false
    };

    let pendingAiTimeout = null;
    let destroyed = false;

    const describeColor = (color) => {
      const key = color === BLACK
        ? 'miniexp.games.exothello.color.black'
        : 'miniexp.games.exothello.color.white';
      return text(key, () => getColorLabelFallback(color));
    };

    const resolveLocalized = (key, fallback, params) => {
      if (key) return text(key, fallback, params);
      if (typeof fallback === 'function') {
        try {
          return fallback(params);
        } catch {
          return '';
        }
      }
      return fallback ?? '';
    };

    function setStatus(key, fallback, params){
      statusMessageState = { key: key ?? null, fallback: fallback ?? null, params: params ?? null };
      statusMessageEl.textContent = resolveLocalized(statusMessageState.key, statusMessageState.fallback, statusMessageState.params);
    }

    function setStatusDescription(key, fallback, params){
      statusDescriptionState = { key: key ?? null, fallback: fallback ?? null, params: params ?? null };
      statusDescriptionEl.textContent = resolveLocalized(statusDescriptionState.key, statusDescriptionState.fallback, statusDescriptionState.params);
    }

    function refreshStatusTexts(){
      statusMessageEl.textContent = resolveLocalized(statusMessageState.key, statusMessageState.fallback, statusMessageState.params);
      statusDescriptionEl.textContent = resolveLocalized(statusDescriptionState.key, statusDescriptionState.fallback, statusDescriptionState.params);
    }

    function updateRuleBadges(){
      const mode = MODE_CONFIGS.find(m => m.id === state.modeId) || MODE_CONFIGS[0];
      const currentVictory = state.matchStarted || state.ended ? state.victory : state.settings.victory;
      const modeLabel = text(mode.labelKey, () => getModeLabelFallback(mode.id));
      modeBadgeEl.textContent = text(
        'miniexp.games.exothello.badge.mode',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja') ? `モード: ${modeLabel}` : `Mode: ${modeLabel}`;
        },
        { mode: modeLabel }
      );
      const victoryKeyLabel = currentVictory === 'least'
        ? 'miniexp.games.exothello.badge.victoryLeast'
        : 'miniexp.games.exothello.badge.victoryMost';
      victoryBadgeEl.textContent = text(
        victoryKeyLabel,
        () => {
          const locale = getLocaleCode();
          const label = getVictoryLabelFallback(currentVictory);
          return locale.startsWith('ja') ? `勝利条件: ${label}` : `Win: ${label}`;
        },
        { victory: getVictoryLabelFallback(currentVictory) }
      );
    }

    function updateScoreboard(counts, playerScore, aiScore){
      const total = counts.black + counts.white;
      const blackPercent = total > 0 ? Math.max(0, Math.min(100, (counts.black / total) * 100)) : 50;
      const whitePercent = 100 - blackPercent;
      blackFillEl.style.width = `${blackPercent.toFixed(1)}%`;
      whiteFillEl.style.width = `${whitePercent.toFixed(1)}%`;
      blackLabelEl.textContent = text(
        'miniexp.games.exothello.score.blackLabel',
        () => formatScoreLabel(BLACK, counts.black),
        { count: counts.black }
      );
      whiteLabelEl.textContent = text(
        'miniexp.games.exothello.score.whiteLabel',
        () => formatScoreLabel(WHITE, counts.white),
        { count: counts.white }
      );
      let note;
      if (playerScore === aiScore){
        note = text(
          'miniexp.games.exothello.score.note.tie',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja') ? '現在は同点です。' : 'The game is currently tied.';
          }
        );
      } else if (playerScore > aiScore){
        const diff = playerScore - aiScore;
        const playerColorName = describeColor(state.playerColor);
        note = text(
          'miniexp.games.exothello.score.note.youLead',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? `${getParticipantLabel('player')}（${playerColorName}）が${diff}枚リード`
              : `${getParticipantLabel('player')} (${playerColorName}) leads by ${diff}`;
          },
          { diff, color: playerColorName }
        );
      } else {
        const diff = aiScore - playerScore;
        const aiColorName = describeColor(state.aiColor);
        note = text(
          'miniexp.games.exothello.score.note.aiLead',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? `${getParticipantLabel('ai')}（${aiColorName}）が${diff}枚リード`
              : `${getParticipantLabel('ai')} (${aiColorName}) leads by ${diff}`;
          },
          { diff, color: aiColorName }
        );
      }
      scoreboardNoteEl.textContent = note;
    }

    function setButtonActive(button, active){
      if (!button) return;
      button.classList.toggle('exothello-chip-button--active', !!active);
    }

    function updateSandboxToolButtons(){
      for (const [toolId, button] of sandboxToolButtons.entries()){
        setButtonActive(button, state.sandboxTool === toolId);
      }
    }

    function updateSandboxModeButtons(){
      setButtonActive(sandboxEditButton, state.sandboxMode === 'edit');
      setButtonActive(sandboxPlayButton, state.sandboxMode === 'play');
    }

    function updateSandboxControls(){
      if (state.isSandbox){
        sandboxControls.style.display = 'flex';
        sandboxControls.style.opacity = '1';
      } else {
        sandboxControls.style.display = 'none';
        sandboxResizeButton.disabled = true;
        sandboxImportButton.disabled = true;
        sandboxExportButton.disabled = true;
        sandboxWidthInput.disabled = true;
        sandboxHeightInput.disabled = true;
        sandboxDataTextarea.readOnly = true;
        updateHistoryHint();
        return;
      }
      const width = state.board?.[0]?.length || state.settings.width || 8;
      const height = state.board?.length || state.settings.height || 8;
      sandboxWidthInput.value = String(width);
      sandboxHeightInput.value = String(height);
      const editing = state.sandboxMode === 'edit';
      sandboxWidthInput.disabled = !editing;
      sandboxHeightInput.disabled = !editing;
      sandboxResizeButton.disabled = !editing;
      sandboxImportButton.disabled = !editing;
      sandboxDataTextarea.readOnly = !editing;
      sandboxExportButton.disabled = false;
      sandboxPaletteLabel.style.opacity = state.sandboxMode === 'edit' ? '1' : '0.75';
      sandboxPaletteRow.style.opacity = state.sandboxMode === 'edit' ? '1' : '0.55';
      sandboxPaletteRow.style.pointerEvents = state.sandboxMode === 'edit' ? 'auto' : 'none';
      updateSandboxToolButtons();
      updateSandboxModeButtons();
      updateHistoryHint();
    }

    function cloneStatusState(source){
      if (!source){
        return { key: null, fallback: null, params: null };
      }
      const params = source.params && typeof source.params === 'object'
        ? { ...source.params }
        : source.params ?? null;
      return {
        key: source.key ?? null,
        fallback: source.fallback ?? null,
        params
      };
    }

    function cloneMeta(meta){
      if (!meta || typeof meta !== 'object') return {};
      const result = {};
      for (const [key, value] of Object.entries(meta)){
        if (value && typeof value === 'object' && !Array.isArray(value)){
          result[key] = { ...value };
        } else {
          result[key] = value;
        }
      }
      return result;
    }

    function boardsEqual(a, b){
      if (!a || !b) return false;
      if (a.length !== b.length) return false;
      for (let y = 0; y < a.length; y++){
        const rowA = a[y];
        const rowB = b[y];
        if (!rowA || !rowB || rowA.length !== rowB.length) return false;
        for (let x = 0; x < rowA.length; x++){
          if (rowA[x] !== rowB[x]) return false;
        }
      }
      return true;
    }

    function movesEqual(a, b){
      if (!a && !b) return true;
      if (!a || !b) return false;
      return a.x === b.x && a.y === b.y && a.color === b.color;
    }

    function captureSnapshot(meta = {}){
      return {
        board: state.board.map(row => row.slice()),
        turn: state.turn,
        running: state.running,
        matchStarted: state.matchStarted,
        ended: state.ended,
        victory: state.victory,
        playerColor: state.playerColor,
        aiColor: state.aiColor,
        lastMove: state.lastMove ? { ...state.lastMove } : null,
        modeId: state.modeId,
        meta: cloneMeta(meta),
        statusMessageState: cloneStatusState(statusMessageState),
        statusDescriptionState: cloneStatusState(statusDescriptionState)
      };
    }

    function snapshotsEquivalent(a, b){
      if (!a || !b) return false;
      return boardsEqual(a.board, b.board)
        && a.turn === b.turn
        && a.running === b.running
        && a.matchStarted === b.matchStarted
        && a.ended === b.ended
        && a.victory === b.victory
        && a.playerColor === b.playerColor
        && a.aiColor === b.aiColor
        && movesEqual(a.lastMove, b.lastMove);
    }

    function resetHistory(){
      state.history = [];
      state.historyIndex = -1;
      state.isReviewingHistory = false;
      updateHistoryControls();
    }

    function commitHistory(meta = {}){
      if (!Array.isArray(state.history)){
        state.history = [];
      }
      const isSandboxPlay = state.isSandbox && state.sandboxMode === 'play';
      if (state.historyIndex < state.history.length - 1){
        if (isSandboxPlay){
          state.history.splice(state.historyIndex + 1);
        } else {
          state.historyIndex = state.history.length - 1;
        }
      }
      const snapshot = captureSnapshot({ ...meta, nextTurn: state.turn });
      const lastSnapshot = state.history[state.history.length - 1];
      if (lastSnapshot && snapshotsEquivalent(lastSnapshot, snapshot)){
        state.history[state.history.length - 1] = snapshot;
      } else {
        state.history.push(snapshot);
      }
      state.historyIndex = state.history.length - 1;
      state.isReviewingHistory = false;
      updateHistoryControls();
      updateHistoryHint();
    }

    function restoreHistory(index){
      if (!state.history || state.history.length === 0) return;
      const target = Math.min(Math.max(index, 0), state.history.length - 1);
      const snapshot = state.history[target];
      if (!snapshot) return;
      clearAIMoveTimeout();
      state.historyIndex = target;
      state.board = snapshot.board.map(row => row.slice());
      state.turn = snapshot.turn;
      state.running = snapshot.running;
      state.matchStarted = snapshot.matchStarted !== false;
      state.ended = snapshot.ended;
      state.victory = snapshot.victory;
      state.playerColor = snapshot.playerColor;
      state.aiColor = snapshot.aiColor;
      state.lastMove = snapshot.lastMove ? { ...snapshot.lastMove } : null;
      state.modeId = snapshot.modeId ?? state.modeId;
      statusMessageState = cloneStatusState(snapshot.statusMessageState);
      statusDescriptionState = cloneStatusState(snapshot.statusDescriptionState);
      refreshStatusTexts();
      updateRuleBadges();
      updateSandboxControls();
      state.isReviewingHistory = target !== state.history.length - 1;
      state.legal = [];
      updateLegalMoves();
      resizeCanvas();
      if (!state.isReviewingHistory && state.running && !state.ended && state.turn === state.aiColor){
        scheduleAIMove(220);
      }
      updateHistoryControls();
      updateHistoryHint();
    }

    function goToHistory(index){
      if (!state.history || state.history.length === 0) return;
      restoreHistory(index);
    }

    function updateHistoryControls(){
      const total = state.history?.length ?? 0;
      const hasHistory = total > 0;
      const index = Math.min(Math.max(state.historyIndex, hasHistory ? 0 : -1), hasHistory ? total - 1 : -1);
      const live = hasHistory && index === total - 1;
      historyStartButton.disabled = !hasHistory || index <= 0;
      historyPrevButton.disabled = !hasHistory || index <= 0;
      historyNextButton.disabled = !hasHistory || index >= total - 1;
      historyEndButton.disabled = !hasHistory || index >= total - 1;
      if (!hasHistory){
        historyPositionEl.textContent = text(
          'miniexp.games.exothello.history.positionEmpty',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja') ? '履歴はまだありません。' : 'No timeline data yet.';
          }
        );
        historyDetailEl.textContent = '';
        return;
      }
      const snapshot = state.history[index];
      const stepLabel = text(
        live
          ? 'miniexp.games.exothello.history.positionLive'
          : 'miniexp.games.exothello.history.positionReview',
        () => {
          const locale = getLocaleCode();
          const base = locale.startsWith('ja')
            ? `${index + 1} / ${total} 手`
            : `Step ${index + 1} / ${total}`;
          if (live){
            return locale.startsWith('ja') ? `${base} ｜ ライブ` : `${base} · Live`;
          }
          return locale.startsWith('ja') ? `${base} ｜ 過去を再生中` : `${base} · Reviewing`;
        },
        { current: index + 1, total, live }
      );
      historyPositionEl.textContent = stepLabel;
      let detail = '';
      if (snapshot && snapshot.meta){
        const meta = snapshot.meta;
        const moveLabel = meta.move ? xyToAlgebra(meta.move.x, meta.move.y) : null;
        if (meta.event === 'move' && moveLabel){
          const key = meta.actor === 'player'
            ? 'miniexp.games.exothello.history.detail.playerMove'
            : 'miniexp.games.exothello.history.detail.aiMove';
          detail = text(key, () => {
            const locale = getLocaleCode();
            const actor = meta.actor === 'player'
              ? getParticipantLabel('player')
              : getParticipantLabel('ai');
            return locale.startsWith('ja')
              ? `${actor}が${moveLabel}に打ちました。`
              : `${actor} played ${moveLabel}.`;
          }, { move: moveLabel });
        } else if (meta.event === 'pass'){ 
          const key = meta.actor === 'player'
            ? 'miniexp.games.exothello.history.detail.playerPass'
            : 'miniexp.games.exothello.history.detail.aiPass';
          detail = text(key, () => {
            const locale = getLocaleCode();
            const actor = meta.actor === 'player'
              ? getParticipantLabel('player')
              : getParticipantLabel('ai');
            return locale.startsWith('ja')
              ? `${actor}がパスしました。`
              : `${actor} passed.`;
          });
        } else if (meta.event === 'end'){
          detail = text('miniexp.games.exothello.history.detail.end', () => {
            const locale = getLocaleCode();
            if (meta.result === 'win'){
              return locale.startsWith('ja') ? '対局終了: あなたの勝ち。' : 'Game over: You win.';
            }
            if (meta.result === 'draw'){
              return locale.startsWith('ja') ? '対局終了: 引き分け。' : 'Game over: Draw.';
            }
            return locale.startsWith('ja') ? '対局終了: あなたの負け。' : 'Game over: You lose.';
          }, { result: meta.result });
        } else if (meta.event === 'start'){
          detail = text('miniexp.games.exothello.history.detail.start', () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja') ? '初期配置が完了しました。' : 'Initial position ready.';
          });
        } else if (meta.event === 'continue'){
          const nextActor = snapshot.turn === snapshot.playerColor ? 'player' : 'ai';
          const key = nextActor === 'player'
            ? 'miniexp.games.exothello.history.detail.nextPlayer'
            : 'miniexp.games.exothello.history.detail.nextAi';
          detail = text(key, () => {
            const locale = getLocaleCode();
            const actor = nextActor === 'player'
              ? getParticipantLabel('player')
              : getParticipantLabel('ai');
            return locale.startsWith('ja')
              ? `次の手番: ${actor}`
              : `Next to move: ${actor}`;
          });
        }
      }
      historyDetailEl.textContent = detail;
    }

    function updateHistoryHint(){
      const locale = getLocaleCode();
      if (!historyHintEl) return;
      if (!state.history || state.history.length === 0){
        historyHintEl.textContent = locale.startsWith('ja')
          ? '対局を開始すると履歴が記録されます。'
          : 'Start a match to record the timeline.';
        return;
      }
      const sandboxPlay = state.isSandbox && state.sandboxMode === 'play';
      if (sandboxPlay){
        if (state.historyIndex < state.history.length - 1){
          historyHintEl.textContent = locale.startsWith('ja')
            ? 'サンドボックス: この地点から別の手を打つと未来を上書きできます。'
            : 'Sandbox: play a move here to overwrite the future timeline.';
        } else {
          historyHintEl.textContent = locale.startsWith('ja')
            ? 'サンドボックス: いつでも戻って手をやり直せます。'
            : 'Sandbox: you can rewind and change past moves.';
        }
        return;
      }
      if (state.historyIndex < state.history.length - 1){
        historyHintEl.textContent = locale.startsWith('ja')
          ? '過去を再生中: 最新の手番に戻ると対局を再開できます。'
          : 'Reviewing: jump to the latest step to resume play.';
      } else {
        historyHintEl.textContent = locale.startsWith('ja')
          ? 'タイムライン: ボタンで対局を振り返りましょう。'
          : 'Timeline: use the controls to review any move.';
      }
    }

    function ensureCanPlayFromCurrentHistory(){
      if (!state.history || state.history.length === 0) return true;
      const atLatest = state.historyIndex >= state.history.length - 1;
      if (atLatest) return true;
      if (state.isSandbox && state.sandboxMode === 'play'){
        state.history.splice(state.historyIndex + 1);
        state.historyIndex = state.history.length - 1;
        state.isReviewingHistory = false;
        updateHistoryControls();
        updateHistoryHint();
        setStatus(
          'miniexp.games.exothello.history.timelineFork',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? '未来を切り替えました: この先の手は新しい履歴として記録されます。'
              : 'Timeline forked: future moves will follow this new branch.';
          }
        );
        return true;
      }
      setStatus(
        'miniexp.games.exothello.history.liveRequired',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja')
            ? '最新の局面に戻ってから手を打ってください。'
            : 'Return to the latest position before making a move.';
        }
      );
      return false;
    }

    function clearAIMoveTimeout(){
      if (pendingAiTimeout !== null){
        try {
          clearTimeout(pendingAiTimeout);
        } catch {}
        pendingAiTimeout = null;
      }
    }

    function scheduleAIMove(delay = 160){
      clearAIMoveTimeout();
      pendingAiTimeout = setTimeout(() => {
        pendingAiTimeout = null;
        processAIMove();
      }, delay);
    }

    function isSandboxEditing(){
      return state.isSandbox && state.sandboxMode === 'edit';
    }

    function setSandboxMode(mode){
      if (!state.isSandbox) return;
      if (mode !== 'edit' && mode !== 'play') return;
      if (state.sandboxMode === mode) return;
      if (mode === 'edit'){
        clearAIMoveTimeout();
        state.sandboxMode = 'edit';
        state.running = false;
        state.matchStarted = false;
        state.ended = false;
        state.lastMove = null;
        state.legal = [];
        state.isPainting = false;
        resetHistory();
        setStatus(
          'miniexp.games.exothello.status.sandboxEditing',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? 'サンドボックス編集モード: ツールを選んで盤面をドラッグで塗りましょう。'
              : 'Sandbox edit: choose a tool and drag to paint the board.';
          }
        );
        updateSandboxControls();
        updateHistoryHint();
        draw();
        return;
      }
      const hasBlackMove = legalMoves(state.board, BLACK).length > 0;
      const hasWhiteMove = legalMoves(state.board, WHITE).length > 0;
      if (!hasBlackMove && !hasWhiteMove){
        setStatus(
          'miniexp.games.exothello.status.invalidSandbox',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? 'どちらの手番にも合法手がありません。もう一度編集してください。'
              : 'No valid moves for either side. Edit again.';
          }
        );
        return;
      }
      clearAIMoveTimeout();
      state.sandboxMode = 'play';
      state.running = true;
      state.matchStarted = true;
      state.ended = false;
      state.lastMove = null;
      state.playerColor = playerColorSelect.value === 'white' ? WHITE : BLACK;
      state.aiColor = -state.playerColor;
      state.settings.victory = victorySelect.value === 'least' ? 'least' : 'most';
      state.victory = state.settings.victory;
      updateRuleBadges();
      state.difficulty = difficultySelect.value;
      state.settings.width = state.board[0].length;
      state.settings.height = state.board.length;
      state.weights = createWeights(state.board[0].length, state.board.length, state.board);
      state.turn = state.playerColor;
      state.isPainting = false;
      resetHistory();
      updateSandboxControls();
      setStatus(
        'miniexp.games.exothello.status.continue',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja') ? '対局中です。' : 'Game in progress.';
        }
      );
      updateHistoryHint();
      updateLegalMoves();
      draw();
      checkEnd({ event: 'start' });
      if (!state.ended && state.turn === state.aiColor){
        scheduleAIMove(160);
      }
    }

    function sandboxToolValue(){
      switch (state.sandboxTool){
      case 'black': return BLACK;
      case 'white': return WHITE;
      case 'wall': return WALL;
      default: return EMPTY;
      }
    }

    const SANDBOX_MIN_SIZE = 4;
    const SANDBOX_MAX_SIZE = 64;
    const SANDBOX_EXPORT_SYMBOL = {
      [EMPTY]: '.',
      [BLACK]: 'B',
      [WHITE]: 'W',
      [WALL]: '#'
    };
    const SANDBOX_IMPORT_SYMBOL = {
      '.': EMPTY,
      '0': EMPTY,
      '-': EMPTY,
      '_': EMPTY,
      'e': EMPTY,
      'b': BLACK,
      'w': WHITE,
      '#': WALL,
      'x': WALL,
      '1': WALL,
      's': WALL
    };

    function serializeSandboxBoard(board){
      if (!Array.isArray(board) || board.length === 0) return '';
      return board
        .map(row => row.map(cell => SANDBOX_EXPORT_SYMBOL[cell] ?? '.').join(''))
        .join('\n');
    }

    function parseSandboxBoardText(raw){
      if (typeof raw !== 'string'){
        throw new Error('Board data must be text.');
      }
      const lines = raw.split(/\r?\n/).map(line => line.trim());
      const filtered = lines.filter(line => line.length > 0);
      if (!filtered.length){
        throw new Error('Board data is empty.');
      }
      const rows = [];
      let width = null;
      for (const line of filtered){
        const normalized = line.replace(/\s+/g, '');
        if (!normalized.length) continue;
        if (width == null){
          width = normalized.length;
        }
        if (normalized.length !== width){
          throw new Error('Row lengths must match.');
        }
        const row = [];
        for (const ch of normalized){
          const key = typeof ch === 'string' ? ch.toLowerCase() : ch;
          if (!Object.prototype.hasOwnProperty.call(SANDBOX_IMPORT_SYMBOL, key)){
            throw new Error(`Unsupported symbol: ${ch}`);
          }
          row.push(SANDBOX_IMPORT_SYMBOL[key]);
        }
        rows.push(row);
      }
      if (!rows.length || !width){
        throw new Error('Board data is empty.');
      }
      if (width < SANDBOX_MIN_SIZE || width > SANDBOX_MAX_SIZE){
        throw new Error(`Width must be between ${SANDBOX_MIN_SIZE} and ${SANDBOX_MAX_SIZE}.`);
      }
      if (rows.length < SANDBOX_MIN_SIZE || rows.length > SANDBOX_MAX_SIZE){
        throw new Error(`Height must be between ${SANDBOX_MIN_SIZE} and ${SANDBOX_MAX_SIZE}.`);
      }
      return rows;
    }

    function applySandboxBoard(board){
      state.board = board;
      state.settings.width = board[0].length;
      state.settings.height = board.length;
      state.weights = createWeights(board[0].length, board.length, board);
      state.lastMove = null;
      state.legal = [];
      state.running = false;
      state.matchStarted = false;
      state.ended = false;
      state.turn = BLACK;
      state.isPainting = false;
      state.isSandbox = true;
      state.sandboxMode = 'edit';
    }

    function resizeSandboxBoard(width, height){
      const currentWidth = state.board[0].length;
      const currentHeight = state.board.length;
      if (width === currentWidth && height === currentHeight){
        return false;
      }
      const newBoard = createBoard(width, height, EMPTY);
      const copyWidth = Math.min(width, currentWidth);
      const copyHeight = Math.min(height, currentHeight);
      for (let y = 0; y < copyHeight; y++){
        for (let x = 0; x < copyWidth; x++){
          newBoard[y][x] = state.board[y][x];
        }
      }
      applySandboxBoard(newBoard);
      return true;
    }

    function paintSandboxCell(x, y){
      if (!isSandboxEditing()) return;
      const height = state.board.length;
      const width = state.board[0].length;
      if (x < 0 || y < 0 || x >= width || y >= height) return;
      const targetValue = sandboxToolValue();
      if (state.board[y][x] !== targetValue){
        state.board[y][x] = targetValue;
        state.lastMove = null;
        draw();
      }
    }

    function handleSandboxResize(){
      if (!state.isSandbox) return;
      const desiredWidth = clampSize(parseInt(sandboxWidthInput.value, 10) || state.board[0].length, SANDBOX_MIN_SIZE, SANDBOX_MAX_SIZE);
      const desiredHeight = clampSize(parseInt(sandboxHeightInput.value, 10) || state.board.length, SANDBOX_MIN_SIZE, SANDBOX_MAX_SIZE);
      sandboxWidthInput.value = String(desiredWidth);
      sandboxHeightInput.value = String(desiredHeight);
      const changed = resizeSandboxBoard(desiredWidth, desiredHeight);
      updateSandboxControls();
      if (!changed){
        setStatus(
          'miniexp.games.exothello.status.sandboxResizeUnchanged',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? `盤面サイズは既に ${desiredWidth}×${desiredHeight} です。`
              : `Board size is already ${desiredWidth}×${desiredHeight}.`;
          },
          { width: desiredWidth, height: desiredHeight }
        );
        return;
      }
      resizeCanvas();
      draw();
      setStatus(
        'miniexp.games.exothello.status.sandboxResized',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja')
            ? `盤面サイズを ${desiredWidth}×${desiredHeight} に更新しました。`
            : `Board size updated to ${desiredWidth}×${desiredHeight}.`;
        },
        { width: desiredWidth, height: desiredHeight }
      );
    }

    function handleSandboxImport(){
      if (!state.isSandbox) return;
      const raw = sandboxDataTextarea.value;
      if (!raw || !raw.trim()){
        const locale = getLocaleCode();
        const reason = locale.startsWith('ja')
          ? '盤面データが入力されていません。'
          : 'No board data provided.';
        setStatus(
          'miniexp.games.exothello.status.sandboxImportError',
          () => locale.startsWith('ja')
            ? `盤面データの読み込みに失敗しました: ${reason}`
            : `Failed to import board data: ${reason}`,
          { message: reason }
        );
        return;
      }
      try {
        const board = parseSandboxBoardText(raw);
        applySandboxBoard(board);
        updateSandboxControls();
        resizeCanvas();
        draw();
        setStatus(
          'miniexp.games.exothello.status.sandboxImported',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? `盤面データを読み込みました (${board[0].length}×${board.length})。`
              : `Imported board data (${board[0].length}×${board.length}).`;
          },
          { width: board[0].length, height: board.length }
        );
      } catch (error){
        const message = error && error.message ? String(error.message) : (
          getLocaleCode().startsWith('ja')
            ? '形式を確認してください。'
            : 'Please verify the format.'
        );
        setStatus(
          'miniexp.games.exothello.status.sandboxImportError',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? `盤面データの読み込みに失敗しました: ${message}`
              : `Failed to import board data: ${message}`;
          },
          { message }
        );
      }
    }

    async function handleSandboxExport(){
      if (!state.isSandbox) return;
      const data = serializeSandboxBoard(state.board);
      sandboxDataTextarea.value = data;
      let copied = false;
      if (navigator && navigator.clipboard && typeof navigator.clipboard.writeText === 'function'){
        try {
          await navigator.clipboard.writeText(data);
          copied = true;
        } catch (error){
          copied = false;
        }
      }
      if (!copied){
        try {
          sandboxDataTextarea.focus();
          sandboxDataTextarea.select();
        } catch {}
      }
      setStatus(
        copied
          ? 'miniexp.games.exothello.status.sandboxExportCopied'
          : 'miniexp.games.exothello.status.sandboxExported',
        () => {
          const locale = getLocaleCode();
          if (copied){
            return locale.startsWith('ja')
              ? '盤面データをコピーしました。'
              : 'Board data copied to clipboard.';
          }
          return locale.startsWith('ja')
            ? '盤面データを出力しました。必要に応じてコピーしてください。'
            : 'Board data exported. Copy it from the text area if needed.';
        }
      );
    }

    function labeled(labelText, element){
      const wrapper = document.createElement('label');
      wrapper.className = 'exothello-field';
      const span = document.createElement('span');
      span.className = 'exothello-field__label';
      span.textContent = labelText;
      wrapper.appendChild(span);
      if (element && element.classList){
        element.classList.add('exothello-field__control');
      }
      wrapper.appendChild(element);
      return wrapper;
    }

    function syncControlsWithMode(){
      const mode = MODE_CONFIGS.find(m => m.id === modeSelect.value) || MODE_CONFIGS[0];
      const sizeDisabled = !mode.allowSizeChange;
      widthInput.disabled = sizeDisabled;
      heightInput.disabled = sizeDisabled;
      if (sizeDisabled){
        widthInput.value = mode.defaultSize.width;
        heightInput.value = mode.defaultSize.height;
      }
      if (mode.id === 'least'){
        victorySelect.value = 'least';
      }
      victorySelect.disabled = mode.id === 'least';
      if (state.matchStarted) return;
      if (mode.id === 'sandbox'){
        setStatusDescription(
          'miniexp.games.exothello.status.sandboxHint',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja')
              ? 'サンドボックス: 編集モードで盤面をペイントし、プレイモードでテストできます。'
              : 'Sandbox: paint walls and stones in Edit mode, then switch to Play to test.';
          }
        );
      } else {
        setStatusDescription(mode.descriptionKey, () => getModeDescriptionFallback(mode.id));
      }
      updateRuleBadges();
      if (!state.running && !state.ended){
        setStatus(null, '');
      }
    }

    function updateSettingsFromControls(force = false){
      if (force !== true && state.matchStarted) return;
      state.modeId = modeSelect.value;
      state.settings.width = parseInt(widthInput.value, 10) || 8;
      state.settings.height = parseInt(heightInput.value, 10) || 8;
      state.settings.victory = victorySelect.value === 'least' ? 'least' : 'most';
      state.difficulty = difficultySelect.value;
      state.playerColor = playerColorSelect.value === 'white' ? WHITE : BLACK;
      state.aiColor = -state.playerColor;
      updateSandboxControls();
      updateRuleBadges();
    }

    function updateLegalMoves(){
      if (!state.running || state.ended){
        state.legal = [];
        return;
      }
      if (state.turn === state.playerColor){
        state.legal = legalMoves(state.board, state.playerColor);
      } else {
        state.legal = [];
      }
    }

    function resizeCanvas(){
      const width = state.board[0].length;
      const height = state.board.length;
      const maxPixel = 640;
      const size = Math.max(6, Math.floor(Math.min(maxPixel / width, maxPixel / height)));
      canvas.width = width * size;
      canvas.height = height * size;
      canvas.style.width = canvas.width + 'px';
      canvas.style.height = canvas.height + 'px';
      draw();
    }

    function draw(){
      if (!ctx) return;
      const width = state.board[0].length;
      const height = state.board.length;
      const cellSize = canvas.width / width;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0b6623';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x++){
        ctx.beginPath();
        ctx.moveTo(x * cellSize + 0.5, 0);
        ctx.lineTo(x * cellSize + 0.5, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y++){
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize + 0.5);
        ctx.lineTo(canvas.width, y * cellSize + 0.5);
        ctx.stroke();
      }
      const legalSet = new Set(state.legal.map(mv => `${mv.x},${mv.y}`));
      for (let y = 0; y < height; y++){
        for (let x = 0; x < width; x++){
          const cell = state.board[y][x];
          const px = x * cellSize;
          const py = y * cellSize;
          if (cell === WALL){
            ctx.fillStyle = '#2d2d2d';
            ctx.fillRect(px, py, cellSize, cellSize);
            ctx.strokeStyle = '#555';
            ctx.strokeRect(px + 1, py + 1, cellSize - 2, cellSize - 2);
            continue;
          }
          if (legalSet.has(`${x},${y}`) && state.turn === state.playerColor && state.running){
            ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.beginPath();
            ctx.arc(px + cellSize / 2, py + cellSize / 2, cellSize * 0.28, 0, Math.PI * 2);
            ctx.fill();
          }
          if (cell === EMPTY) continue;
          ctx.beginPath();
          ctx.fillStyle = cell === BLACK ? '#111' : '#f5f5f5';
          ctx.strokeStyle = '#000';
          ctx.lineWidth = cellSize * 0.05;
          ctx.arc(px + cellSize / 2, py + cellSize / 2, cellSize * 0.38, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (state.lastMove && state.lastMove.x === x && state.lastMove.y === y){
            ctx.beginPath();
            ctx.strokeStyle = '#ffde59';
            ctx.lineWidth = cellSize * 0.07;
            ctx.arc(px + cellSize / 2, py + cellSize / 2, cellSize * 0.18, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      const counts = countPieces(state.board);
      const playerScore = state.playerColor === BLACK ? counts.black : counts.white;
      const aiScore = state.aiColor === BLACK ? counts.black : counts.white;
      const isPlayerTurn = state.running && !state.ended && state.turn === state.playerColor;
      const isAiTurn = state.running && !state.ended && state.turn === state.aiColor;
      const turnText = state.ended
        ? text('miniexp.games.exothello.turn.ended', 'Game over')
        : isPlayerTurn
          ? text('miniexp.games.exothello.turn.player', 'Your turn')
          : isAiTurn
            ? text('miniexp.games.exothello.turn.ai', 'AI thinking')
            : text('miniexp.games.exothello.turn.waiting', 'Waiting');
      const victoryKey = state.victory === 'least'
        ? 'miniexp.games.exothello.victoryCondition.least'
        : 'miniexp.games.exothello.victoryCondition.most';
      updateScoreboard(counts, playerScore, aiScore);
      const victoryLabel = text(victoryKey, () => getVictoryLabelFallback(state.victory));
      const locale = getLocaleCode();
      const separator = locale.startsWith('ja') ? ' ｜ ' : ' · ';
      const colon = locale.startsWith('ja') ? '：' : ': ';
      const playerSegment = text(
        'miniexp.games.exothello.info.player',
        () => `${getParticipantLabel('player')} (${describeColor(state.playerColor)})${colon}${playerScore}`,
        {
          color: describeColor(state.playerColor),
          count: playerScore
        }
      );
      const aiSegment = text(
        'miniexp.games.exothello.info.ai',
        () => `${getParticipantLabel('ai')} (${describeColor(state.aiColor)})${colon}${aiScore}`,
        {
          color: describeColor(state.aiColor),
          count: aiScore
        }
      );
      const totalsSegment = text(
        'miniexp.games.exothello.info.totals',
        () => `${formatScoreLabel(BLACK, counts.black)} / ${formatScoreLabel(WHITE, counts.white)}`,
        {
          black: counts.black,
          white: counts.white
        }
      );
      const victorySegment = text(
        'miniexp.games.exothello.info.victory',
        () => (locale.startsWith('ja') ? `勝利条件${colon}${victoryLabel}` : `Win${colon}${victoryLabel}`),
        { victory: victoryLabel }
      );
      infoBox.textContent = [turnText, victorySegment, playerSegment, aiSegment, totalsSegment].join(separator);
    }

    function findMove(x, y){
      return state.legal.find(mv => mv.x === x && mv.y === y) || null;
    }

    function getCellFromEvent(event){
      const rect = canvas.getBoundingClientRect();
      const width = state.board[0].length;
      const height = state.board.length;
      const cellSizeX = canvas.width / width;
      const cellSizeY = canvas.height / height;
      const x = Math.floor((event.clientX - rect.left) / cellSizeX);
      const y = Math.floor((event.clientY - rect.top) / cellSizeY);
      if (x < 0 || y < 0 || x >= width || y >= height) return null;
      return { x, y };
    }

    function handleCanvasClick(event){
      const cell = getCellFromEvent(event);
      if (!cell) return;
      if (isSandboxEditing()){
        paintSandboxCell(cell.x, cell.y);
        return;
      }
      if (!state.running || state.turn !== state.playerColor || state.ended) return;
      if (!ensureCanPlayFromCurrentHistory()) return;
      const mv = findMove(cell.x, cell.y);
      if (!mv) return;
      applyMove(state.board, mv, state.playerColor);
      state.lastMove = { x: cell.x, y: cell.y, color: state.playerColor };
      state.turn = state.aiColor;
      updateLegalMoves();
      draw();
      checkEnd({ event: 'move', actor: 'player', move: { x: cell.x, y: cell.y } });
      if (!state.ended){
        scheduleAIMove(150);
      }
    }

    function handlePointerDown(event){
      if (!isSandboxEditing()) return;
      if (typeof event.button === 'number' && event.button !== 0) return;
      const cell = getCellFromEvent(event);
      if (!cell) return;
      state.isPainting = true;
      if (typeof event.pointerId === 'number' && typeof canvas.setPointerCapture === 'function'){
        try { canvas.setPointerCapture(event.pointerId); } catch {}
      }
      paintSandboxCell(cell.x, cell.y);
      event.preventDefault();
    }

    function handlePointerMove(event){
      if (!state.isPainting) return;
      const cell = getCellFromEvent(event);
      if (!cell) return;
      paintSandboxCell(cell.x, cell.y);
      event.preventDefault();
    }

    function stopPainting(event){
      if (event && typeof event.pointerId === 'number' && typeof canvas.releasePointerCapture === 'function'){
        try { canvas.releasePointerCapture(event.pointerId); } catch {}
      }
      state.isPainting = false;
    }

    function handleSandboxEditClick(){
      setSandboxMode('edit');
    }

    function handleSandboxPlayClick(){
      setSandboxMode('play');
    }

    function processAIMove(){
      if (pendingAiTimeout !== null){
        pendingAiTimeout = null;
      }
      if (state.ended || !state.running || state.turn !== state.aiColor) return;
      if (state.history && state.historyIndex < state.history.length - 1) return;
      const moves = legalMoves(state.board, state.aiColor);
      if (moves.length === 0){
        state.turn = state.playerColor;
        updateLegalMoves();
        draw();
        checkEnd({ event: 'pass', actor: 'ai' });
        return;
      }
      const move = pickAIMove(state.board, state.weights, state.victory, state.difficulty, state.aiColor);
      if (!move){
        state.turn = state.playerColor;
        updateLegalMoves();
        draw();
        checkEnd({ event: 'pass', actor: 'ai' });
        return;
      }
      applyMove(state.board, move, state.aiColor);
      state.lastMove = { x: move.x, y: move.y, color: state.aiColor };
      state.turn = state.playerColor;
      updateLegalMoves();
      draw();
      checkEnd({ event: 'move', actor: 'ai', move: { x: move.x, y: move.y } });
    }

    function checkEnd(meta = {}){
      const playerMoves = legalMoves(state.board, state.playerColor);
      const aiMoves = legalMoves(state.board, state.aiColor);
      if (playerMoves.length === 0 && aiMoves.length === 0){
        state.ended = true;
        state.running = false;
        clearAIMoveTimeout();
        const counts = countPieces(state.board);
        const playerScore = state.playerColor === BLACK ? counts.black : counts.white;
        const aiScore = state.aiColor === BLACK ? counts.black : counts.white;
        const comparison = compareScores(playerScore, aiScore, state.victory);
        const playerWins = comparison > 0;
        const isDraw = comparison === 0;
        const resultKey = playerWins
          ? 'miniexp.games.exothello.result.win'
          : isDraw
            ? 'miniexp.games.exothello.result.draw'
            : 'miniexp.games.exothello.result.lose';
        setStatus(resultKey, () => {
          const locale = getLocaleCode();
          if (playerWins) return locale.startsWith('ja') ? 'あなたの勝ち！' : 'You win!';
          if (isDraw) return locale.startsWith('ja') ? '引き分けです。' : 'Draw.';
          return locale.startsWith('ja') ? 'あなたの負け…' : 'You lose.';
        });
        const baseXp = Math.max(80, Math.floor(state.board.length * state.board[0].length / 4));
        const difficultyXpMap = {
          VERY_EASY: 0.5,
          EASY: 1,
          NORMAL: 1.4,
          HARD: 2,
          VERY_HARD: 3
        };
        const difficultyBonus = difficultyXpMap[state.difficulty] ?? 1;
        const victoryBonus = state.victory === 'least' ? 1.5 : 1;
        if (!state.isSandbox && playerWins){
          awardXp(Math.floor(baseXp * difficultyBonus * victoryBonus), { reason: 'win', gameId: 'exothello', mode: state.modeId });
        } else if (!state.isSandbox && isDraw){
          awardXp(Math.floor(baseXp * 0.3), { reason: 'draw', gameId: 'exothello', mode: state.modeId });
        }
        resetButton.disabled = false;
        draw();
        commitHistory({ ...meta, event: 'end', result: playerWins ? 'win' : isDraw ? 'draw' : 'lose' });
        return;
      }
      if (state.turn === state.playerColor && playerMoves.length === 0){
        state.turn = state.aiColor;
        updateLegalMoves();
        draw();
        setStatus(
          'miniexp.games.exothello.status.pass',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja') ? '打てる場所がありません。手番をパスします。' : 'No moves available. Turn passes.';
          }
        );
        commitHistory({ ...meta, event: 'pass', actor: 'player' });
        scheduleAIMove(160);
        return;
      }
      if (state.turn === state.aiColor && aiMoves.length === 0){
        state.turn = state.playerColor;
        updateLegalMoves();
        draw();
        setStatus(
          'miniexp.games.exothello.status.pass',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja') ? '打てる場所がありません。手番をパスします。' : 'No moves available. Turn passes.';
          }
        );
        commitHistory({ ...meta, event: 'pass', actor: 'ai' });
        return;
      }
      setStatus(
        'miniexp.games.exothello.status.continue',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja') ? '対局中です。' : 'Game in progress.';
        }
      );
      updateLegalMoves();
      draw();
      const event = meta && meta.event ? meta.event : 'continue';
      commitHistory({ ...meta, event });
    }

    async function startGame(){
      if (destroyed) return;
      updateSettingsFromControls(true);
      const mode = MODE_CONFIGS.find(m => m.id === state.modeId) || MODE_CONFIGS[0];
      state.running = false;
      state.matchStarted = false;
      state.ended = false;
      state.isSandbox = false;
      state.sandboxMode = null;
      state.isPainting = false;
      updateSandboxControls();
      clearAIMoveTimeout();
      setStatus(
        'miniexp.games.exothello.status.preparing',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja') ? '盤面を準備しています…' : 'Preparing the board...';
        }
      );
      try {
        const setupResult = await mode.setup(state);
        if (destroyed) return;
        state.board = setupResult.board;
        state.victory = setupResult.victory || state.settings.victory || 'most';
        state.weights = createWeights(state.board[0].length, state.board.length, state.board);
        state.turn = BLACK;
        state.lastMove = null;
        state.ended = false;
        state.modeId = mode.id;
        state.difficulty = difficultySelect.value;
        state.settings.victory = state.victory;
        updateRuleBadges();
        state.legal = [];
        resizeCanvas();
        state.isSandbox = !!setupResult.sandbox;
        if (state.isSandbox){
          state.sandboxMode = 'edit';
          state.running = false;
          state.isPainting = false;
          state.sandboxTool = state.sandboxTool || 'black';
          resetHistory();
          setStatus(
            'miniexp.games.exothello.status.sandboxEditing',
            () => {
              const locale = getLocaleCode();
              return locale.startsWith('ja')
                ? 'サンドボックス編集モード: ツールを選んで盤面をドラッグで塗りましょう。'
                : 'Sandbox edit: choose a tool and drag to paint the board.';
            }
          );
          updateSandboxControls();
          updateHistoryHint();
          draw();
        } else {
          state.matchStarted = true;
          state.running = true;
          setStatus(mode.descriptionKey, () => getModeDescriptionFallback(mode.id));
          updateRuleBadges();
          updateSandboxControls();
          resetHistory();
          updateHistoryHint();
          updateLegalMoves();
          checkEnd({ event: 'start' });
          if (!state.ended && state.turn === state.aiColor){
            scheduleAIMove(220);
          }
        }
        resetButton.disabled = false;
      } catch (error){
        if (destroyed) return;
        console.error('[exothello] Failed to prepare mode', error);
        setStatus(
          'miniexp.games.exothello.status.error',
          () => {
            const locale = getLocaleCode();
            return locale.startsWith('ja') ? '盤面の準備に失敗しました。' : 'Failed to prepare the board.';
          }
        );
      }
    }

    function resetGame(){
      clearAIMoveTimeout();
      state.running = false;
      state.matchStarted = false;
      state.ended = false;
      state.board = createBoard(8, 8, EMPTY);
      placeStandardOpening(state.board);
      state.weights = createWeights(8, 8, state.board);
      state.turn = BLACK;
      state.victory = 'most';
      updateRuleBadges();
      state.lastMove = null;
      state.legal = [];
      state.isSandbox = false;
      state.sandboxMode = null;
      state.isPainting = false;
      state.sandboxTool = 'black';
      state.playerColor = BLACK;
      state.aiColor = WHITE;
      widthInput.value = '8';
      heightInput.value = '8';
      victorySelect.value = 'most';
      difficultySelect.value = 'NORMAL';
      modeSelect.value = 'normal';
      playerColorSelect.value = 'black';
      resetButton.disabled = true;
      setStatus(
        'miniexp.games.exothello.status.reset',
        () => {
          const locale = getLocaleCode();
          return locale.startsWith('ja') ? 'モードを選んで対局を始めましょう。' : 'Select a mode to begin.';
        }
      );
      updateSettingsFromControls();
      syncControlsWithMode();
      resizeCanvas();
      updateSandboxControls();
      resetHistory();
      updateHistoryHint();
      draw();
    }

    function startRuntime(){
      if (destroyed || state.running || state.ended || !state.matchStarted) return;
      state.running = true;
      state.isPainting = false;
      updateLegalMoves();
      draw();
      if (state.turn === state.aiColor){
        scheduleAIMove(160);
      }
    }

    function stopRuntime(){
      clearAIMoveTimeout();
      if (!state.matchStarted) return;
      state.running = false;
      state.isPainting = false;
      updateLegalMoves();
      draw();
    }

    const detachLocale = localization && typeof localization.onChange === 'function'
      ? localization.onChange(() => {
        try {
          refreshStatusTexts();
          updateRuleBadges();
          draw();
        } catch {}
      })
      : null;

    const handleStartClick = () => {
      startGame();
    };
    const handleModeChange = () => {
      updateSettingsFromControls();
      syncControlsWithMode();
    };
    const handleHistoryStart = () => {
      goToHistory(0);
    };
    const handleHistoryPrev = () => {
      goToHistory(state.historyIndex - 1);
    };
    const handleHistoryNext = () => {
      goToHistory(state.historyIndex + 1);
    };
    const handleHistoryEnd = () => {
      if (!state.history || state.history.length === 0) return;
      goToHistory(state.history.length - 1);
    };
    startButton.addEventListener('click', handleStartClick);
    resetButton.addEventListener('click', resetGame);
    modeSelect.addEventListener('change', handleModeChange);
    widthInput.addEventListener('change', updateSettingsFromControls);
    heightInput.addEventListener('change', updateSettingsFromControls);
    victorySelect.addEventListener('change', updateSettingsFromControls);
    difficultySelect.addEventListener('change', updateSettingsFromControls);
    playerColorSelect.addEventListener('change', updateSettingsFromControls);
    historyStartButton.addEventListener('click', handleHistoryStart);
    historyPrevButton.addEventListener('click', handleHistoryPrev);
    historyNextButton.addEventListener('click', handleHistoryNext);
    historyEndButton.addEventListener('click', handleHistoryEnd);
    sandboxEditButton.addEventListener('click', handleSandboxEditClick);
    sandboxPlayButton.addEventListener('click', handleSandboxPlayClick);
    sandboxResizeButton.addEventListener('click', handleSandboxResize);
    sandboxImportButton.addEventListener('click', handleSandboxImport);
    sandboxExportButton.addEventListener('click', handleSandboxExport);
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', stopPainting);
    canvas.addEventListener('pointercancel', stopPainting);
    canvas.addEventListener('pointerleave', stopPainting);

    updateSettingsFromControls();
    syncControlsWithMode();
    resizeCanvas();
    draw();
    setStatus(
      'miniexp.games.exothello.status.ready',
      () => {
        const locale = getLocaleCode();
        return locale.startsWith('ja') ? 'モードを選んでスタートを押してください。' : 'Choose a mode and press Start.';
      }
    );
    resetHistory();
    updateHistoryHint();

    return {
      start: startRuntime,
      stop: stopRuntime,
      destroy(){
        destroyed = true;
        stopRuntime();
        try { canvas.removeEventListener('click', handleCanvasClick); } catch {}
        try { canvas.removeEventListener('pointerdown', handlePointerDown); } catch {}
        try { canvas.removeEventListener('pointermove', handlePointerMove); } catch {}
        try { canvas.removeEventListener('pointerup', stopPainting); } catch {}
        try { canvas.removeEventListener('pointercancel', stopPainting); } catch {}
        try { canvas.removeEventListener('pointerleave', stopPainting); } catch {}
        try { startButton.removeEventListener('click', handleStartClick); } catch {}
        try { resetButton.removeEventListener('click', resetGame); } catch {}
        try { modeSelect.removeEventListener('change', handleModeChange); } catch {}
        try { widthInput.removeEventListener('change', updateSettingsFromControls); } catch {}
        try { heightInput.removeEventListener('change', updateSettingsFromControls); } catch {}
        try { victorySelect.removeEventListener('change', updateSettingsFromControls); } catch {}
        try { difficultySelect.removeEventListener('change', updateSettingsFromControls); } catch {}
        try { playerColorSelect.removeEventListener('change', updateSettingsFromControls); } catch {}
        try { historyStartButton.removeEventListener('click', handleHistoryStart); } catch {}
        try { historyPrevButton.removeEventListener('click', handleHistoryPrev); } catch {}
        try { historyNextButton.removeEventListener('click', handleHistoryNext); } catch {}
        try { historyEndButton.removeEventListener('click', handleHistoryEnd); } catch {}
        try { sandboxEditButton.removeEventListener('click', handleSandboxEditClick); } catch {}
        try { sandboxPlayButton.removeEventListener('click', handleSandboxPlayClick); } catch {}
        try { sandboxResizeButton.removeEventListener('click', handleSandboxResize); } catch {}
        try { sandboxImportButton.removeEventListener('click', handleSandboxImport); } catch {}
        try { sandboxExportButton.removeEventListener('click', handleSandboxExport); } catch {}
        clearAIMoveTimeout();
        if (detachLocale){
          try { detachLocale(); } catch (error){ console.warn('[exothello] Failed to detach locale listener', error); }
        }
        try { root.removeChild(wrapper); } catch {}
      }
    };
  }

  if (typeof window !== 'undefined' && typeof window.registerMiniGame === 'function'){
    window.registerMiniGame({
      id: 'exothello',
      name: 'Ex-Othello',
      nameKey: 'selection.miniexp.games.exothello.name',
      description: '可変サイズ・壁・特殊勝利条件を選べる拡張オセロ',
      descriptionKey: 'selection.miniexp.games.exothello.description',
      categoryIds: ['board'],
      author: 'AI Generated',
      icon: '🀄',
      create
    });
  }

  if (typeof module !== 'undefined'){
    // Expose a tiny test API for benchmarking/tuning in Node.
    module.exports = { create, __exothelloTestAPI: {
      constants: { EMPTY, BLACK, WHITE, WALL },
      createBoard,
      placeStandardOpening,
      placeRandomWalls,
      placeClusterOpening,
      legalMoves,
      applyMove,
      countPieces,
      pickAIMove,
      createWeights
    } };
  }
})();

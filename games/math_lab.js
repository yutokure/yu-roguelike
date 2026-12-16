(function(){
  /** MiniExp: Advanced Mathematics Lab */
  const MATHJS_PATH = 'libs/math.js';
  const MATHJAX_PATH = 'libs/MathJax-4.0.0/tex-mml-chtml.js';
  let mathLoader = null;
  let mathJaxLoader = null;
  let mathJaxInstance = null;
  
  // I18n関連の関数群をシンプルに書き換える
  function getI18nInstance() {
    return (typeof window !== 'undefined' && window.I18n) ? window.I18n : null;
  }

  function translateText(key, fallback, params) {
    const i18n = getI18nInstance();
    if (key && i18n && typeof i18n.t === 'function') {
      try {
        const translated = i18n.t(key, params);
        if (typeof translated === 'string' && translated !== key) {
          return translated;
        }
      } catch (error) {
        console.warn('[math_lab:i18n] Translation failed for key:', key, error);
      }
    }
    
    if (typeof fallback === 'function') {
      try {
        const result = fallback();
        return result != null ? String(result) : '';
      } catch (error) {
        console.warn('[math_lab:i18n] Fallback evaluation failed:', error);
        return '';
      }
    }
    return fallback != null ? String(fallback) : '';
  }

  function gameText(subKey, fallback, params){
    const i18n = getI18nInstance();
    if (subKey && i18n && typeof i18n.t === 'function') {
      const candidates = [
        `games.math_lab.${subKey}`,
        `games.mathLab.${subKey}`,
        `selection.miniexp.games.math_lab.${subKey}`,
        `miniexp.games.math_lab.${subKey}`,
        `mathLab.${subKey}`
      ];
      for (const candidate of candidates) {
        try {
          // I18nライブラリにキーが存在するかどうかを先に確認する
          if (i18n.exists(candidate)) {
            const translated = i18n.t(candidate, params);
            // 翻訳結果がキー自身と異なることを確認（翻訳が存在することの保証）
            if (typeof translated === 'string' && translated !== candidate) {
              return translated;
            }
          }
        } catch {}
      }
    }
    // どの候補キーでも翻訳が見つからなかった場合にのみ、フォールバックを評価する
    return translateText(null, fallback, params); // 第1引数を null にして、キーによる再翻訳をスキップ
  }

  const uiText = (key, fallback, params) => gameText(`ui.${key}`, fallback, params);
  const statusText = (key, fallback, params) => gameText(`status.${key}`, fallback, params);
  const graphText = (key, fallback, params) => gameText(`graph.${key}`, fallback, params);
  const keypadText = (key, fallback, params) => gameText(`keypad.${key}`, fallback, params);
  const unitText = (key, fallback, params) => gameText(`units.${key}`, fallback, params);
  const resultText = (key, fallback, params) => gameText(`results.${key}`, fallback, params);
  const placeholderText = (key, fallback, params) => gameText(`placeholders.${key}`, fallback, params);
  const errorText = (key, fallback, params) => gameText(`errors.${key}`, fallback, params);

  function resolveAssetUrl(path){
    if (!path) return path;
    try {
      const base = (typeof document !== 'undefined' && document.baseURI)
        ? document.baseURI
        : (typeof location !== 'undefined' ? location.href : '');
      return base ? new URL(path, base).href : path;
    } catch {
      return path;
    }
  }

  function ensureMathJs(){
    if (window.math && window.math.create) {
      return Promise.resolve(window.math);
    }
    if (mathLoader) return mathLoader;
    let script = document.querySelector('script[data-mathjs="1"]');
    mathLoader = new Promise((resolve, reject) => {
      function loaded(){
        if (window.math && window.math.create) resolve(window.math);
        else failed();
      }
      function failed(){
        reject(new Error('math.js failed to load'));
      }
      if (script) {
        script.addEventListener('load', loaded, { once: true });
        script.addEventListener('error', failed, { once: true });
        return;
      }
      script = document.createElement('script');
      script.src = resolveAssetUrl(MATHJS_PATH);
      script.async = true;
      script.setAttribute('data-mathjs', '1');
      script.addEventListener('load', loaded, { once: true });
      script.addEventListener('error', failed, { once: true });
      document.head.appendChild(script);
    }).catch(err => {
      script?.remove();
      mathLoader = null;
      throw err;
    });
    return mathLoader;
  }

  function ensureMathJax(){
    if (mathJaxInstance && mathJaxInstance.tex2chtmlPromise) {
      const ready = mathJaxInstance.startup?.promise;
      return ready ? ready.then(() => mathJaxInstance) : Promise.resolve(mathJaxInstance);
    }
    if (window.MathJax && window.MathJax.tex2chtmlPromise) {
      mathJaxInstance = window.MathJax;
      const ready = mathJaxInstance.startup?.promise;
      return ready ? ready.then(() => mathJaxInstance) : Promise.resolve(mathJaxInstance);
    }
    if (mathJaxLoader) return mathJaxLoader;
    window.MathJax = window.MathJax || {};
    window.MathJax.tex = window.MathJax.tex || { inlineMath: [['\\(', '\\)'], ['$', '$']] };
    if (!window.MathJax.tex.inlineMath) {
      window.MathJax.tex.inlineMath = [['\\(', '\\)'], ['$', '$']];
    }
    window.MathJax.chtml = Object.assign({ scale: 1.05 }, window.MathJax.chtml);
    window.MathJax.svg = Object.assign({ fontCache: 'global' }, window.MathJax.svg);
    mathJaxLoader = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-mathjax-loader="1"]');
      if (existing) {
        existing.addEventListener('load', () => {
          const ready = window.MathJax?.startup?.promise;
          (ready || Promise.resolve(window.MathJax)).then(mjx => {
            mathJaxInstance = mjx;
            resolve(mjx);
          }).catch(reject);
        });
        existing.addEventListener('error', reject);
        return;
      }
      const script = document.createElement('script');
      script.src = resolveAssetUrl(MATHJAX_PATH);
      script.async = true;
      script.setAttribute('data-mathjax-loader', '1');
      script.onload = () => {
        const ready = window.MathJax?.startup?.promise;
        (ready || Promise.resolve(window.MathJax)).then(mjx => {
          mathJaxInstance = mjx;
          resolve(mjx);
        }).catch(reject);
      };
      script.onerror = () => reject(new Error('MathJax failed to load'));
      document.head.appendChild(script);
    }).catch(err => {
      mathJaxLoader = null;
      throw err;
    });
    return mathJaxLoader;
  }

  function create(root, awardXp, opts){
    let active = false;
    let destroyed = false;
    let mathRef = null;
    let math = null;
    // The scope object is stable because math.js functions close over the object on definition.
    const scope = { ans: 0 };
    let totalComputations = 0;
    let totalGraphs = 0;
    const shortcuts = opts?.shortcuts;
    let shortcutsLocked = false;
    const localeBindings = [];
    const localeCleanup = [];
    let lastStatusDescriptor = null;
    let lastStatusTimestamp = null;

    const container = document.createElement('div');
    container.className = 'math-lab-root';
    Object.assign(container.style, {
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
      background: 'radial-gradient(circle at 20% 20%, rgba(59,130,246,0.08), rgba(8,11,23,0.92))',
      color: '#e2e8f0',
      fontFamily: "'Segoe UI', 'Helvetica Neue', sans-serif"
    });

    const panel = document.createElement('div');
    panel.className = 'math-lab-panel';
    Object.assign(panel.style, {
      background: 'linear-gradient(150deg,#0f172a,#111827)',
      borderRadius: '24px',
      border: '1px solid rgba(148,163,184,0.18)',
      boxShadow: '0 28px 60px rgba(8,12,24,0.55)',
      position: 'relative'
    });

    const loadingOverlay = document.createElement('div');
    Object.assign(loadingOverlay.style, {
      position: 'absolute',
      inset: '0',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(15,23,42,0.82)',
      zIndex: '4'
    });
    loadingOverlay.setAttribute('role', 'status');
    const loadingMessage = document.createElement('div');
    Object.assign(loadingMessage.style, {
      textAlign: 'center',
      fontSize: '15px',
      letterSpacing: '0.4px',
      color: '#cbd5f5'
    });
    registerLocaleBinding(() => {
      loadingMessage.textContent = statusText('loading', '数学エンジンを読み込んでいます…');
    });
    loadingOverlay.appendChild(loadingMessage);

    const keypadPanel = document.createElement('div');
    keypadPanel.className = 'math-lab-keypad';
    Object.assign(keypadPanel.style, {
      display: 'flex',
      flexDirection: 'column',
      gap: '14px'
    });

    const functionGroupContainer = document.createElement('div');
    Object.assign(functionGroupContainer.style, {
      display: 'flex',
      flexDirection: 'column',
      gap: '14px',
      flex: '1 1 auto',
      minHeight: '0',
      overflowY: 'auto',
      overflowX: 'hidden',
      paddingRight: '4px'
    });
    keypadPanel.appendChild(functionGroupContainer);

    const workspace = document.createElement('div');
    workspace.className = 'math-lab-workspace';

    panel.appendChild(workspace);
    panel.appendChild(loadingOverlay);
    container.appendChild(panel);

    root.appendChild(container);

    function setShortcutEnabled(key, enabled){
      if (!shortcuts) return;
      if (typeof shortcuts.setKeyEnabled === 'function') {
        try { shortcuts.setKeyEnabled(key, enabled); } catch {}
        return;
      }
      if (enabled) {
        try { shortcuts.enableKey?.(key); } catch {}
      } else {
        try { shortcuts.disableKey?.(key); } catch {}
      }
    }

    function lockShortcuts(){
      if (shortcutsLocked) return;
      setShortcutEnabled('p', false);
      setShortcutEnabled('r', false);
      shortcutsLocked = true;
    }

    function unlockShortcuts(){
      if (!shortcutsLocked) return;
      setShortcutEnabled('p', true);
      setShortcutEnabled('r', true);
      shortcutsLocked = false;
    }

    function isEditableElement(el){
      if (!el || typeof el !== 'object' || el.nodeType !== 1) return false;
      if (el.isContentEditable && el.contentEditable !== 'false') return true;
      const tag = (el.tagName || '').toLowerCase();
      if (tag === 'textarea') {
        return !el.disabled && !el.readOnly;
      }
      if (tag === 'input') {
        const type = (el.type || '').toLowerCase();
        if (['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'color', 'file'].includes(type)) return false;
        return !el.disabled && !el.readOnly;
      }
      return false;
    }

    function handleFocusIn(evt){
      if (!container.contains(evt.target)) return;
      if (isEditableElement(evt.target)) {
        lockShortcuts();
      }
    }

    function handleFocusOut(evt){
      if (!container.contains(evt.target)) return;
      if (!isEditableElement(evt.target)) return;
      const next = evt.relatedTarget;
      if (next && container.contains(next) && isEditableElement(next)) return;
      unlockShortcuts();
    }

    container.addEventListener('focusin', handleFocusIn);
    container.addEventListener('focusout', handleFocusOut);

    let expressionInput, expressionInputClassic, expressionInputPretty;
    let expressionPreviewEl;
    let expressionPreviewPlaceholder = '';
    let exactResultEl, approxResultEl, resultSubLabelExact, resultSubLabelApprox;
    let statusBar, variableList, historyBody;
    let angleToggleRad, angleToggleDeg;
    let resultToggleSymbolic, resultToggleNumeric;
    let expressionModeToggleClassic, expressionModeTogglePretty;
    let graphInput, graphXMin, graphXMax, graphCanvas, graphMessage;
    let plotButton, evalButton, clearButton;
    let unitSelect;
    let radianMode = true;
    let resultMode = 'symbolic';
    let expressionMode = 'classic';
    const syncedInputs = { classic: '', pretty: '' };
    const history = [];
    const HISTORY_LIMIT = 80;
    let numericMath = null;
    let moreDigitsButton = null;
    let approxRawValue = null;
    let approxManualText = null;
    let approxDigitsShown = 10;
    let latestHistoryEntry = null;
    let lastSymbolicRaw = null;

    function runLocaleBindings(){
      localeBindings.forEach(fn => {
        try {
          fn();
        } catch (error) {
          console.warn('[math_lab:i18n] Failed to refresh locale binding:', error);
        }
      });
    }

    function registerLocaleBinding(fn){
      if (typeof fn !== 'function') return;
      localeBindings.push(fn);
      try {
        fn();
      } catch (error) {
        console.warn('[math_lab:i18n] Failed to apply locale binding:', error);
      }
    }

    function renderStatusFromDescriptor(descriptor){
      if (!statusBar || !descriptor) return;
      const timestamp = lastStatusTimestamp instanceof Date ? lastStatusTimestamp : new Date();
      const message = statusText(descriptor.key, descriptor.fallback, descriptor.params);
      statusBar.textContent = `${timestamp.toLocaleTimeString()} — ${message}`;
    }

    function notifyStatusKey(key, fallback, params){
      lastStatusDescriptor = { key, fallback, params };
      lastStatusTimestamp = new Date();
      renderStatusFromDescriptor(lastStatusDescriptor);
    }

    function setupLocaleSync(){
      const handler = () => {
        const i18n = getI18nInstance();
        // i18nインスタンスが存在し、isReady()がないか、isReady()がtrueを返す場合のみ実行
        if (i18n && (typeof i18n.isReady !== 'function' || i18n.isReady())) {
          runLocaleBindings();
        }
      };

      if (typeof document !== 'undefined') {
        // main.jsが言語変更/初期化完了時に発火させるイベント
        document.addEventListener('app:rerender', handler);
        localeCleanup.push(() => document.removeEventListener('app:rerender', handler));

        // 標準的なI18nライブラリが発火させる可能性のあるイベント
        document.addEventListener('i18n:locale-changed', handler);
        localeCleanup.push(() => document.removeEventListener('i18n:locale-changed', handler));
      }

      // I18nライブラリの準備が非同期で完了するのを待つためのポーリング処理
      const i18n = getI18nInstance();
      if (i18n && typeof i18n.isReady === 'function' && !i18n.isReady()) {
        const interval = setInterval(() => {
          const currentI18n = getI18nInstance();
          if (currentI18n && currentI18n.isReady()) {
            clearInterval(interval);
            handler();
          }
        }, 100);
        localeCleanup.push(() => clearInterval(interval));
      } else {
        // 同期的に利用可能な場合は即時実行
        handler();
      }
    }

    const DEFAULT_DECIMAL_DIGITS = 10;
    const DECIMAL_DIGIT_STEP = 5;
    const MAX_DECIMAL_DIGITS = 120;
    const buttonGroups = [
      {
        id: 'standard',
        title: '標準関数',
        color: '#38bdf8',
        buttons: [
          { label: '(', text: '(', },
          { label: ')', text: ')', },
          { label: '+', text: '+', },
          { label: '−', text: '-', },
          { label: '×', text: '*', },
          { label: '÷', text: '/', },
          { label: '^', text: '^', },
          { label: 'sqrt', text: 'sqrt(', },
          { label: 'nthRoot', text: 'nthRoot(', },
          { label: 'abs', text: 'abs(', },
          { label: 'exp', text: 'exp(', },
          { label: 'log', text: 'log(', },
          { label: 'ln', text: 'ln(', },
          { label: 'derivative', text: 'derivative(', },
          { label: 'integral', text: 'integral(', },
          { label: 'taylor', text: 'taylorSeries(', }
        ]
      },
      {
        id: 'trigonometry',
        title: '三角・双曲線',
        color: '#a855f7',
        buttons: [
          { label: 'sin', text: 'sin(', },
          { label: 'cos', text: 'cos(', },
          { label: 'tan', text: 'tan(', },
          { label: 'asin', text: 'asin(', },
          { label: 'acos', text: 'acos(', },
          { label: 'atan', text: 'atan(', },
          { label: 'atan2', text: 'atan2(', },
          { label: 'sinh', text: 'sinh(', },
          { label: 'cosh', text: 'cosh(', },
          { label: 'tanh', text: 'tanh(', }
        ]
      },
      {
        id: 'complex',
        title: '複素数・行列',
        color: '#f97316',
        buttons: [
          { label: 'i', text: 'i', },
          { label: 'conj', text: 'conj(', },
          { label: 're', text: 're(', },
          { label: 'im', text: 'im(', },
          { label: 'arg', text: 'arg(', },
          { label: 'det', text: 'det(', },
          { label: 'trace', text: 'trace(', },
          { label: 'transpose', text: 'transpose(', },
          { label: 'solveLinear', text: 'solveLinear(', },
          { label: 'eigenvalues', text: 'eigs(', }
        ]
      },
      {
        id: 'analysis',
        title: '解析・特殊関数',
        color: '#34d399',
        buttons: [
          { label: 'factorial', text: 'factorial(', },
          { label: 'gamma', text: 'gamma(', },
          { label: 'digamma', text: 'digamma(', },
          { label: 'polygamma', text: 'polygamma(', },
          { label: 'beta', text: 'beta(', },
          { label: 'zeta', text: 'zeta(', },
          { label: 'harmonic', text: 'harmonic(', },
          { label: 'erf', text: 'erf(', },
          { label: 'erfc', text: 'erfc(', },
          { label: 'LambertW', text: 'lambertW(', },
          { label: 'logGamma', text: 'logGamma(', },
          { label: 'BesselJ', text: 'besselj(', },
          { label: 'BesselY', text: 'bessely(', },
          { label: 'BesselI', text: 'besseli(', },
          { label: 'BesselK', text: 'besselk(', },
          { label: 'comb', text: 'combinations(', },
          { label: 'perm', text: 'permutations(', },
          { label: 'sum', text: 'sum(', },
          { label: 'product', text: 'prod(', },
          { label: 'Fourier', text: 'fft(', },
          { label: 'tetra', text: 'tetra(', },
          { label: 'slog', text: 'slog(', }
        ]
      },
      {
        id: 'statistics',
        title: '確率・統計',
        color: '#f472b6',
        buttons: [
          { label: 'normalPdf', text: 'normalPdf(', },
          { label: 'normalCdf', text: 'normalCdf(', },
          { label: 'normalInv', text: 'normalInv(', },
          { label: 'poissonPmf', text: 'poissonPmf(', },
          { label: 'poissonCdf', text: 'poissonCdf(', },
          { label: 'binomPmf', text: 'binomialPmf(', },
          { label: 'binomCdf', text: 'binomialCdf(', },
          { label: 'logit', text: 'logit(', },
          { label: 'sigmoid', text: 'sigmoid(', }
        ]
      },
      {
        id: 'numerical',
        title: '数値解法',
        color: '#fb7185',
        buttons: [
          { label: 'solveEq', text: 'solveEq(', },
          { label: 'solveSystem', text: 'solveSystem(', },
          { label: 'numericIntegrate', text: 'numericIntegrate(', },
          { label: 'minimize', text: 'minimize(', },
          { label: 'maximize', text: 'maximize(', }
        ]
      },
      {
        id: 'programmer',
        title: 'プログラマー・情報',
        color: '#0ea5e9',
        buttons: [
          { label: 'baseDecode', text: 'baseDecode(', },
          { label: 'baseEncode', text: 'baseEncode(', },
          { label: 'baseConvert', text: 'baseConvert(', }
        ]
      },
      {
        id: 'constants',
        title: '定数・単位',
        color: '#facc15',
        buttons: [
          { label: 'π', text: 'pi', },
          { label: 'e', text: 'e', },
          { label: 'φ', text: 'phi', },
          { label: 'c', text: 'speedOfLight', },
          { label: 'G', text: 'gravitationConstant', },
          { label: 'ℏ', text: 'reducedPlanckConstant', },
          { label: 'deg', text: 'deg', },
          { label: 'rad', text: 'rad', },
          { label: 'kg', text: 'kg', },
          { label: 'm', text: 'm', }
        ]
      }
    ];

    const RADIX_DIGITS = '0123456789ABCDEFGHIJKLMNOPQRST';
    const EXACT_DIGIT_LIMIT = 12000;
    const EXACT_FACTOR_LIMIT = 10000n;
    const EXACT_MAGNITUDE_LIMIT = 10n ** BigInt(EXACT_DIGIT_LIMIT);

    function exactLimitError(){
      return new Error(errorText('exactLimit', '計算の上限（12,000 桁または 10,000 回の乗算）を超えています。'));
    }

    function exactRational(value){
      if (mathRef?.isFraction?.(value)) return [value.s * value.n, value.d];
      if (typeof value === 'bigint') return [value, 1n];
      if (typeof value !== 'number' && !mathRef?.isBigNumber?.(value)) return null;
      const match = /^(-?)([0-9]+)(?:\.([0-9]+))?(?:e([+-]?[0-9]+))?$/i.exec(String(value));
      if (!match) return null;
      const [, sign, integer, fraction = '', exponent = '0'] = match;
      const digits = integer + fraction;
      const scale = Number(exponent) - fraction.length;
      if (digits.length > EXACT_DIGIT_LIMIT || Math.abs(scale) > EXACT_DIGIT_LIMIT) {
        throw exactLimitError();
      }
      const n = BigInt(sign + digits);
      return scale >= 0
        ? [n * 10n ** BigInt(scale), 1n]
        : [n, 10n ** BigInt(-scale)];
    }

    function ensureRadix(value){
      const pair = exactRational(value);
      if (pair && pair[0] % pair[1] === 0n) {
        const base = pair[0] / pair[1];
        if (base >= 2n && base <= 30n) return Number(base);
      }
      throw new Error(errorText('radixRange', '基数は 2 以上 30 以下の整数で指定してください。'));
    }

    function clampRadixPrecision(value){
      if (value === undefined) return 12;
      const pair = exactRational(value);
      if (pair && pair[0] >= 0n && pair[0] % pair[1] === 0n && pair[0] / pair[1] <= 24n) {
        return Number(pair[0] / pair[1]);
      }
      throw new Error(errorText('radixPrecision', '小数部の桁数は 0 以上 24 以下の整数で指定してください。'));
    }

    function parseRadixText(text, base){
      const match = typeof text === 'string' && /^([+-]?)([0-9a-z]*)(?:\.([0-9a-z]*))?$/i.exec(text.trim());
      if (!match || (!match[2] && !match[3])) {
        throw new Error(errorText('radixInvalidCharacter', '指定した基数に対応しない文字が含まれています。'));
      }
      const [, sign, whole, fraction = ''] = match;
      if (whole.length + fraction.length > EXACT_DIGIT_LIMIT) throw exactLimitError();
      const radix = BigInt(base);
      let numerator = 0n;
      for (const ch of (whole + fraction).toUpperCase()) {
        const digit = RADIX_DIGITS.indexOf(ch);
        if (digit < 0 || digit >= base) {
          throw new Error(errorText('radixInvalidCharacter', '指定した基数に対応しない文字が含まれています。'));
        }
        numerator = numerator * radix + BigInt(digit);
      }
      const denominator = radix ** BigInt(fraction.length);
      if (numerator / denominator >= EXACT_MAGNITUDE_LIMIT) throw exactLimitError();
      return [sign === '-' ? -numerator : numerator, denominator];
    }

    function encodeRadix([numerator, denominator], base, precision){
      const radix = BigInt(base);
      const negative = numerator < 0n;
      const abs = negative ? -numerator : numerator;
      const integer = (abs / denominator).toString(base).toUpperCase();
      if (integer.length > EXACT_DIGIT_LIMIT) throw exactLimitError();
      let remainder = abs % denominator;
      let fraction = '';
      for (let i = 0; i < precision && remainder > 0n; i++) {
        remainder *= radix;
        fraction += RADIX_DIGITS[Number(remainder / denominator)];
        remainder %= denominator;
      }
      fraction = fraction.replace(/0+$/, '');
      return (negative && (integer !== '0' || fraction) ? '-' : '') + integer + (fraction ? '.' + fraction : '');
    }

    function cloneScopePlain(source = scope){
      if (source && typeof source.entries === 'function' && typeof source.get === 'function') {
        return Object.fromEntries(source.entries());
      }
      return { ...source };
    }

    function cloneScope(source = scope, deep = false){
      const copy = cloneScopePlain(source);
      return deep ? mathRef.clone(copy) : copy;
    }

    function restoreScope(snapshot){
      for (const key of Object.keys(scope)) delete scope[key];
      Object.assign(scope, snapshot);
    }

    function ensureFiniteNumber(value){
      if (typeof value === 'number') {
        if (!Number.isFinite(value)) throw new Error(errorText('notFinite', '有限の数値ではありません。'));
        return value;
      }
      if (mathRef && mathRef.isBigNumber && mathRef.isBigNumber(value)) {
        const num = value.toNumber();
        if (!Number.isFinite(num)) throw new Error(errorText('notFinite', '有限の数値ではありません。'));
        return num;
      }
      if (mathRef && mathRef.isFraction && mathRef.isFraction(value)) {
        return value.valueOf();
      }
      if (mathRef && mathRef.isComplex && mathRef.isComplex(value)) {
        if (Math.abs(value.im) > 1e-10) {
          const err = new Error(errorText('complexRealOnly', '複素数は実数部のみを使用できません。'));
          err.code = 'COMPLEX';
          throw err;
        }
        return value.re;
      }
      if (mathRef && mathRef.isMatrix && mathRef.isMatrix(value)) {
        const err = new Error(errorText('matrixToScalar', '行列はスカラーに変換できません。'));
        err.code = 'MATRIX';
        throw err;
      }
      if (Array.isArray(value)) {
        const err = new Error(errorText('arrayToScalar', '配列はスカラーに変換できません。'));
        err.code = 'ARRAY';
        throw err;
      }
      const num = Number(value);
      if (!Number.isFinite(num)) throw new Error(errorText('numberConversion', '数値へ変換できませんでした。'));
      return num;
    }

    function ensurePositiveFiniteNumber(value, message){
      const num = ensureFiniteNumber(value);
      if (num <= 0) {
        throw new Error(message || errorText('positiveRealRequired', '正の実数を指定してください。'));
      }
      return num;
    }

    function buildKeypad(){
      functionGroupContainer.innerHTML = '';
      const existingFavorites = keypadPanel.querySelector('[data-math-lab-favorites]');
      if (existingFavorites) existingFavorites.remove();
      buttonGroups.forEach(group => {
        const section = document.createElement('div');
        Object.assign(section.style, {
          background: 'linear-gradient(135deg, rgba(30,41,59,0.45), rgba(15,23,42,0.32))',
          borderRadius: '16px',
          border: '1px solid rgba(148,163,184,0.12)',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px'
        });

        const headerButton = document.createElement('button');
        headerButton.type = 'button';
        Object.assign(headerButton.style, {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          width: '100%',
          fontSize: '14px',
          fontWeight: '600',
          letterSpacing: '0.3px',
          color: group.color,
          background: 'transparent',
          border: 'none',
          padding: '0',
          cursor: 'pointer'
        });

        const headerText = document.createElement('span');
        registerLocaleBinding(() => {
          headerText.textContent = keypadText(`groups.${group.id}`, group.title);
        });

        const chevron = document.createElement('span');
        chevron.textContent = '▾';
        chevron.style.fontSize = '12px';
        chevron.style.color = group.color;

        headerButton.appendChild(headerText);
        headerButton.appendChild(chevron);

        const grid = document.createElement('div');
        Object.assign(grid.style, {
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '8px'
        });

        group.buttons.forEach(btnDef => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = btnDef.label;
          if (btnDef.label !== btnDef.text) btn.title = btnDef.text;
          Object.assign(btn.style, {
            overflowWrap: 'anywhere',
            padding: '11px 8px',
            borderRadius: '10px',
            border: '1px solid rgba(148,163,184,0.24)',
            background: 'linear-gradient(135deg, rgba(23,37,84,0.55), rgba(15,23,42,0.55))',
            color: '#f8fafc',
            fontSize: '13px',
            cursor: 'pointer',
            boxShadow: '0 12px 24px rgba(8,12,24,0.32)',
            transition: 'transform 0.12s ease, box-shadow 0.12s ease'
          });
          btn.addEventListener('pointerenter', () => {
            btn.style.transform = 'translateY(-2px) scale(1.02)';
            btn.style.boxShadow = '0 20px 36px rgba(8,12,24,0.45)';
          });
          btn.addEventListener('pointerleave', () => {
            btn.style.transform = 'translateY(0) scale(1)';
            btn.style.boxShadow = '0 12px 24px rgba(8,12,24,0.32)';
          });
          btn.addEventListener('click', () => insertText(btnDef.text));
          grid.appendChild(btn);
        });

        section.appendChild(headerButton);
        section.appendChild(grid);

        let collapsed = group.id !== 'standard';
        const updateCollapsed = () => {
          grid.style.display = collapsed ? 'none' : 'grid';
          chevron.textContent = collapsed ? '▸' : '▾';
          headerButton.setAttribute('aria-expanded', String(!collapsed));
        };
        headerButton.addEventListener('click', () => {
          collapsed = !collapsed;
          updateCollapsed();
        });
        updateCollapsed();
        functionGroupContainer.appendChild(section);
      });

      const favorites = document.createElement('div');
      favorites.setAttribute('data-math-lab-favorites', '1');
      Object.assign(favorites.style, {
        marginTop: 'auto',
        background: 'linear-gradient(135deg, rgba(59,130,246,0.14), rgba(15,23,42,0.4))',
        borderRadius: '18px',
        border: '1px solid rgba(59,130,246,0.25)',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      });
      const favTitle = document.createElement('div');
      registerLocaleBinding(() => {
        favTitle.textContent = uiText('unitTemplates.title', 'ユニット変換テンプレ');
      });
      Object.assign(favTitle.style, {
        fontSize: '14px',
        letterSpacing: '0.4px',
        color: '#60a5fa',
        fontWeight: '600'
      });

      unitSelect = document.createElement('select');
      registerLocaleBinding(() => labelControl(unitSelect, 'unitTemplates.title', '単位変換テンプレート'));
      Object.assign(unitSelect.style, {
        padding: '10px 12px',
        borderRadius: '10px',
        border: '1px solid rgba(96,165,250,0.45)',
        background: 'rgba(15,23,42,0.6)',
        color: '#dbeafe',
        fontSize: '13px'
      });
      const unitTemplates = [
        { key: 'length', label: '長さ: 5 cm → inch', expr: '5 cm to inch' },
        { key: 'mass', label: '重さ: 70 kg → lb', expr: '70 kg to lb' },
        { key: 'energy', label: 'エネルギー: 1 kWh → J', expr: '1 kWh to J' },
        { key: 'temperature', label: '温度: 25 degC → degF', expr: '25 degC to degF' },
        { key: 'speed', label: '速度: 100 km/h → m/s', expr: '100 km/h to m/s' }
      ];
      unitTemplates.forEach(t => {
        const option = document.createElement('option');
        option.value = t.expr;
        registerLocaleBinding(() => {
          option.textContent = unitText(`templates.${t.key}`, t.label);
        });
        unitSelect.appendChild(option);
      });
      const unitBtn = document.createElement('button');
      unitBtn.type = 'button';
      registerLocaleBinding(() => {
        unitBtn.textContent = uiText('unitTemplates.insert', '挿入');
      });
      Object.assign(unitBtn.style, {
        padding: '10px 0',
        borderRadius: '10px',
        border: '1px solid rgba(59,130,246,0.5)',
        background: 'linear-gradient(135deg, rgba(96,165,250,0.3), rgba(14,116,144,0.5))',
        color: '#f8fafc',
        fontSize: '13px',
        cursor: 'pointer'
      });
      unitBtn.addEventListener('click', () => {
        insertText(unitSelect.value);
      });

      favorites.appendChild(favTitle);
      favorites.appendChild(unitSelect);
      favorites.appendChild(unitBtn);
      keypadPanel.appendChild(favorites);
    }

    function buildWorkspace(){
      const topBar = document.createElement('div');
      topBar.className = 'math-lab-toolbar';
      Object.assign(topBar.style, {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 16px',
        background: 'linear-gradient(135deg, rgba(30,41,59,0.5), rgba(15,23,42,0.45))',
        borderRadius: '16px',
        border: '1px solid rgba(148,163,184,0.18)'
      });

      const angleGroup = document.createElement('div');
      angleGroup.setAttribute('role', 'group');
      registerLocaleBinding(() => labelControl(angleGroup, 'angle.label', '角度の単位'));
      Object.assign(angleGroup.style, {
        display: 'flex',
        gap: '8px',
        alignItems: 'center',
        fontSize: '13px'
      });

      angleToggleRad = buildToggle(uiText('angle.radians', 'Radians'), true, () => setAngleMode(true));
      angleToggleDeg = buildToggle(uiText('angle.degrees', 'Degrees'), false, () => setAngleMode(false));
      registerLocaleBinding(() => {
        if (angleToggleRad?.labelEl) {
          angleToggleRad.labelEl.textContent = uiText('angle.radians', 'Radians');
        }
        if (angleToggleDeg?.labelEl) {
          angleToggleDeg.labelEl.textContent = uiText('angle.degrees', 'Degrees');
        }
      });

      angleGroup.appendChild(angleToggleRad.wrapper);
      angleGroup.appendChild(angleToggleDeg.wrapper);

      statusBar = document.createElement('div');
      statusBar.setAttribute('role', 'status');
      Object.assign(statusBar.style, {
        fontSize: '12px',
        color: '#cbd5f5',
        letterSpacing: '0.3px'
      });
      lastStatusDescriptor = { key: 'initializing', fallback: '準備中…' };
      lastStatusTimestamp = new Date();
      registerLocaleBinding(() => {
        if (!lastStatusDescriptor) {
          lastStatusDescriptor = { key: 'initializing', fallback: '準備中…' };
        }
        if (!(lastStatusTimestamp instanceof Date)) {
          lastStatusTimestamp = new Date();
        }
        renderStatusFromDescriptor(lastStatusDescriptor);
      });

      topBar.appendChild(angleGroup);
      topBar.appendChild(statusBar);

      const worksheet = document.createElement('div');
      worksheet.className = 'math-lab-worksheet';
      Object.assign(worksheet.style, {
        background: 'linear-gradient(180deg, rgba(15,23,42,0.45), rgba(8,11,23,0.65))',
        borderRadius: '18px',
        border: '1px solid rgba(148,163,184,0.15)',
        padding: '18px',
        display: 'grid',
        gridTemplateColumns: 'minmax(0,1fr)',
        gap: '14px'
      });

      const worksheetHeading = document.createElement('div');
      worksheetHeading.className = 'math-lab-worksheet-heading';
      const worksheetHeader = document.createElement('div');
      const helpLink = document.createElement('a');
      helpLink.target = '_blank';
      helpLink.rel = 'noopener';
      registerLocaleBinding(() => {
        const locale = document.documentElement.lang;
        const guide = locale === 'ja' ? 'manual/minigames/game-math-lab.html'
          : locale === 'fr' ? 'manual/minigames/game-math-lab-fr.html'
            : 'manual/en/minigames.html#game-math-lab';
        helpLink.href = resolveAssetUrl(guide);
        helpLink.hreflang = ['ja', 'fr'].includes(locale) ? locale : 'en';
        helpLink.textContent = uiText('worksheet.help', '使い方');
      });
      worksheetHeading.append(worksheetHeader, helpLink);
      registerLocaleBinding(() => {
        worksheetHeader.textContent = uiText('worksheet.title', 'ワークシート');
      });
      Object.assign(worksheetHeader.style, {
        fontSize: '14px',
        color: '#93c5fd',
        letterSpacing: '0.4px',
        fontWeight: '600'
      });

      const inputModeSwitch = document.createElement('div');
      Object.assign(inputModeSwitch.style, {
        display: 'inline-flex',
        borderRadius: '999px',
        overflow: 'hidden',
        border: '1px solid rgba(148,163,184,0.28)',
        alignSelf: 'flex-start'
      });

      expressionModeToggleClassic = buildSegmentToggle(uiText('inputMode.classic', '関数表記'), () => setExpressionMode('classic'));
      expressionModeTogglePretty = buildSegmentToggle(uiText('inputMode.pretty', '数学記号'), () => setExpressionMode('pretty'));
      registerLocaleBinding(() => {
        if (expressionModeToggleClassic?.button) {
          expressionModeToggleClassic.button.textContent = uiText('inputMode.classic', '関数表記');
        }
        if (expressionModeTogglePretty?.button) {
          expressionModeTogglePretty.button.textContent = uiText('inputMode.pretty', '数学記号');
        }
      });
      inputModeSwitch.appendChild(expressionModeToggleClassic.button);
      inputModeSwitch.appendChild(expressionModeTogglePretty.button);

      expressionInputClassic = document.createElement('textarea');
      registerLocaleBinding(() => {
        labelControl(expressionInputClassic, 'worksheet.expression', '計算式');
        expressionInputClassic.placeholder = placeholderText('worksheet.classic', '例: 1/3 + 1/6 または sqrt(9)');
      });
      Object.assign(expressionInputClassic.style, {
        minHeight: '110px',
        resize: 'vertical',
        borderRadius: '14px',
        border: '1px solid rgba(148,163,184,0.22)',
        padding: '14px',
        fontSize: '15px',
        fontFamily: '"Fira Code", "Cascadia Code", monospace',
        background: 'rgba(15,23,42,0.65)',
        color: '#f8fafc'
      });

      expressionInputPretty = document.createElement('textarea');
      registerLocaleBinding(() => {
        labelControl(expressionInputPretty, 'worksheet.expression', '計算式');
        expressionInputPretty.placeholder = placeholderText('worksheet.pretty', '例: √(9) + 1/3 または 2π');
      });
      Object.assign(expressionInputPretty.style, {
        minHeight: '110px',
        resize: 'vertical',
        borderRadius: '14px',
        border: '1px solid rgba(148,163,184,0.22)',
        padding: '14px',
        fontSize: '16px',
        fontFamily: '"Noto Sans JP", "Yu Gothic", sans-serif',
        background: 'rgba(15,23,42,0.65)',
        color: '#f8fafc',
        display: 'none'
      });

      expressionInput = expressionInputClassic;

      const previewCard = document.createElement('div');
      Object.assign(previewCard.style, {
        borderRadius: '14px',
        border: '1px solid rgba(148,163,184,0.18)',
        background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(15,23,42,0.4))',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px'
      });

      const previewTitle = document.createElement('div');
      registerLocaleBinding(() => {
        previewTitle.textContent = uiText('preview.title', '数式プレビュー');
      });
      Object.assign(previewTitle.style, {
        fontSize: '13px',
        color: '#bae6fd',
        letterSpacing: '0.3px'
      });

      expressionPreviewEl = document.createElement('div');
      expressionPreviewEl.className = 'math-lab-formula';
      Object.assign(expressionPreviewEl.style, {
        minHeight: '52px',
        borderRadius: '12px',
        background: 'rgba(15,23,42,0.55)',
        padding: '12px',
        fontSize: '15px',
        lineHeight: '1.45',
        color: '#f8fafc',
        wordBreak: 'break-word'
      });
      registerLocaleBinding(() => {
        expressionPreviewPlaceholder = placeholderText('preview.expression', '（入力中の式がここに可視化されます）');
        updateExpressionPreview();
      });
      expressionPreviewEl.style.opacity = '0.65';

      previewCard.appendChild(previewTitle);
      previewCard.appendChild(expressionPreviewEl);

      const worksheetButtons = document.createElement('div');
      worksheetButtons.className = 'math-lab-actions';
      Object.assign(worksheetButtons.style, {
        display: 'flex',
        gap: '12px'
      });

      evalButton = buildPrimaryButton(uiText('actions.evaluate', '計算 (Shift+Enter)'), '#4ade80');
      registerLocaleBinding(() => {
        if (evalButton) {
          evalButton.textContent = uiText('actions.evaluate', '計算 (Shift+Enter)');
        }
      });
      evalButton.addEventListener('click', evaluateExpression);

      clearButton = buildPrimaryButton(uiText('actions.clear', 'リセット'), '#60a5fa');
      registerLocaleBinding(() => {
        if (clearButton) {
          clearButton.textContent = uiText('actions.clear', 'リセット');
        }
      });
      clearButton.addEventListener('click', clearWorksheet);

      const copyButton = buildPrimaryButton(uiText('actions.copyResult', '結果をコピー'), '#f97316');
      registerLocaleBinding(() => {
        copyButton.textContent = uiText('actions.copyResult', '結果をコピー');
      });
      copyButton.addEventListener('click', () => {
        const result = resultMode === 'numeric'
          ? approxResultEl?.dataset.rawValue
          : exactResultEl?.dataset.rawValue;
        if (result) {
          navigator.clipboard?.writeText(result)
            .then(() => notifyStatusKey('copySuccess', '結果をクリップボードにコピーしました。'))
            .catch(() => notifyStatusKey('copyFailure', 'コピーに失敗しました…'));
        }
      });

      worksheetButtons.appendChild(evalButton);
      worksheetButtons.appendChild(clearButton);
      worksheetButtons.appendChild(copyButton);

      const resultCard = document.createElement('div');
      Object.assign(resultCard.style, {
        borderRadius: '16px',
        border: '1px solid rgba(74,222,128,0.35)',
        background: 'linear-gradient(135deg, rgba(34,197,94,0.12), rgba(15,118,110,0.12))',
        padding: '16px',
        display: 'grid',
        gap: '10px'
      });
      const resultTitle = document.createElement('div');
      registerLocaleBinding(() => {
        resultTitle.textContent = resultText('title', '結果');
      });
      Object.assign(resultTitle.style, {
        fontSize: '14px',
        color: '#bbf7d0',
        letterSpacing: '0.4px'
      });
      const resultModeSwitch = document.createElement('div');
      Object.assign(resultModeSwitch.style, {
        display: 'inline-flex',
        borderRadius: '999px',
        overflow: 'hidden',
        border: '1px solid rgba(16,185,129,0.35)',
        alignSelf: 'flex-start'
      });
      resultToggleSymbolic = buildSegmentToggle(resultText('symbolicToggle', '分数/記号'), () => setResultMode('symbolic'), '#0f766e');
      resultToggleNumeric = buildSegmentToggle(resultText('numericToggle', '小数'), () => setResultMode('numeric'), '#0f766e');
      registerLocaleBinding(() => {
        if (resultToggleSymbolic?.button) {
          resultToggleSymbolic.button.textContent = resultText('symbolicToggle', '分数/記号');
        }
        if (resultToggleNumeric?.button) {
          resultToggleNumeric.button.textContent = resultText('numericToggle', '小数');
        }
      });
      resultModeSwitch.appendChild(resultToggleSymbolic.button);
      resultModeSwitch.appendChild(resultToggleNumeric.button);
      exactResultEl = document.createElement('div');
      approxResultEl = document.createElement('div');
      exactResultEl.className = approxResultEl.className = 'math-lab-formula';
      [exactResultEl, approxResultEl].forEach(el => {
        Object.assign(el.style, {
          background: 'rgba(15,23,42,0.45)',
          borderRadius: '12px',
          padding: '12px',
          fontSize: '15px'
        });
        el.textContent = '—';
      });
      exactResultEl.style.fontFamily = '"Noto Sans Math", "Cambria Math", "Times New Roman", serif';
      approxResultEl.style.fontFamily = '"Fira Code", monospace';

      resultSubLabelExact = document.createElement('div');
      registerLocaleBinding(() => {
        resultSubLabelExact.textContent = resultText('symbolicLabel', 'Exact / Symbolic');
      });
      Object.assign(resultSubLabelExact.style, { fontSize: '12px', color: '#a7f3d0', letterSpacing: '0.3px' });
      resultSubLabelApprox = document.createElement('div');
      registerLocaleBinding(() => {
        resultSubLabelApprox.textContent = resultText('numericLabel', 'Approximate (10進)');
      });
      Object.assign(resultSubLabelApprox.style, { fontSize: '12px', color: '#a7f3d0', letterSpacing: '0.3px' });

      resultCard.appendChild(resultTitle);
      resultCard.appendChild(resultModeSwitch);
      resultCard.appendChild(resultSubLabelExact);
      resultCard.appendChild(exactResultEl);
      resultCard.appendChild(resultSubLabelApprox);
      resultCard.appendChild(approxResultEl);
      moreDigitsButton = document.createElement('button');
      registerLocaleBinding(() => {
        moreDigitsButton.textContent = resultText('moreDigits', 'More Digits');
        moreDigitsButton.title = resultText('moreDigitsHint', '小数表示を+5桁拡張');
      });
      Object.assign(moreDigitsButton.style, {
        justifySelf: 'flex-end',
        padding: '6px 14px',
        borderRadius: '999px',
        border: '1px solid rgba(59,130,246,0.35)',
        background: 'rgba(15,23,42,0.6)',
        color: '#bfdbfe',
        cursor: 'pointer',
        fontSize: '12px',
        letterSpacing: '0.3px',
        display: 'none'
      });
      moreDigitsButton.addEventListener('click', () => {
        const nextDigits = Math.min(MAX_DECIMAL_DIGITS, approxDigitsShown + DECIMAL_DIGIT_STEP);
        if (nextDigits !== approxDigitsShown) {
          approxDigitsShown = nextDigits;
          const display = updateApproxDisplay();
          if (latestHistoryEntry) {
            latestHistoryEntry.approx = display;
            if (resultMode === 'numeric') historyBody.lastElementChild.textContent = display;
          }
        }
      });
      resultCard.appendChild(moreDigitsButton);

      worksheet.appendChild(worksheetHeading);
      worksheet.appendChild(inputModeSwitch);
      worksheet.appendChild(expressionInputClassic);
      worksheet.appendChild(expressionInputPretty);
      worksheet.appendChild(previewCard);
      worksheet.appendChild(worksheetButtons);
      worksheet.appendChild(resultCard);

      const midPanel = document.createElement('div');
      midPanel.className = 'math-lab-mid';
      Object.assign(midPanel.style, {
        display: 'grid',
        gap: '16px',
        minHeight: '0'
      });

      const historyCard = document.createElement('div');
      Object.assign(historyCard.style, {
        borderRadius: '18px',
        border: '1px solid rgba(148,163,184,0.14)',
        background: 'linear-gradient(135deg, rgba(15,23,42,0.45), rgba(15,23,42,0.55))',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        minHeight: '0'
      });
      const historyTitle = document.createElement('div');
      registerLocaleBinding(() => {
        historyTitle.textContent = uiText('history.title', '計算履歴');
      });
      Object.assign(historyTitle.style, {
        fontSize: '14px',
        color: '#cbd5f5',
        marginBottom: '10px'
      });

      const historyTable = document.createElement('div');
      historyTable.className = 'math-lab-history';
      Object.assign(historyTable.style, {
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
        gap: '8px',
        fontSize: '12px',
        color: '#e2e8f0',
        flex: '1 1 auto',
        overflowY: 'auto',
        paddingRight: '6px'
      });
      historyBody = historyTable;

      historyCard.appendChild(historyTitle);
      historyCard.appendChild(historyTable);

      const variableCard = document.createElement('div');
      Object.assign(variableCard.style, {
        borderRadius: '18px',
        border: '1px solid rgba(96,165,250,0.28)',
        background: 'linear-gradient(135deg, rgba(37,99,235,0.12), rgba(17,24,39,0.55))',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px'
      });
      const variableTitle = document.createElement('div');
      registerLocaleBinding(() => {
        variableTitle.textContent = uiText('variables.title', 'スコープ変数');
      });
      Object.assign(variableTitle.style, {
        fontSize: '13px',
        color: '#bfdbfe',
        letterSpacing: '0.4px'
      });
      variableList = document.createElement('div');
      Object.assign(variableList.style, {
        fontFamily: '"Fira Code", monospace',
        fontSize: '12px',
        display: 'grid',
        gap: '6px',
        maxHeight: '220px',
        overflowY: 'auto'
      });

      const variableReset = buildPrimaryButton(uiText('variables.reset', '変数をクリア'), '#f87171');
      registerLocaleBinding(() => {
        variableReset.textContent = uiText('variables.reset', '変数をクリア');
      });
      variableReset.addEventListener('click', () => {
        if (!active) return;
        restoreScope({ ans: scope.ans });
        updateVariables();
        notifyStatusKey('scopeReset', 'スコープを初期化しました。');
      });

      variableCard.appendChild(variableTitle);
      variableCard.appendChild(variableList);
      variableCard.appendChild(variableReset);

      midPanel.appendChild(historyCard);
      midPanel.appendChild(variableCard);

      const graphCard = document.createElement('div');
      graphCard.className = 'math-lab-graph';
      Object.assign(graphCard.style, {
        borderRadius: '18px',
        border: '1px solid rgba(148,163,184,0.15)',
        background: 'linear-gradient(135deg, rgba(12,74,110,0.25), rgba(15,23,42,0.55))',
        padding: '18px',
        display: 'grid',
        gap: '12px'
      });
      const graphHeader = document.createElement('div');
      registerLocaleBinding(() => {
        graphHeader.textContent = graphText('title', 'グラフ表示');
      });
      Object.assign(graphHeader.style, {
        fontSize: '14px',
        color: '#bae6fd',
        letterSpacing: '0.4px'
      });

      graphInput = document.createElement('input');
      registerLocaleBinding(() => {
        labelControl(graphInput, 'fields.graphExpression', 'グラフの式 f(x)');
        graphInput.placeholder = placeholderText('graph.expression', 'f(x) を入力 (例: sin(x) / x)');
      });
      Object.assign(graphInput.style, {
        borderRadius: '12px',
        border: '1px solid rgba(148,163,184,0.22)',
        padding: '12px',
        background: 'rgba(15,23,42,0.6)',
        color: '#f8fafc',
        fontSize: '14px',
        fontFamily: '"Fira Code", monospace'
      });

      const graphControls = document.createElement('div');
      graphControls.className = 'math-lab-graph-controls';
      Object.assign(graphControls.style, {
        display: 'grid',
        gap: '10px'
      });

      graphXMin = document.createElement('input');
      graphXMin.type = 'number';
      graphXMin.value = '-10';
      graphXMax = document.createElement('input');
      graphXMax.type = 'number';
      graphXMax.value = '10';
      registerLocaleBinding(() => {
        labelControl(graphXMin, 'fields.graphMin', 'グラフの最小 x');
        labelControl(graphXMax, 'fields.graphMax', 'グラフの最大 x');
      });
      [graphXMin, graphXMax].forEach(inp => {
        Object.assign(inp.style, {
          borderRadius: '10px',
          border: '1px solid rgba(148,163,184,0.2)',
          padding: '10px',
          background: 'rgba(15,23,42,0.6)',
          color: '#e0f2fe',
          fontSize: '13px'
        });
      });

      plotButton = buildPrimaryButton(graphText('plot', 'グラフ描画'), '#38bdf8');
      registerLocaleBinding(() => {
        if (plotButton) {
          plotButton.textContent = graphText('plot', 'グラフ描画');
        }
      });
      plotButton.addEventListener('click', plotGraph);

      graphControls.appendChild(graphXMin);
      graphControls.appendChild(graphXMax);
      graphControls.appendChild(plotButton);

      graphCanvas = document.createElement('canvas');
      graphCanvas.setAttribute('role', 'img');
      registerLocaleBinding(() => labelControl(graphCanvas, 'fields.graphCanvas', '関数 f(x) のグラフ'));
      graphCanvas.width = 640;
      graphCanvas.height = 240;
      Object.assign(graphCanvas.style, {
        width: '100%',
        height: '240px',
        background: 'rgba(8,11,23,0.7)',
        borderRadius: '16px',
        border: '1px solid rgba(148,163,184,0.2)'
      });

      graphMessage = document.createElement('div');
      Object.assign(graphMessage.style, {
        fontSize: '12px',
        color: '#bae6fd',
        letterSpacing: '0.3px'
      });
      registerLocaleBinding(() => {
        if (!graphMessage.dataset.graphState || graphMessage.dataset.graphState === 'info') {
          graphMessage.textContent = graphText('info', 'x軸・y軸は自動スケール。単位付き値・ベクトル・複素数の虚部は除外されます。');
          graphMessage.dataset.graphState = 'info';
        }
      });
      graphMessage.dataset.graphState = 'info';

      graphCard.appendChild(graphHeader);
      graphCard.appendChild(graphInput);
      const rangeLabel = document.createElement('div');
      registerLocaleBinding(() => {
        rangeLabel.textContent = graphText('range', '範囲 (xmin, xmax)');
      });
      Object.assign(rangeLabel.style, { fontSize: '12px', color: '#cbd5f5' });
      graphCard.appendChild(rangeLabel);
      graphCard.appendChild(graphControls);
      graphCard.appendChild(graphCanvas);
      graphCard.appendChild(graphMessage);

      workspace.appendChild(topBar);
      workspace.appendChild(worksheet);
      workspace.appendChild(keypadPanel);
      workspace.appendChild(midPanel);
      workspace.appendChild(graphCard);

      attachShiftEnterListener(expressionInputClassic);
      attachShiftEnterListener(expressionInputPretty);
      expressionInputClassic.addEventListener('input', () => {
        syncPrettyFromClassic();
      });
      expressionInputClassic.addEventListener('change', () => {
        syncPrettyFromClassic();
      });
      expressionInputPretty.addEventListener('input', () => {
        syncClassicFromPretty();
      });
      expressionInputPretty.addEventListener('change', () => {
        syncClassicFromPretty();
      });
      setExpressionMode('classic', true);
      setResultMode('symbolic', true);
      updateExpressionPreview();
    }

    function labelControl(element, key, fallback){
      element.setAttribute('aria-label', uiText(key, fallback));
    }

    function buildPrimaryButton(label, accent){
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      Object.assign(btn.style, {
        padding: '12px 16px',
        borderRadius: '12px',
        border: `1px solid ${accent}44`,
        background: `linear-gradient(135deg, ${accent}40, rgba(15,23,42,0.6))`,
        color: '#f8fafc',
        fontSize: '13px',
        letterSpacing: '0.3px',
        cursor: 'pointer',
        boxShadow: '0 12px 24px rgba(8,12,24,0.32)',
        transition: 'transform 0.12s ease, box-shadow 0.12s ease'
      });
      btn.addEventListener('pointerenter', () => {
        btn.style.transform = 'translateY(-2px)';
        btn.style.boxShadow = '0 18px 36px rgba(8,12,24,0.45)';
      });
      btn.addEventListener('pointerleave', () => {
        btn.style.transform = 'translateY(0)';
        btn.style.boxShadow = '0 12px 24px rgba(8,12,24,0.32)';
      });
      return btn;
    }

    function buildSegmentToggle(label, onClick, accent = '#1d4ed8'){
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      Object.assign(btn.style, {
        padding: '8px 16px',
        fontSize: '12px',
        border: 'none',
        background: 'rgba(15,23,42,0.65)',
        color: '#e2e8f0',
        cursor: 'pointer',
        transition: 'background 0.12s ease, color 0.12s ease'
      });
      btn.addEventListener('click', () => onClick());
      const setActive = (active) => {
        btn.setAttribute('aria-pressed', String(active));
        btn.style.background = active ? `linear-gradient(135deg, ${accent}66, rgba(15,23,42,0.6))` : 'rgba(15,23,42,0.65)';
        btn.style.color = active ? '#f0fdf4' : '#cbd5f5';
      };
      setActive(false);
      return { button: btn, setActive };
    }

    function attachShiftEnterListener(element){
      if (!element) return;
      element.addEventListener('keydown', evt => {
        if (evt.key !== 'Enter' || !evt.shiftKey || evt.isComposing || evt.keyCode === 229) return;
        evt.preventDefault();
        if (!evt.repeat && active) evaluateExpression();
      });
    }

    function syncClassicFromPretty(){
      if (!expressionInputPretty || !expressionInputClassic) return;
      const text = expressionInputPretty.value;
      if (text !== syncedInputs.pretty) {
        syncedInputs.pretty = text;
        syncedInputs.classic = expressionInputClassic.value = convertPrettyToAscii(text);
      }
      updateExpressionPreview();
    }

    function syncPrettyFromClassic(){
      if (!expressionInputPretty || !expressionInputClassic) return;
      const text = expressionInputClassic.value;
      if (text !== syncedInputs.classic) {
        syncedInputs.classic = text;
        syncedInputs.pretty = expressionInputPretty.value = convertAsciiToPretty(text);
      }
      updateExpressionPreview();
    }

    function setExpressionMode(mode, silent = false){
      if (!expressionInputClassic || !expressionInputPretty) return;
      if (expressionMode === mode && !silent) {
        focusWorksheet();
        return;
      }
      expressionMode = mode;
      if (mode === 'classic') {
        expressionInputClassic.style.display = '';
        expressionInputPretty.style.display = 'none';
        expressionInput = expressionInputClassic;
        syncClassicFromPretty();
        if (!silent) notifyStatusKey('inputModeClassic', '入力モード: 関数表記');
      } else {
        syncPrettyFromClassic();
        expressionInputClassic.style.display = 'none';
        expressionInputPretty.style.display = '';
        expressionInput = expressionInputPretty;
        if (!silent) notifyStatusKey('inputModePretty', '入力モード: 数学記号');
      }
      expressionModeToggleClassic?.setActive(mode === 'classic');
      expressionModeTogglePretty?.setActive(mode === 'pretty');
      if (!silent) {
        focusWorksheet();
      }
      updateExpressionPreview();
    }

    function setResultMode(mode, silent = false){
      const changed = resultMode !== mode;
      resultMode = mode;
      updateResultDisplay();
      if (changed) updateHistory();
      if (changed && !silent) {
        if (mode === 'symbolic') {
          notifyStatusKey('resultModeSymbolic', '結果表示: 分数/記号モード');
        } else {
          notifyStatusKey('resultModeNumeric', '結果表示: 小数モード');
        }
      }
    }

    function updateResultDisplay(){
      if (!exactResultEl || !approxResultEl) return;
      const showSymbolic = resultMode !== 'numeric';
      exactResultEl.style.display = showSymbolic ? 'block' : 'none';
      approxResultEl.style.display = showSymbolic ? 'none' : 'block';
      if (resultSubLabelExact) resultSubLabelExact.style.display = showSymbolic ? 'block' : 'none';
      if (resultSubLabelApprox) resultSubLabelApprox.style.display = showSymbolic ? 'none' : 'block';
      resultToggleSymbolic?.setActive(showSymbolic);
      resultToggleNumeric?.setActive(!showSymbolic);
      updateApproxDisplay();
    }

    function buildToggle(label, activeState, onClick){
      const wrapper = document.createElement('button');
      wrapper.type = 'button';
      wrapper.setAttribute('aria-pressed', String(activeState));
      Object.assign(wrapper.style, {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        color: 'inherit',
        padding: '6px 10px',
        borderRadius: '999px',
        border: '1px solid rgba(148,163,184,0.3)',
        cursor: 'pointer',
        background: activeState ? 'rgba(59,130,246,0.28)' : 'rgba(15,23,42,0.55)'
      });
      const dot = document.createElement('span');
      Object.assign(dot.style, {
        width: '10px',
        height: '10px',
        borderRadius: '50%',
        background: activeState ? '#38bdf8' : '#94a3b8',
        transition: 'background 0.12s ease'
      });
      const text = document.createElement('span');
      text.textContent = label;
      Object.assign(text.style, {
        fontSize: '12px'
      });
      wrapper.appendChild(dot);
      wrapper.appendChild(text);
      wrapper.addEventListener('click', () => {
        onClick();
      });
      return { wrapper, dot, labelEl: text, setActive: (state) => {
        wrapper.setAttribute('aria-pressed', String(state));
        wrapper.style.background = state ? 'rgba(59,130,246,0.28)' : 'rgba(15,23,42,0.55)';
        dot.style.background = state ? '#38bdf8' : '#94a3b8';
      }};
    }

    function setAngleMode(rad){
      if (radianMode === rad) return;
      radianMode = rad;
      angleToggleRad.setActive(rad);
      angleToggleDeg.setActive(!rad);
      notifyStatusKey(rad ? 'angleRadians' : 'angleDegrees', rad ? '角度単位: ラジアン' : '角度単位: 度');
    }

    function insertText(text){
      if (!expressionInput) return;
      const target = expressionInput;
      const valueToInsert = expressionMode === 'pretty' ? beautifySymbols(text) : text;
      const start = target.selectionStart ?? target.value.length;
      const end = target.selectionEnd ?? target.value.length;
      const before = target.value.slice(0, start);
      const after = target.value.slice(end);
      target.value = before + valueToInsert + after;
      const pos = start + valueToInsert.length;
      target.selectionStart = pos;
      target.selectionEnd = pos;
      focusWorksheet();
      if (expressionMode === 'pretty') {
        syncClassicFromPretty();
      } else {
        syncPrettyFromClassic();
      }
    }

    function notifyStatus(message){
      if (!statusBar) return;
      lastStatusDescriptor = null;
      lastStatusTimestamp = new Date();
      statusBar.textContent = `${lastStatusTimestamp.toLocaleTimeString()} — ${message}`;
    }

    function escapeLatexIdentifier(name){
      return String(name ?? '').replace(/([_#%&{}$^\\])/g, '\\$1');
    }

    function joinArgsAsGroup(argsTex){
      return argsTex.length ? `\\left(${argsTex.join(', ')}\\right)` : '';
    }

    const LATEX_FUNCTION_MAP = {
      sin: '\\sin', cos: '\\cos', tan: '\\tan', sec: '\\sec', csc: '\\csc', cot: '\\cot',
      asin: '\\arcsin', acos: '\\arccos', atan: '\\arctan', asec: '\\operatorname{arcsec}',
      acsc: '\\operatorname{arccsc}', acot: '\\operatorname{arccot}',
      sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', csch: '\\operatorname{csch}',
      sech: '\\operatorname{sech}', coth: '\\operatorname{coth}',
      asinh: '\\operatorname{arsinh}', acosh: '\\operatorname{arcosh}', atan2: '\\operatorname{atan2}',
      atanh: '\\operatorname{artanh}', acsch: '\\operatorname{arccsch}', asech: '\\operatorname{arcsech}',
      acoth: '\\operatorname{arcoth}',
      log: '\\log', ln: '\\ln', exp: '\\exp',
      det: '\\det', tr: '\\operatorname{tr}', trace: '\\operatorname{tr}',
      sign: '\\operatorname{sgn}', abs: null,
      floor: null, ceil: null, round: '\\operatorname{round}',
      max: '\\max', min: '\\min', mean: '\\operatorname{mean}',
      median: '\\operatorname{median}', mode: '\\operatorname{mode}',
      variance: '\\operatorname{var}', std: '\\operatorname{std}', sum: '\\sum',
      prod: '\\prod', gamma: '\\Gamma', Gamma: '\\Gamma',
      Beta: '\\operatorname{B}', beta: '\\operatorname{beta}',
      erf: '\\operatorname{erf}', erfc: '\\operatorname{erfc}',
      erfi: '\\operatorname{erfi}', sinc: '\\operatorname{sinc}',
      Ei: '\\operatorname{Ei}', Si: '\\operatorname{Si}', Ci: '\\operatorname{Ci}',
      gcd: '\\gcd', lcm: '\\operatorname{lcm}',
      Re: '\\Re', Im: '\\Im', arg: '\\arg'
    };

    function expressionTexHandler(node, options){
      // math.js expects a node callback (an object handler maps function names, not node types).
      if (!node.isFunctionNode) return undefined;
      const args = node.args || [];
      const argsTex = args.map(arg => arg.toTex(options));
      if (!node.fn?.isSymbolNode) return node.fn.toTex(options) + joinArgsAsGroup(argsTex);

      const name = node.name;
      const [first, second] = argsTex;
      if (argsTex.length === 1) {
        if (name === 'sqrt' || name === 'nthRoot') return `\\sqrt{${first}}`;
        if (name === 'cbrt') return `\\sqrt[3]{${first}}`;
        if (name === 'abs') return `\\left|${first}\\right|`;
        if (name === 'floor') return `\\left\\lfloor${first}\\right\\rfloor`;
        if (name === 'ceil') return `\\left\\lceil${first}\\right\\rceil`;
        if (name === 'log10' || name === 'log2') {
          return `\\log_{${name.slice(3)}}${joinArgsAsGroup(argsTex)}`;
        }
      }
      if (argsTex.length === 2) {
        if (name === 'nthRoot') return `\\sqrt[${second}]{${first}}`;
        if (name === 'log') return `\\log_{${second}}${joinArgsAsGroup([first])}`;
      }
      const command = Object.hasOwn(LATEX_FUNCTION_MAP, name) ? LATEX_FUNCTION_MAP[name] : null;
      return (command || `\\operatorname{${escapeLatexIdentifier(name)}}`) + joinArgsAsGroup(argsTex);
    }

    function setPlainMathContent(target, text){
      if (!target) return;
      target.innerHTML = '';
      target.textContent = text ?? '';
      if (target.dataset) {
        delete target.dataset.tex;
      }
    }

    function renderMathContent(target, tex, fallback){
      if (!target) return;
      if (!tex) {
        setPlainMathContent(target, fallback ?? '');
        return;
      }
      setPlainMathContent(target, fallback ?? '');
      if (target.dataset) {
        target.dataset.tex = tex;
      }
      ensureMathJax()
        .then(mjx => {
          if (destroyed || !target.isConnected || !mjx || (target.dataset && target.dataset.tex !== tex)) return;
          const renderPromise = mjx.tex2chtmlPromise
            ? mjx.tex2chtmlPromise(tex, { display: false })
            : mjx.tex2chtml
              ? Promise.resolve(mjx.tex2chtml(tex, { display: false }))
              : mjx.tex2svgPromise
                ? mjx.tex2svgPromise(tex, { display: false })
                : mjx.tex2svg
                  ? Promise.resolve(mjx.tex2svg(tex, { display: false }))
                  : null;
          if (!renderPromise) return;
          return renderPromise.then(node => {
            if (destroyed || !target.isConnected || (target.dataset && target.dataset.tex !== tex) || !node) return;
            target.innerHTML = '';
            target.appendChild(node);
            if (mjx.startup?.document) {
              mjx.startup.document.clear();
              mjx.startup.document.updateDocument();
            }
          });
        })
        .catch(() => {
          if (target.dataset && target.dataset.tex === tex) {
            setPlainMathContent(target, fallback ?? tex);
            delete target.dataset.tex;
          }
        });
    }

    function tryGenerateTexFromExpression(text){
      if (!text) return null;
      if (!math || typeof math.parse !== 'function') return null;
      const ascii = convertPrettyToAscii(text);
      if (!ascii) return null;
      try {
        const node = math.parse(ascii);
        return node.toTex({ parenthesis: 'auto', implicit: 'hide', handler: expressionTexHandler });
      } catch {
        return null;
      }
    }

    function renderSymbolicTextInto(target, text, placeholder = '—'){
      if (!target) return;
      if (text == null) {
        setPlainMathContent(target, placeholder);
        return;
      }
      const displayText = String(text);
      const trimmed = displayText.trim();
      if (!trimmed) {
        setPlainMathContent(target, placeholder);
        return;
      }
      const tex = tryGenerateTexFromExpression(displayText);
      if (tex) {
        renderMathContent(target, tex, displayText);
      } else {
        setPlainMathContent(target, displayText);
      }
    }

    let expressionPreviewKey;
    function updateExpressionPreview(){
      if (!expressionPreviewEl) return;
      const source = expressionMode === 'pretty'
        ? (expressionInputPretty?.value || '')
        : (expressionInputClassic?.value || '');
      const trimmed = source.trim();
      const placeholder = expressionPreviewPlaceholder || placeholderText('preview.expression', '（入力中の式がここに可視化されます）');
      // A textarea's change event fires on blur, between the click's down/up.
      // Keep the already-rendered preview in place when that event carries no edit.
      const key = trimmed ? JSON.stringify([Boolean(math), source]) : JSON.stringify([placeholder]);
      if (key === expressionPreviewKey) return;
      expressionPreviewKey = key;
      if (!trimmed) {
        expressionPreviewEl.style.opacity = '0.65';
        setPlainMathContent(expressionPreviewEl, placeholder);
        return;
      }
      expressionPreviewEl.style.opacity = '1';
      // Parse the same input as Calculate. Converting it to display glyphs and back first
      // could show a different expression from the one about to be evaluated.
      renderSymbolicTextInto(expressionPreviewEl, source, source);
    }

    function renderSymbolicResult(text){
      if (!exactResultEl) return;
      if (!text) {
        setPlainMathContent(exactResultEl, '—');
        return;
      }
      renderSymbolicTextInto(exactResultEl, text, '—');
    }

    function updateVariables(){
      if (!variableList) return;
      variableList.innerHTML = '';
      Object.keys(scope)
        .filter(key => key !== 'ans')
        .forEach(key => {
          const row = document.createElement('div');
          row.textContent = `${key} = ${formatValue(scope[key])}`;
          variableList.appendChild(row);
        });
      if (variableList.childElementCount === 0) {
        const empty = document.createElement('div');
        empty.textContent = uiText('variables.empty', '（変数は未定義）');
        empty.style.color = '#94a3b8';
        variableList.appendChild(empty);
      }
    }

    function appendHistoryEntry(item){
      const exprCell = document.createElement('div');
      exprCell.textContent = item.expr;
      exprCell.style.opacity = '0.85';
      const resultCell = document.createElement('div');
      if (resultMode === 'numeric') {
        resultCell.textContent = item.approx;
        resultCell.style.fontFamily = '"Fira Code", monospace';
      } else {
        renderSymbolicTextInto(resultCell, item.symbolic);
      }
      historyBody.append(exprCell, resultCell);
    }

    function updateHistory(){
      if (!historyBody) return;
      historyBody.replaceChildren();
      history.forEach(appendHistoryEntry);
      if (!history.length) {
        const placeholder = document.createElement('div');
        placeholder.textContent = uiText('history.empty', 'ここに計算履歴が表示されます。');
        placeholder.style.color = '#94a3b8';
        historyBody.appendChild(placeholder);
      }
    }

    function addHistory(entry){
      if (!history.length) historyBody.replaceChildren();
      history.push(entry);
      if (history.length > HISTORY_LIMIT) {
        history.shift();
        historyBody.firstElementChild.remove();
        historyBody.firstElementChild.remove();
      }
      appendHistoryEntry(entry);
      latestHistoryEntry = entry;
    }

    function clearWorksheet(){
      if (expressionInputClassic) expressionInputClassic.value = '';
      if (expressionInputPretty) expressionInputPretty.value = '';
      setResults(null, null);
      updateExpressionPreview();
      notifyStatusKey('worksheetCleared', 'ワークシートをクリアしました。');
    }

    function setResults(symbolic, approx){
      lastSymbolicRaw = symbolic;
      approxDigitsShown = DEFAULT_DECIMAL_DIGITS;
      latestHistoryEntry = null;
      approxRawValue = canUseDynamicDigits(approx) ? approx : null;
      approxManualText = symbolic != null && approxRawValue == null ? formatApproxValue(approx) : null;
      if (symbolic == null) delete exactResultEl.dataset.rawValue;
      else exactResultEl.dataset.rawValue = symbolic;
      renderSymbolicResult(symbolic);
      return updateApproxDisplay();
    }

    function clearGraph(){
      const ctx = graphCanvas.getContext('2d');
      ctx.clearRect(0, 0, graphCanvas.width, graphCanvas.height);
      ctx.fillStyle = 'rgba(8,11,23,0.9)';
      ctx.fillRect(0, 0, graphCanvas.width, graphCanvas.height);
      return ctx;
    }

    function drawGraph(points, [xmin, xmax], [ymin, ymax]){
      const ctx = clearGraph();
      const { width, height } = graphCanvas;
      const projectX = x => (x - xmin) / (xmax - xmin) * width;
      // Normalizing overflow-sized spans avoids infinite pixel coordinates at finite extrema.
      const yScale = Number.isFinite(ymax - ymin) ? 1 : Math.max(Math.abs(ymin), Math.abs(ymax));
      const projectY = y => ymin === ymax ? height / 2 :
        height * (1 - (y / yScale - ymin / yScale) / (ymax / yScale - ymin / yScale));

      ctx.strokeStyle = 'rgba(148,163,184,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ymin <= 0 && ymax >= 0) {
        const y = projectY(0);
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      if (xmin <= 0 && xmax >= 0) {
        const x = projectX(0);
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      ctx.stroke();

      const isolated = [];
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      points.forEach((point, i) => {
        if (!point) return;
        const x = projectX(point.x);
        const y = projectY(point.y);
        if (!points[i-1] && !points[i+1]) isolated.push([x, y]);
        else if (!points[i-1]) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      for (const [x, y] of isolated) {
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const FRACTION_CHAR_MAP = {
      '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4',
      '⅕': '1/5', '⅖': '2/5', '⅗': '3/5', '⅘': '4/5',
      '⅙': '1/6', '⅚': '5/6', '⅐': '1/7', '⅛': '1/8', '⅜': '3/8', '⅝': '5/8', '⅞': '7/8',
      '⅑': '1/9', '⅒': '1/10', '↉': '0/3'
    };

    const SUPERSCRIPT_DIGITS = {
      '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
      '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9',
      '⁺': '+', '⁻': '-'
    };

    const LANCZOS_COEFFS = [
      0.99999999999980993,
      676.5203681218851,
      -1259.1392167224028,
      771.32342877765313,
      -176.61502916214059,
      12.507343278686905,
      -0.13857109526572012,
      9.9843695780195716e-6,
      1.5056327351493116e-7
    ];

    const NOTATION_ALIASES = new Map([
      ['π', 'pi'], ['Π', 'pi'], ['ｅ', 'e'], ['ℯ', 'e'], ['φ', 'phi'], ['Φ', 'phi']
    ]);
    const ROOT_DEGREES = { '√': 2, '∛': 3, '∜': 4 };
    const NOTATION_OPERATORS = new Map([
      ['×', '*'], ['∙', '*'], ['·', '*'], ['÷', '/'], ['∕', '/'], ['⁄', '/'],
      ['−', '-'], ['–', '-'], ['—', '-']
    ]);
    const IDENTIFIER_CONTINUATION = /[\p{L}\p{M}\p{Nd}_$]/u;
    const IDENTIFIER_START = /[\p{L}_$]/u;
    const NUMBER_TOKEN = /(?:\d+(?:\.(?![*/^])\d*)?|\.\d+)(?:[eE][+-]?\d+)?/y;
    const SUPERSCRIPT_TOKEN = /[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/y;
    const CLOSERS = { '(': ')', '[': ']', '{': '}' };

    function tokenEndsValue(token){
      return token && (['number', 'identifier', 'alias', 'fraction', 'literal', 'superscript'].includes(token.kind)
        || /^[)\]}'!]$/.test(token.text));
    }

    function scanNotation(source, splitAliases){
      const tokens = [];
      const stack = [];
      let i = 0;
      let previous = null;
      // Whitespace/comments are trivia, carried with each token rather than rewritten.
      // Math.js still decides which expressions are valid and how operators bind.
      while (i < source.length) {
        const triviaStart = i;
        while (i < source.length && (/\s/.test(source[i]) || source[i] === '#')) {
          if (source[i] === '#') {
            while (i < source.length && source[i] !== '\r' && source[i] !== '\n') i++;
          } else i++;
        }
        const before = source.slice(triviaStart, i);
        if (i === source.length) {
          tokens.push({ before, text: '', kind: 'end' });
          break;
        }
        const start = i;
        const ch = String.fromCodePoint(source.codePointAt(i));
        const alias = splitAliases && NOTATION_ALIASES.has(ch);
        let kind = 'punctuation';
        i += ch.length;
        if (ch === '"' || (ch === "'" && (!tokenEndsValue(previous) || /[\r\n]/.test(before)))) {
          kind = 'literal';
          while (i < source.length) {
            const next = source[i++];
            if (next === '\\' && i < source.length) i++;
            else if (next === ch) break;
          }
        } else if (alias) kind = 'alias';
        else if (Object.hasOwn(FRACTION_CHAR_MAP, ch)) kind = 'fraction';
        else if (Object.hasOwn(ROOT_DEGREES, ch)) kind = 'root';
        else {
          NUMBER_TOKEN.lastIndex = SUPERSCRIPT_TOKEN.lastIndex = start;
          if (NUMBER_TOKEN.test(source)) {
            kind = 'number';
            i = NUMBER_TOKEN.lastIndex;
          } else if (SUPERSCRIPT_TOKEN.test(source)) {
            kind = 'superscript';
            i = SUPERSCRIPT_TOKEN.lastIndex;
          } else if (IDENTIFIER_START.test(ch)) {
            kind = 'identifier';
            while (i < source.length) {
              const next = String.fromCodePoint(source.codePointAt(i));
              if (!IDENTIFIER_CONTINUATION.test(next) || (splitAliases && NOTATION_ALIASES.has(next))) break;
              i += next.length;
            }
          }
        }
        const token = { before, text: source.slice(start, i), kind, close: -1, comma: -1 };
        if (Object.hasOwn(CLOSERS, token.text)) stack.push(tokens.length);
        else if (/^[)\]}]$/.test(token.text)) {
          const open = stack.pop();
          if (open !== undefined && CLOSERS[tokens[open].text] === token.text) {
            tokens[open].close = tokens.length;
          } else stack.length = 0;
        } else if (token.text === ',' && stack.length) {
          const open = tokens[stack[stack.length - 1]];
          open.comma = open.comma === -1 ? tokens.length : -2;
        }
        tokens.push(token);
        previous = token;
      }
      return tokens;
    }

    function convertPrettyToAscii(input){
      if (input == null) return '';
      const tokens = scanNotation(String(input), true);
      const rendered = tokens.map(({ before, text }) => before + text);
      // Process right to left so a bare nested radical already knows where its argument ends.
      const rootEnds = new Map();
      for (let i = tokens.length - 1; i >= 0; i--) {
        const { before, text, kind } = tokens[i];
        const prev = tokens[i - 1];
        const next = tokens[i + 1];
        if (kind === 'alias' && prev?.text !== '.') {
          const alias = NOTATION_ALIASES.get(text);
          const leftSpace = !before && ['identifier', 'alias', 'number'].includes(prev?.kind);
          const rightSpace = !next?.before && ['identifier', 'number'].includes(next?.kind);
          // Built-in constant followed by '(' is multiplication, not a function call.
          rendered[i] = before + (leftSpace ? ' ' : '') + (next?.text === '(' ? `(${alias})` : alias)
            + (rightSpace ? ' ' : '');
        } else if (kind === 'fraction') {
          // Adjacent integer + fraction is ambiguous (e.g. 1½). Do not silently multiply or merge digits.
          if (!['number', 'identifier', 'alias', 'fraction'].includes(prev?.kind)) {
            rendered[i] = before + `(${FRACTION_CHAR_MAP[text]})`;
          }
        } else if (kind === 'superscript') {
          const exponent = Array.from(text, ch => SUPERSCRIPT_DIGITS[ch]).join('');
          if (!before && tokenEndsValue(prev) && !['literal', 'superscript'].includes(prev.kind)
              && (next?.kind !== 'number' || next.before) && /^[+-]?\d+$/.test(exponent)) {
            rendered[i] = `^(${exponent})`;
          }
        } else if (kind === 'root' && next && !/[\r\n]/.test(next.before)) {
          const degree = ROOT_DEGREES[text];
          const fn = degree === 2 ? 'sqrt' : 'nthRoot';
          const degreeArg = degree === 2 ? '' : ',' + degree;
          // Keep identifier and radical tokens distinct without changing implicit multiplication precedence.
          const leftSpace = !before && ['identifier', 'alias'].includes(prev?.kind) ? ' ' : '';
          if (next.text === '(' && next.close !== -1) {
            rendered[i] = before + leftSpace + fn;
            const end = next.close;
            if (degreeArg) rendered[end] = tokens[end].before + degreeArg + ')';
            rootEnds.set(i, end);
          } else {
            let end = rootEnds.get(i + 1);
            if (end === undefined && ['number', 'identifier', 'alias', 'fraction'].includes(next.kind)) {
              end = i + 1;
              if (next.kind === 'identifier' && tokens[i + 2]?.text === '(' && tokens[i + 2].close !== -1) {
                end = tokens[i + 2].close;
              }
            }
            if (end !== undefined) {
              rendered[i] = before + leftSpace + fn + '(';
              rendered[end] += degreeArg + ')';
              rootEnds.set(i, end);
            }
          }
        } else if (kind === 'punctuation' && NOTATION_OPERATORS.has(text)) {
          rendered[i] = before + NOTATION_OPERATORS.get(text);
        }
      }
      return rendered.join('').trim();
    }

    function beautifySymbols(value){
      if (value == null) return '';
      const tokens = scanNotation(String(value), false);
      const rendered = tokens.map(({ before, text }) => before + text);
      for (let i = 0; i < tokens.length; i++) {
        const { before, text, kind } = tokens[i];
        const next = tokens[i + 1];
        if (text === '*' && tokens[i - 1]?.text !== '.') {
          rendered[i] = before + '·';
        } else if (kind === 'identifier' && tokens[i - 1]?.text !== '.') {
          if (text === 'sqrt' && next?.text === '(' && !/[\r\n]/.test(next.before)) {
            rendered[i] = before + '√';
          } else if (text === 'pi' && next?.text !== '(') {
            rendered[i] = before + 'π';
          } else if (text === 'phi' && next?.text !== '(') {
            rendered[i] = before + 'φ';
          } else if (text === 'nthRoot' && next?.text === '(' && !/[\r\n]/.test(next.before)
              && next.comma >= 0 && next.close === next.comma + 2) {
            const degree = tokens[next.comma + 1].text;
            if ((degree === '3' || degree === '4') && !tokens.slice(next.comma, next.close).some(t => t.before.includes('#'))) {
              rendered[i] = before + (degree === '3' ? '∛' : '∜');
              rendered[next.comma] = rendered[next.comma + 1] = '';
            }
          }
        }
      }
      return rendered.join('');
    }

    function convertAsciiToPretty(input){
      return beautifySymbols(input);
    }

    function cloneExpressionNode(node){
      if (!node) return node;
      if (typeof node.cloneDeep === 'function') {
        return node.cloneDeep();
      }
      if (typeof node.clone === 'function') {
        return node.clone();
      }
      return node;
    }

    function unwrapParenthesisNode(node){
      let current = node;
      while (current && (math?.isParenthesisNode?.(current) || mathRef?.isParenthesisNode?.(current)) && current.content) {
        current = current.content;
      }
      return current;
    }

    function nodeToCompactString(node){
      if (!node) return '';
      try {
        const text = node.toString({ parenthesis: 'auto' });
        return typeof text === 'string' ? text.replace(/\s+/g, '') : '';
      } catch {
        try {
          return String(node).replace(/\s+/g, '');
        } catch {
          return '';
        }
      }
    }

    function extractPositiveInteger(node){
      const cleaned = nodeToCompactString(unwrapParenthesisNode(node));
      if (/^[+]?[0-9]+$/.test(cleaned)) {
        const parsed = Number(cleaned);
        if (Number.isFinite(parsed) && parsed >= 0) {
          return parsed;
        }
      }
      return null;
    }

    function isConstantOneNode(node){
      const cleaned = nodeToCompactString(unwrapParenthesisNode(node));
      return cleaned === '1' || cleaned === '+1';
    }

    function detectNthRootDegree(exponentNode){
      if (!exponentNode) return null;
      const exponent = unwrapParenthesisNode(exponentNode);
      if (!exponent) return null;
      const cleaned = nodeToCompactString(exponent);
      if (!cleaned) return null;
      if (cleaned === '1/2' || cleaned === '0.5') {
        return 2;
      }
      const fractionMatch = cleaned.match(/^1\/\(?(-?\d+)\)?$/);
      if (fractionMatch) {
        const denom = Number(fractionMatch[1]);
        if (Number.isFinite(denom) && denom > 0) {
          return denom;
        }
      }
      if ((math?.isOperatorNode?.(exponent) || mathRef?.isOperatorNode?.(exponent)) && exponent.op === '/' && Array.isArray(exponent.args) && exponent.args.length === 2) {
        const [numerator, denominator] = exponent.args;
        if (isConstantOneNode(numerator)) {
          const denom = extractPositiveInteger(denominator);
          if (denom) return denom;
        }
      }
      return null;
    }

    function asLogFunctionNode(node){
      const inner = unwrapParenthesisNode(node);
      if (!inner) return null;
      if ((math?.isFunctionNode?.(inner) || mathRef?.isFunctionNode?.(inner)) && inner.name === 'log' && Array.isArray(inner.args) && inner.args.length === 1) {
        return inner;
      }
      return null;
    }

    function isEulerConstantNode(node){
      const inner = unwrapParenthesisNode(node);
      if (!inner) return false;
      if ((math?.isSymbolNode?.(inner) || mathRef?.isSymbolNode?.(inner)) && inner.name === 'e') {
        return true;
      }
      const cleaned = nodeToCompactString(inner);
      return cleaned === 'e' || cleaned === 'ℯ';
    }

    function restoreSpecialFunctionNodes(node){
      if (!node || typeof node.transform !== 'function') return node;
      const FunctionNodeCtor = mathRef?.FunctionNode || math?.FunctionNode;
      const ConstantNodeCtor = mathRef?.ConstantNode || math?.ConstantNode;
      if (!FunctionNodeCtor || !ConstantNodeCtor) return node;
      const isOperatorNode = (value) => math?.isOperatorNode?.(value) || mathRef?.isOperatorNode?.(value);
      const isFunctionNode = (value) => math?.isFunctionNode?.(value) || mathRef?.isFunctionNode?.(value);
      return node.transform(child => {
        if (!child) return child;
        if (isOperatorNode(child) && child.op === '^' && Array.isArray(child.args) && child.args.length === 2) {
          const [baseNode, exponentNode] = child.args;
          const degree = detectNthRootDegree(exponentNode);
          if (degree === 2) {
            return new FunctionNodeCtor('sqrt', [cloneExpressionNode(baseNode)]);
          }
          if (degree != null) {
            return new FunctionNodeCtor('nthRoot', [cloneExpressionNode(baseNode), new ConstantNodeCtor(degree)]);
          }
        }
        if (isFunctionNode(child) && child.name === 'pow' && Array.isArray(child.args) && child.args.length === 2) {
          const [baseNode, exponentNode] = child.args;
          const degree = detectNthRootDegree(exponentNode);
          if (degree === 2) {
            return new FunctionNodeCtor('sqrt', [cloneExpressionNode(baseNode)]);
          }
          if (degree != null) {
            return new FunctionNodeCtor('nthRoot', [cloneExpressionNode(baseNode), new ConstantNodeCtor(degree)]);
          }
        }
        if (isOperatorNode(child) && child.op === '/' && Array.isArray(child.args) && child.args.length === 2) {
          const numeratorLog = asLogFunctionNode(child.args[0]);
          const denominatorLog = asLogFunctionNode(child.args[1]);
          if (numeratorLog && denominatorLog) {
            const argNode = cloneExpressionNode(numeratorLog.args[0]);
            const baseNode = cloneExpressionNode(denominatorLog.args[0]);
            if (isEulerConstantNode(baseNode)) {
              return new FunctionNodeCtor('ln', [argNode]);
            }
            return new FunctionNodeCtor('log', [argNode, baseNode]);
          }
        }
        if (isFunctionNode(child) && child.name === 'log' && Array.isArray(child.args) && child.args.length === 2) {
          if (isEulerConstantNode(child.args[1])) {
            return new FunctionNodeCtor('ln', [cloneExpressionNode(child.args[0])]);
          }
        }
        return child;
      });
    }

    function convertForNumeric(value){
      if (mathRef.isFraction(value)) {
        return numericMath.divide(numericMath.bignumber(String(value.s * value.n)), numericMath.bignumber(String(value.d)));
      }
      if (mathRef.isBigNumber(value)) return numericMath.bignumber(value.toString());
      if (mathRef.isMatrix(value)) return value.map(convertForNumeric);
      if (mathRef.isUnit(value)) {
        const copy = value.clone();
        if (copy.value != null) copy.value = convertForNumeric(copy.value);
        return copy;
      }
      if (Array.isArray(value)) return value.map(convertForNumeric);
      if (value && Object.getPrototypeOf(value) === Object.prototype) {
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, convertForNumeric(item)]));
      }
      // Do not promote ordinary Number values (e.g. numerical algorithms) to fake extra precision.
      return value;
    }

    function buildNumericScope(source){
      const pairs = typeof source?.entries === 'function' && typeof source?.get === 'function'
        ? source.entries() : Object.entries(source || {});
      return new Map(Array.from(pairs, ([key, value]) => [key, convertForNumeric(value)]));
    }

    function isMathNode(value){
      return Boolean(value && value.isNode === true);
    }

    function unwrapRawArg(value, evalScope, { allowNode = false, preserveSymbolName = false } = {}){
      const flags = { allowNode, preserveSymbolName };
      if (value?.isParenthesisNode) return unwrapRawArg(value.content, evalScope, flags);
      if (value?.isArrayNode || Array.isArray(value)) {
        return (value.items || value).map(item => unwrapRawArg(item, evalScope, flags));
      }
      if (value?.isConstantNode && typeof value.value === 'string') return value.value;
      if (value?.isSymbolNode && preserveSymbolName) return value.name;
      if (!isMathNode(value) || allowNode) return value;
      try {
        return value.evaluate(evalScope);
      } catch (err) {
        // Fraction and Number constants such as pi cannot always be mixed.
        // Re-evaluate an argument (not the operation) in the numeric context.
        if (!numericMath || !/Cannot implicitly convert/.test(err?.message || '')) throw err;
        const numericArg = value.transform(numberConstantNode);
        return numericMath.evaluate(numericArg.toString({ parenthesis: 'all' }), buildNumericScope(evalScope));
      }
    }

    function buildEvalScope(rawScope){
      if (rawScope == null) return asCalculationScope(scope);
      return asCalculationScope(rawScope);
    }

    function asCalculationScope(source){
      if (!source) return new Map();
      if (typeof source.get === 'function' && typeof source.entries === 'function') {
        const entries = source.entries();
        if (typeof entries[Symbol.iterator] === 'function') return new Map(entries);
        // math.js wraps expression scopes in a Map adapter with an
        // iterator that has next() but is not itself iterable.
        const copy = new Map();
        for (let item = entries.next(); !item.done; item = entries.next()) copy.set(...item.value);
        return copy;
      }
      return new Map(Object.entries(source));
    }

    function formatApproxValue(value){
      if (!numericMath) return String(value ?? '—');
      if (numericMath.isFraction(value)) return formatApproxValue(convertForNumeric(value));
      if (numericMath.isMatrix(value)) return formatApproxValue(value.toArray());
      if (numericMath.isUnit(value)) return convertForNumeric(value).format({ precision: 14 });
      if (Array.isArray(value)) return '[' + value.map(formatApproxValue).join(', ') + ']';
      if (value && Object.getPrototypeOf(value) === Object.prototype) {
        return '{' + Object.entries(value).map(([key,item]) => JSON.stringify(key) + ': ' + formatApproxValue(item)).join(', ') + '}';
      }
      if (typeof value === 'function') return value.syntax || value.name;
      if (isMathNode(value)) return value.toString({ parenthesis:'auto' });
      if (typeof value === 'string' || value == null) return String(value);
      return numericMath.format(value, { precision: 14 });
    }

    function canUseDynamicDigits(value){
      return !!numericMath && (mathRef.isFraction(value) ||
        (numericMath.isBigNumber(value) && value.isFinite()));
    }

    function formatDecimalWithDigits(value, digits){
      const number = mathRef.isFraction(value) ? convertForNumeric(value) : value;
      const absolute = number.abs();
      // Large exponents would allocate enormous fixed-format strings; keep them in scientific form.
      const fixed = absolute.isZero() || (absolute.gte('1e-6') && absolute.lt('1e30'));
      const text = fixed ? number.toFixed(digits) : number.toExponential(digits);
      const [mantissa, exponent] = text.split('e');
      const trimmed = mantissa.replace(/(\.\d*?[1-9])0+$|\.0+$/, '$1');
      return exponent == null ? trimmed : trimmed + 'e' + exponent;
    }

    function updateApproxDisplay(){
      if (!approxResultEl) return '';
      let text = approxManualText ?? '—';
      let canIncrease = false;
      if (approxRawValue != null) {
        text = formatDecimalWithDigits(approxRawValue, approxDigitsShown);
        const finest = formatDecimalWithDigits(approxRawValue, MAX_DECIMAL_DIGITS);
        canIncrease = approxDigitsShown < MAX_DECIMAL_DIGITS && finest !== text;
      }
      approxResultEl.textContent = canIncrease ? text + '...' : text;
      if (lastSymbolicRaw == null) delete approxResultEl.dataset.rawValue;
      else approxResultEl.dataset.rawValue = text;
      if (moreDigitsButton) moreDigitsButton.style.display = resultMode === 'numeric' && canIncrease ? 'inline-flex' : 'none';
      return text;
    }

    function graphSample(value){
      if (mathRef.isUnit(value)) return 'units';
      if (mathRef.isMatrix(value) || Array.isArray(value)) return 'composite';
      if (mathRef.isComplex(value)) {
        if (value.im !== 0) return 'complex';
        value = value.re;
      }
      if (mathRef.isBigNumber(value)) value = value.toNumber();
      else if (mathRef.isFraction(value)) value = value.valueOf();
      if (typeof value !== 'number') return 'nonNumeric';
      return Number.isFinite(value) ? value : 'nonFinite';
    }

    function formatValue(value){
      if (value == null) return 'null';
      if (!math) return String(value);
      if (math.isMatrix && math.isMatrix(value)) {
        return value.toString();
      }
      if (math.isUnit && math.isUnit(value)) {
        return value.toString();
      }
      if (math.isComplex && math.isComplex(value)) {
        return value.toString();
      }
      if (math.isBigNumber && math.isBigNumber(value)) {
        return value.toString();
      }
      if (math.isFraction && math.isFraction(value)) {
        return beautifySymbols(value.toFraction(false));
      }
      if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') {
        return beautifySymbols(String(value));
      }
      if (Array.isArray(value)) {
        return `[${value.map(formatValue).join(', ')}]`;
      }
      if (isMathNode(value)) return beautifySymbols(value.toString({ parenthesis: 'auto' }));
      if (typeof value === 'function') return value.syntax || value.name;
      if (typeof value === 'object' && value !== null) {
        return '{' + Object.entries(value).map(([key,item]) => JSON.stringify(key) + ': ' + formatValue(item)).join(', ') + '}';
      }
      return beautifySymbols(String(value));
    }

    function powerWithinExactLimit(base, exponent){
      let value = 1n;
      let power = base;
      let remaining = exponent;
      while (remaining > 0n) {
        if (power >= EXACT_MAGNITUDE_LIMIT) throw exactLimitError();
        if (remaining & 1n) {
          value *= power;
          if (value >= EXACT_MAGNITUDE_LIMIT) throw exactLimitError();
        }
        remaining >>= 1n;
        if (remaining) power *= power;
      }
      return value;
    }

    function computeTetration(base, height){
      const baseRatio = exactRational(base);
      const heightRatio = exactRational(height);
      if (!baseRatio || !heightRatio || baseRatio[0] < 0n) {
        throw new Error(errorText('tetraDomain', 'tetra の底は 0 以上の有限実数、高さは有限実数を指定してください。'));
      }
      const [bNum, bDen] = baseRatio;
      const [hNum, hDen] = heightRatio;
      if (hNum === 0n || bNum === bDen) return [1n, 1n];
      const absHeight = hNum < 0n ? -hNum : hNum;
      if (absHeight > EXACT_FACTOR_LIMIT * hDen) throw exactLimitError();
      if (absHeight % hDen === 0n && bNum % bDen === 0n) {
        const iterations = Number(absHeight / hDen);
        const integerBase = bNum / bDen;
        let integer = 1n;
        for (let i = 0; i < iterations; i++) integer = powerWithinExactLimit(integerBase, integer);
        if (hNum >= 0n) return [integer, 1n];
        if (integer > 0n) return [1n, integer];
        throw new Error(errorText('tetraReciprocal', '底が 0 の負の高さで逆数が定義できません。'));
      }
      if (bNum === 0n) {
        throw new Error(errorText('tetraZeroHeight', '底が 0 のとき高さは整数を指定してください。'));
      }

      // For non-integer towers, interpolate linearly in log space between the
      // adjacent integer heights. Work in logs until the final approximation.
      const b = Math.log(ensureFiniteNumber(base));
      const whole = Number(absHeight / hDen);
      const fraction = Number(numericMath.divide(
        numericMath.bignumber(String(absHeight % hDen)), numericMath.bignumber(String(hDen))
      ));
      let logarithm = 0;
      for (let i = 0; i < whole && Number.isFinite(logarithm); i++) logarithm = b * Math.exp(logarithm);
      if (fraction > 0) logarithm += (b * Math.exp(logarithm) - logarithm) * fraction;
      const result = Math.exp(hNum < 0n ? -logarithm : logarithm);
      if (result === 0 || !Number.isFinite(result)) {
        throw new Error(errorText('tetraNumericalLimit', 'この非整数テトレーションは数値近似の範囲外です。'));
      }
      return result;
    }

    function computeSlog(base, value){
      const toLog = input => {
        const ratio = exactRational(input);
        if (!ratio || ratio[0] <= 0n) {
          throw new Error(errorText('slogDomain', 'slog の底と値は正の有限実数を指定してください。'));
        }
        return numericMath.log(numericMath.divide(
          numericMath.bignumber(String(ratio[0])), numericMath.bignumber(String(ratio[1]))
        )).toNumber();
      };
      const step = toLog(base);
      if (!(step > 1 / Math.E)) {
        throw new Error(errorText('slogBaseLimit', 'この slog は底が e^(1/e) より大きい範囲に対応しています。'));
      }
      const logValue = toLog(value);
      const magnitude = Math.abs(logValue);
      if (magnitude === 0) return 0;
      let lower = 0;
      for (let i = 0; i < EXACT_FACTOR_LIMIT; i++) {
        const upper = step * Math.exp(lower);
        if (upper <= lower) break;
        if (magnitude <= upper) {
          const height = i + (magnitude - lower) / (upper - lower);
          return logValue < 0 ? -height : height;
        }
        lower = upper;
      }
      throw new Error(errorText('slogConvergence', 'slog の高さを計算の上限内で特定できません。'));
    }

    const angleInputFunctions = new Set([
      'sin', 'cos', 'tan', 'sinh', 'cosh', 'tanh', 'csc', 'sec', 'cot'
    ]);
    const angleOutputFunctions = new Set([
      'asin', 'acos', 'atan', 'asinh', 'acosh', 'atanh', 'acsc', 'asec', 'acot'
    ]);

    function parseCalculationExpression(expr, engine = math){
      if (isMathNode(expr)) return expr;
      if (typeof expr === 'string' && expr.trim()) return engine.parse(expr);
      if (typeof expr === 'number' || mathRef.isFraction(expr) || mathRef.isBigNumber(expr)) {
        return new mathRef.ConstantNode(expr);
      }
      throw new Error(errorText('expressionParse', '式を解釈できませんでした。文字列または math.js のノードを渡してください。'));
    }

    function normalizeEquation(expr, engine){
      // math.js parses "=" as assignment, not equality. A quoted equation
      // can use "=" with any expression on the left.
      if (typeof expr === 'string') {
        const sides = expr.split(/(?<![!<>=])=(?!=)/);
        if (sides.length === 2 && sides.every(side => side.trim())) {
          return engine.parse(`(${sides[0]}) - (${sides[1]})`);
        }
      }
      const node = parseCalculationExpression(expr, engine);
      const subtract = (left, right) => new mathRef.OperatorNode('-', 'subtract', [left, right]);
      if (node.isOperatorNode && node.op === '==') return subtract(...node.args);
      if (node.isAssignmentNode && node.object?.isSymbolNode && !node.index) {
        return subtract(node.object, node.value);
      }
      if (node.isFunctionAssignmentNode) {
        return subtract(
          new mathRef.FunctionNode(node.name, node.params.map(name => new mathRef.SymbolNode(name))),
          node.expr);
      }
      return node;
    }

    function calculationVariable(value = 'x'){
      if (typeof value === 'string') {
        const parsed = mathRef.parse(value);
        if (parsed.isSymbolNode) return parsed.name;
      }
      throw new Error(errorText('calculusVariable', '変数名を1つ指定してください。'));
    }

    function finiteReal(value){
      if (typeof value !== 'number' && !mathRef.isBigNumber(value) && !mathRef.isFraction(value)) {
        throw new Error(errorText('calculusReal', '有限の実数を指定してください。'));
      }
      const number = ensureFiniteNumber(value);
      if (!Number.isFinite(number)) throw new Error(errorText('notFinite', '有限の数値ではありません。'));
      return number;
    }

    function numericOption(options, key, fallback, { min = Number.MIN_VALUE, max = Infinity, integer = false } = {}){
      if (options == null) options = {};
      if (Object.getPrototypeOf(Object(options)) !== Object.prototype && Object.getPrototypeOf(Object(options)) !== null) {
        throw new Error(errorText('calculusOptions', 'オプションはオブジェクトで指定してください。'));
      }
      const val = options[key] === undefined ? fallback : finiteReal(options[key]);
      if (val < min || val > max || (integer && !Number.isInteger(val))) {
        throw new Error(errorText('calculusOptionRange', 'オプション ${key} の値が範囲外です。', { key }));
      }
      return val;
    }

    function simplifySymbolic(node, substitutions = {}){
      // Do not apply the stock power-combining/distribution rules: e.g.
      // (x^2)^0.5 is |x| on the reals, not x. Retain variable quotients.
      const rules = mathRef.simplify.rules.filter(rule => typeof rule === 'function');
      return mathRef.simplify(node, [...rules, 'n+n -> 2*n', 'n*n -> n^2'], substitutions, {
        context: mathRef.simplify.realContext,
        exactFractions: true
      });
    }

    function numberConstantNode(node){
      if (node.isConstantNode && (mathRef.isFraction(node.value) || mathRef.isBigNumber(node.value))) {
        return new mathRef.ParenthesisNode(new mathRef.ConstantNode(finiteReal(node.value)));
      }
      return node;
    }

    function visitCalculationExpression(node, engine, compileNumerically, rejectDegrees = false){
      const mapNode = (part) => {
        if (part.isAssignmentNode || part.isFunctionAssignmentNode || part.isBlockNode) {
          throw new Error(errorText('calculusExpressionOnly', '微積分や求根では代入を含まない式を指定してください。'));
        }
        const child = compileNumerically ? numberConstantNode(part.map(mapNode)) : part.map(mapNode);
        if (!child.isFunctionNode) return child;
        if (child.name === 'ln') return new mathRef.FunctionNode('log', child.args);
        if (radianMode || (!compileNumerically && !rejectDegrees)) return child;
        const angleIn = angleInputFunctions.has(child.name);
        const angleOut = angleOutputFunctions.has(child.name);
        if (!angleIn && !angleOut) return child;
        if (rejectDegrees) {
          throw new Error(errorText('calculusSymbolicDegrees', '度モードの三角・双曲線関数は記号微積分に対応していません。ラジアンに切り替えてください。'));
        }
        const mul = (left, right) => new mathRef.OperatorNode('*', 'multiply', [left, right]);
        if (angleIn) return new mathRef.FunctionNode(child.fn, [mul(child.args[0], engine.parse('pi / 180')), ...child.args.slice(1)]);
        return mul(child, engine.parse('180 / pi'));
      };
      const mapped = mapNode(node);
      // Compile numerical work in the Number engine. Convert Fraction
      // constants before printing to preserve precedence (x^(1/2), not x^1/2).
      return compileNumerically ? engine.parse(mapped.toString({ parenthesis: 'all' })) : mapped;
    }

    function differentiateNode(node, variable){
      return simplifySymbolic(mathRef.derivative(node, variable, { simplify: false }));
    }

    function symbolicDerivative(expr, variable){
      const node = visitCalculationExpression(parseCalculationExpression(expr), mathRef, false, true);
      return differentiateNode(node, calculationVariable(variable));
    }

    function calculationNumberScope(rawScope){
      function convert(value){
        if (mathRef.isFraction(value) || mathRef.isBigNumber(value)) return finiteReal(value);
        if (mathRef.isMatrix(value)) return convert(value.toArray());
        if (Array.isArray(value)) return value.map(convert);
        return value;
      }
      return new Map([...asCalculationScope(rawScope)].map(([key, value]) => [key, convert(value)]));
    }

    function numericExpression(expr, equation, variables, rawScope){
      const original = equation ? normalizeEquation(expr, numericMath) : parseCalculationExpression(expr, numericMath);
      const fixed = preciseCalculationScope(rawScope);
      variables.forEach(name => fixed.delete(name));
      function fold(part){
        if (part.isSymbolNode && mathRef.isBigNumber(fixed.get(part.name))) {
          return new mathRef.ConstantNode(fixed.get(part.name));
        }
        if (part.isConstantNode && mathRef.isFraction(part.value)) {
          return new mathRef.ConstantNode(numericMath.evaluate(part.value.toFraction()));
        }
        const node = part.map(fold);
        if (node.isParenthesisNode && node.content.isConstantNode) return node.content;
        const foldableArithmetic = ['add', 'subtract', 'multiply', 'divide', 'unaryMinus', 'unaryPlus'];
        if (node.isOperatorNode
            && (foldableArithmetic.includes(node.fn) || (node.fn === 'pow'
              && node.args[1].isConstantNode && Number.isInteger(Number(node.args[1].value))
              && Math.abs(Number(node.args[1].value)) <= 128))
            && node.args.every(arg => arg.isConstantNode && (mathRef.isBigNumber(arg.value) || typeof arg.value === 'number'))) {
          const value = numericMath[node.fn](...node.args.map(arg => arg.value));
          if (mathRef.isBigNumber(value) && value.isFinite()) return new mathRef.ConstantNode(value);
        }
        return node;
      }
      return { original, binary: visitCalculationExpression(fold(original), mathRef, true) };
    }

    function preciseConstantNode(node){
      if (node.isConstantNode && mathRef.isFraction(node.value)) {
        // toString() alone prints a Fraction as n/d without parentheses
        // even as an exponent. Parse the exact ratio in a grouped node.
        return new mathRef.ParenthesisNode(numericMath.parse(node.value.toFraction()));
      }
      return node;
    }

    function preciseCalculationScope(rawScope){
      function convert(value){
        if (mathRef.isFraction(value)) {
          return numericMath.evaluate(value.toFraction());
        }
        if (mathRef.isBigNumber(value)) return value;
        if (mathRef.isMatrix(value)) return value.map(convert);
        if (Array.isArray(value)) return value.map(convert);
        if (typeof value === 'number' && Number.isFinite(value)) return numericMath.bignumber(value);
        return value;
      }
      return new Map([...asCalculationScope(rawScope)].map(([key, value]) => [key, convert(value)]));
    }

    function preciseEvaluator(node, variables, rawScope){
      const preciseScope = preciseCalculationScope(rawScope);
      const source = node.transform(preciseConstantNode);
      const compiled = numericMath.parse(source.toString({ parenthesis: 'all' })).compile();
      return (values) => {
        variables.forEach((name, i) => preciseScope.set(name, numericMath.bignumber(values[i])));
        const value = compiled.evaluate(preciseScope);
        const number = finiteReal(value);
        if (number === 0 && mathRef.isBigNumber(value) && !value.isZero()) {
          throw new Error(errorText('calculusCoordinatePrecision', '積分範囲や初期値を数値計算の精度で区別できません。尺度を変更してください。'));
        }
        return number;
      };
    }

    function hasLargeOperands(node, variables, rawScope, limit = Number.MAX_SAFE_INTEGER){
      const bindings = asCalculationScope(rawScope);
      return node.filter(part => {
        const value = part.isConstantNode ? part.value
          : part.isSymbolNode && !variables.includes(part.name) ? bindings.get(part.name) : undefined;
        return (typeof value === 'number' || mathRef.isBigNumber(value) || mathRef.isFraction(value))
          && Math.abs(Number(value)) > limit;
      }).length > 0;
    }

    function safeCoordinate(value){
      const number = finiteReal(value);
      const exact = mathRef.isFraction(value) ? numericMath.evaluate(value.toFraction()) : value;
      if (mathRef.isBigNumber(exact) && (
        (number === 0 && !exact.isZero()) ||
        (Math.abs(number) > Number.MAX_SAFE_INTEGER && !exact.eq(numericMath.bignumber(number)))
      )) {
        throw new Error(errorText('calculusCoordinatePrecision', '積分範囲や初期値を数値計算の精度で区別できません。尺度を変更してください。'));
      }
      return number;
    }

    function computeTaylorSeries(expr, variable = 'x', order = 5, center = 0, rawScope){
      const varName = calculationVariable(variable);
      const n = numericOption({ order }, 'order', 5, { min: 0, max: 32, integer: true });
      const a = safeCoordinate(center);
      const baseScope = calculationNumberScope(rawScope);
      baseScope.set(varName, a);
      const terms = [];
      const { original, binary } = numericExpression(expr, false, [varName], rawScope);
      if (n > 0 && hasLargeOperands(original, [varName], rawScope)) {
        throw new Error(errorText('calculusDerivativePrecision', '導関数の精度を確保できません。式や変数の尺度を変更してください。'));
      }
      let derivative = binary;
      let factorial = 1;
      for (let k = 0; k <= n; k++) {
        const value = k === 0
          ? preciseEvaluator(original, [varName], rawScope)([a])
          : finiteReal(derivative.evaluate(baseScope));
        const coeff = value / factorial;
        const coeffStr = mathRef.format(coeff, { precision: 12 });
        const base = a === 0 ? varName : `(${varName} - (${mathRef.format(a, { precision: 12 })}))`;
        terms.push(k === 0 ? coeffStr : `${coeffStr} * ${base}${k === 1 ? '' : `^${k}`}`);
        if (k < n) {
          derivative = differentiateNode(derivative, varName);
          factorial *= k + 1;
        }
      }
      return terms.join(' + ');
    }

    function adaptiveSimpson(fn, a, b, eps, maxDepth){
      const midpoint = (l, r) => l / 2 + r / 2;
      const simpson = (l, r, fl, fm, fr) => (r - l) / 6 * (fl + 4 * fm + fr);
      const notConverged = () => new Error(errorText('integralNotConverged',
        '指定の誤差内に積分が収束しませんでした。区間内に特異点がないか確認してください。'));
      let evaluations = 0;
      let errorEstimate = 0;
      function sample(x){
        if (++evaluations > 32768) throw notConverged();
        return fn(x);
      }
      function refine(l, r, fl, fm, fr, whole, epsLocal, depth){
        const m = midpoint(l, r);
        if (m === l || m === r) throw notConverged();
        const f1 = sample(midpoint(l, m));
        const f2 = sample(midpoint(m, r));
        const left = simpson(l, m, fl, f1, fm);
        const right = simpson(m, r, fm, f2, fr);
        const delta = left + right - whole;
        if (!Number.isFinite(delta)) throw notConverged();
        if (Math.abs(delta) <= 15 * epsLocal || depth <= 0) {
          // A panel can spend more than its share if other panels are
          // easier. The requested tolerance still applies to the total.
          errorEstimate += Math.abs(delta) / 15;
          if (errorEstimate > eps) throw notConverged();
          return left + right + delta / 15;
        }
        return refine(l, m, fl, f1, fm, left, epsLocal / 2, depth - 1)
          + refine(m, r, fm, f2, fr, right, epsLocal / 2, depth - 1);
      }
      // Several unequal panels prevent a periodic integrand from looking
      // constant merely because the first Simpson stencil hits one phase.
      const panels = 8;
      let left = a, fl = sample(a), sum = 0;
      for (let i = 1; i <= panels; i++) {
        const right = i === panels ? b : a + (b - a) * (i / panels) ** 1.125;
        const fm = sample(midpoint(left, right)), fr = sample(right);
        sum += refine(left, right, fl, fm, fr, simpson(left, right, fl, fm, fr), eps / panels, maxDepth);
        left = right;
        fl = fr;
      }
      return finiteReal(sum);
    }

    function numericIntegrate(expr, variable, lower, upper, options, rawScope){
      const varName = calculationVariable(variable);
      const a = safeCoordinate(lower);
      const b = safeCoordinate(upper);
      const tol = numericOption(options, 'tolerance', 1e-8);
      const depth = numericOption(options, 'maxDepth', 10, { min: 0, max: 16, integer: true });
      if (!Number.isFinite(b - a)) throw new Error(errorText('integralRange', '積分範囲は有限の実数で指定してください。'));
      const { original, binary } = numericExpression(expr, false, [varName], rawScope);
      if (a === b) return 0;
      // Constant arithmetic should not lose low-order terms before sampling.
      const independentArithmetic = original.filter(part => part.isFunctionNode
        || (part.isSymbolNode && part.name === varName)).length === 0;
      if (independentArithmetic) return finiteReal(preciseEvaluator(original, [varName], rawScope)([a]) * (b - a));
      let at;
      const limit = Math.min(Number.MAX_SAFE_INTEGER, tol / Number.EPSILON);
      if ([original, binary].some(node => hasLargeOperands(node, [varName], rawScope, limit))) {
        const evaluate = preciseEvaluator(original, [varName], rawScope);
        at = x => evaluate([x]);
      } else {
        const compiled = binary.compile();
        const baseScope = calculationNumberScope(rawScope);
        at = x => {
          baseScope.set(varName, x);
          return finiteReal(compiled.evaluate(baseScope));
        };
      }
      return a < b ? adaptiveSimpson(at, a, b, tol, depth) : -adaptiveSimpson(at, b, a, tol, depth);
    }

    function integrateExpressionSymbolic(expr, variable, rawScope){
      const varName = calculationVariable(variable);
      const source = visitCalculationExpression(parseCalculationExpression(expr), mathRef, false, true);
      const substitutions = asCalculationScope(rawScope);
      substitutions.delete(varName);
      const text = node => `(${node.toString({ parenthesis: 'all' })})`;
      const depends = node => node.filter(child => child.isSymbolNode && child.name === varName).length > 0;
      const simplify = node => simplifySymbolic(node, substitutions);
      const constantValue = node => {
        if (depends(node)) return undefined;
        try { return finiteReal(node.evaluate(substitutions)); } catch { return undefined; }
      };
      function slope(inner){
        try {
          const derivative = differentiateNode(inner, varName);
          const value = constantValue(derivative);
          return value !== undefined && value !== 0 ? text(derivative) : null;
        } catch { return null; }
      }
      const unsupported = () => new Error(errorText('integralSymbolicFailed', '指定した式の解析的積分を求められませんでした。numericIntegrate を利用してください。'));
      function integrate(node){
        if (node.isParenthesisNode) return integrate(node.content);
        if (!depends(node)) return `${text(node)} * ${varName}`;
        if (node.isSymbolNode) return `${varName}^2 / 2`;
        if (node.isOperatorNode) {
          const [left, right] = node.args;
          switch (node.fn) {
            case 'add':
            case 'subtract':
              return node.args.map(child => `(${integrate(child)})`).join(` ${node.op} `);
            case 'unaryMinus': return `-(${integrate(left)})`;
            case 'unaryPlus': return integrate(left);
            case 'multiply': {
              const dependent = node.args.filter(depends);
              if (dependent.length !== 1) throw unsupported();
              return [...node.args.filter(child => !depends(child)).map(text), `(${integrate(dependent[0])})`].join(' * ');
            }
            case 'divide': {
              if (!depends(right)) {
                if (constantValue(right) === 0) throw unsupported();
                return `(${integrate(left)}) / ${text(right)}`;
              }
              if (depends(left)) throw unsupported();
              const c = slope(right);
              if (!c) throw unsupported();
              return `${text(left)} * log(abs(${text(right)})) / ${c}`;
            }
            case 'pow': {
              const c = slope(left);
              const exponent = constantValue(right);
              if (!c || exponent === undefined) throw unsupported();
              if (exponent === -1) return `log(abs(${text(left)})) / ${c}`;
              return `${text(left)}^(${text(right)} + 1) / (${c} * (${text(right)} + 1))`;
            }
            default: throw unsupported();
          }
        }
        if (node.isFunctionNode && node.args.length === 1) {
          const [inner] = node.args;
          const c = slope(inner);
          if (!c) throw unsupported();
          const u = text(inner);
          const formulas = {
            sin: `-cos(${u})`, cos: `sin(${u})`,
            tan: `-log(abs(cos(${u})))`, cot: `log(abs(sin(${u})))`,
            sinh: `cosh(${u})`, cosh: `sinh(${u})`,
            tanh: `log(cosh(${u}))`, exp: `exp(${u})`
          };
          if (!Object.hasOwn(formulas, node.name)) throw unsupported();
          return `(${formulas[node.name]}) / ${c}`;
        }
        throw unsupported();
      }
      return simplify(integrate(simplify(source))).toString({ parenthesis: 'auto' });
    }

    function newtonSolve(expr, variable = 'x', guess = 0, options, rawScope){
      const varName = calculationVariable(variable);
      const node = numericExpression(expr, true, [varName], rawScope);
      const result = solveNewton([node], [varName], [guess], options, rawScope, 32, 1e-10);
      return result[0];
    }

    function solveLinearSystem(matrix, vector){
      // Preserve the documented math.js matrix/column shape and exact values.
      return math.lusolve(matrix, vector);
    }

    function newtonSystem(equations, variables, initialGuess, options, rawScope){
      if (!Array.isArray(equations) || equations.length === 0) {
        throw new Error(errorText('systemEquationsArray', '方程式の配列を渡してください。'));
      }
      if (!Array.isArray(variables) || variables.length !== equations.length) {
        throw new Error(errorText('systemVariableCount', '変数リストは方程式の数と一致している必要があります。'));
      }
      const names = variables.map(calculationVariable);
      if (new Set(names).size !== names.length) throw new Error(errorText('systemVariablesDistinct', '同じ変数を重複して指定できません。'));
      const guess = initialGuess ?? names.map(() => 0);
      if (!Array.isArray(guess) || guess.length !== names.length) {
        throw new Error(errorText('systemInitialGuess', '初期値は変数と同じ個数の実数で指定してください。'));
      }
      const nodes = equations.map(expr => numericExpression(expr, true, names, rawScope));
      const solution = solveNewton(nodes, names, guess, options, rawScope, 24, 1e-9);
      return Object.fromEntries(names.map((name, index) => [name, solution[index]]));
    }

    function solveNewton(nodes, names, guess, options, rawScope, defaultIterations, defaultTolerance){
      const maxIter = numericOption(options, 'maxIterations', defaultIterations, { min: 1, max: 256, integer: true });
      const tol = numericOption(options, 'tolerance', defaultTolerance, { max: 0.1 });
      const local = calculationNumberScope(rawScope);
      const fs = nodes.map(({ original, binary }) => original
        ? preciseEvaluator(original, names, rawScope)
        : () => finiteReal(binary.evaluate(local)));
      const jac = nodes.map(({ binary }) => names.map(name => differentiateNode(binary, name).compile()));
      const run = compiled => finiteReal(compiled.evaluate(local));
      let thresholds;
      let current = guess.map(safeCoordinate);
      for (let iter = 0; iter <= maxIter; iter++) {
        names.forEach((name, index) => local.set(name, current[index]));
        // Re-evaluate the original equation, not a rounded derivative AST.
        const residuals = fs.map(evaluate => evaluate(current));
        if (residuals.every(val => val === 0)) return current;
        // Tighten each residual test for small-scale equations; using a small
        // variable step alone can "solve" an equation with no root.
        thresholds ??= residuals.map(val => Math.min(1, Math.abs(val) || 1) * tol);
        const matrix = jac.map(row => row.map(run));
        const delta = names.length === 1
          ? [residuals[0] / matrix[0][0]]
          : mathRef.lusolve(matrix, residuals.map(val => [val])).map(row => row[0]);
        if (delta.some(step => !Number.isFinite(step))) {
          throw new Error(errorText('newtonDerivativeZero', '導関数が 0 に近いためニュートン法が収束しません。'));
        }
        if (residuals.every((val, i) => Math.abs(val) <= thresholds[i])
            && delta.every((step, i) => Math.abs(step) <= tol * Math.max(1, Math.abs(current[i])))) {
          return current;
        }
        if (iter === maxIter) break;
        const next = current.map((x, i) => finiteReal(x - delta[i]));
        if (next.every((x, i) => x === current[i])) break;
        current = next;
      }
      throw new Error(errorText('iterationNotConverged', '指定した反復回数内に収束しませんでした。'));
    }

    function optimize(expr, variable = 'x', guess = 0, options, rawScope, maximize = false){
      const varName = calculationVariable(variable);
      const { original, binary } = numericExpression(expr, false, [varName], rawScope);
      if (hasLargeOperands(original, [varName], rawScope)) {
        throw new Error(errorText('calculusDerivativePrecision', '導関数の精度を確保できません。式や変数の尺度を変更してください。'));
      }
      const first = differentiateNode(binary, varName);
      const second = differentiateNode(first, varName);
      const solutions = solveNewton([{ binary: first }], [varName], [guess], options, rawScope, 32, 1e-10);
      const point = solutions[0];
      const local = calculationNumberScope(rawScope);
      local.set(varName, point);
      const curvature = finiteReal(second.evaluate(local));
      const curvatureTol = numericOption(options, 'curvatureTolerance', 1e-7, { min: 0 });
      if (Math.abs(curvature) <= curvatureTol) {
        throw new Error(errorText('extremumUnclassified', '二階微分で極値かどうかを判定できませんでした。'));
      }
      if (maximize && curvature > 0) {
        throw new Error(errorText('maximizeFoundMinimum', '指定の初期値付近では最大値ではなく最小値が見つかりました。'));
      }
      if (!maximize && curvature < 0) {
        throw new Error(errorText('minimizeFoundMaximum', '指定の初期値付近では最小値ではなく最大値が見つかりました。'));
      }
      return { point, value: preciseEvaluator(original, [varName], rawScope)([point]) };
    }

    // Keep coercion here as strict as the real-valued formulas: a Boolean,
    // string, unit or one-element matrix must not silently become a scalar.
    function statsReal(value){
      if (typeof value === 'number') return value;
      if (mathRef.isBigNumber(value)) return value.toNumber();
      if (mathRef.isFraction(value)) return value.valueOf();
      if (mathRef.isComplex(value) && value.im === 0) return value.re;
      return NaN;
    }

    function statsInteger(value){
      if (mathRef.isFraction(value) && value.n % value.d !== 0n) return NaN;
      if (mathRef.isBigNumber(value) && !value.isInteger()) return NaN;
      const n = statsReal(value);
      return Number.isSafeInteger(n) ? n : NaN;
    }

    function statsFloor(value){
      if (mathRef.isFraction(value)) {
        const magnitude = value.n / value.d;
        return Number(value.s < 0n ? -magnitude - (value.n % value.d === 0n ? 0n : 1n) : magnitude);
      }
      if (mathRef.isBigNumber(value)) return value.floor().toNumber();
      return Math.floor(statsReal(value));
    }

    function statsProbability(value){
      // Convert a Fraction through its BigInt fields, not valueOf/toString.
      // Keep the smaller side even if the larger side rounds to 1 at 128 digits.
      if (mathRef.isFraction(value)) {
        if ((value.s < 0n && value.n !== 0n) || value.n > value.d) return null;
        const den = numericMath.bignumber(value.d.toString());
        return [numericMath.bignumber(value.n.toString()).div(den),
          numericMath.bignumber((value.d - value.n).toString()).div(den)];
      }
      const p = numericMath.bignumber(mathRef.isBigNumber(value) ? value.toString() : statsReal(value));
      if (!p.isFinite() || p.lt(0) || p.gt(1)) return null;
      return [p, numericMath.bignumber(1).minus(p)];
    }

    function digammaReal(x){
      let z = statsReal(x);
      if (!Number.isFinite(z)) throw new Error(errorText('digammaFinite', 'digamma の引数は有限の実数で指定してください。'));
      if (z <= 0) throw new Error(errorText('digammaPositive', 'digamma は正の実数引数にのみ対応します。'));
      let result = 0;
      while (z < 12) {
        result -= 1 / z;
        z += 1;
      }
      const inv = 1 / z;
      const inv2 = inv * inv;
      return result + Math.log(z) - 0.5 * inv - inv2 * (1 / 12 - inv2 * (
        1 / 120 - inv2 * (1 / 252 - inv2 * (1 / 240 - inv2 / 132))));
    }

    // Euler–Maclaurin for sum((x/(x+k))^s), scaled to keep the first
    // term equal to 1. This is also the analytic continuation at x=1.
    function scaledHurwitz(s, x, terms){
      const count = Math.max(terms, Math.ceil(s) + 16);
      let sum = 0;
      for (let k = 0; k < count; k++) sum += Math.exp(-s * Math.log1p(k / x));
      const a = x + count;
      const scale = Math.exp(-s * Math.log1p(count / x));
      let correction = 0;
      let factor = s / a;
      // B_(2j)/(2j)! for j=1,…,6.
      const coefficients = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000];
      for (let j = 0; j < coefficients.length; j++) {
        correction += coefficients[j] * factor;
        factor *= ((s + 2 * j + 1) / a) * ((s + 2 * j + 2) / a);
      }
      return sum + scale * (a / (s - 1) + 0.5 + correction);
    }

    function polygammaReal(order, x){
      const m = statsInteger(order);
      if (!Number.isFinite(m) || m < 0) {
        throw new Error(errorText('polygammaOrder', 'polygamma の階数は 0 以上の整数を指定してください。'));
      }
      if (m > 1024) throw new Error(errorText('polygammaLimit', 'polygamma の階数は 1024 まで指定できます。'));
      if (m === 0) return digammaReal(x);
      const value = statsReal(x);
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error(errorText('polygammaPositive', 'polygamma は正の実数引数にのみ対応します。'));
      }
      const s = m + 1;
      const logMagnitude = logGammaReal(s) - s * Math.log(value) + Math.log(scaledHurwitz(s, value, 24));
      return (m % 2 === 0 ? -1 : 1) * Math.exp(logMagnitude);
    }

    function harmonicNumber(n, r = 1){
      const count = statsInteger(n);
      if (!Number.isFinite(count) || count < 0) {
        throw new Error(errorText('harmonicFirstArg', 'harmonic の第1引数には 0 以上の整数を指定してください。'));
      }
      const order = statsReal(r);
      if (!Number.isFinite(order) || order <= 0) {
        throw new Error(errorText('harmonicSecondArg', 'harmonic の第2引数には正の実数を指定してください。'));
      }
      if (count === 0) return 0;
      if (order === 1 && count > 1024) return digammaReal(count + 1) + 0.5772156649015329;
      if (count > 100000) throw new Error(errorText('harmonicLimit', '一般化調和数の項数は 100000 まで指定できます。'));
      // Add smallest terms first so that rounding does not discard each one.
      let sum = 0;
      for (let k = count; k >= 1; k--) sum += Math.pow(k, -order);
      return sum;
    }

    function riemannZeta(s, terms = 32){
      const sigma = statsReal(s);
      if (!Number.isFinite(sigma)) {
        throw new Error(errorText('zetaFinite', 'zeta の引数は有限の実数で指定してください。'));
      }
      if (sigma === 1) throw new Error(errorText('zetaOneDiverges', 'zeta(1) は発散します。'));
      const count = statsInteger(terms);
      if (!Number.isFinite(count) || count < 1 || count > 8192) {
        throw new Error(errorText('zetaTerms', 'zeta の項数は 1〜8192 の整数で指定してください。'));
      }
      if (sigma === 0) return -0.5;
      if (sigma < -0.5) {
        // Reflection. Reduce around the nearest zero before multiplying by
        // π, so arguments just either side of a trivial zero keep their sign.
        const phase = sigma % 4;
        if (phase === 0 || phase === -2) return 0;
        const middle = phase >= -3 && phase <= -1;
        const sin = (middle ? -1 : 1) * Math.sin(Math.PI * (middle ? phase + 2 : phase < -3 ? phase + 4 : phase) / 2);
        const logMagnitude = sigma * Math.log(2 * Math.PI) - Math.log(Math.PI)
          + Math.log(Math.abs(sin)) + logGammaReal(1 - sigma) + Math.log(riemannZeta(1 - sigma, count));
        return Math.sign(sin) * Math.exp(logMagnitude);
      }
      if (sigma >= 55) return 1; // Sum of all remaining terms is below half an ulp.
      return scaledHurwitz(sigma, 1, Math.max(24, count));
    }

    function logGammaReal(z){
      const value = statsReal(z);
      if (!Number.isFinite(value)) throw new Error(errorText('logGammaFinite', 'logGamma の引数は有限の実数で指定してください。'));
      if (value <= 0) throw new Error(errorText('logGammaPositive', 'logGamma は正の実数引数にのみ対応します。'));
      if (value === 1 || value === 2) return 0;
      if (value < 0.5) {
        // sin(πx)/(πx) is 1 in double precision for sufficiently small x.
        if (value < 1e-8) return -Math.log(value) - 0.5772156649015329 * value;
        return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * value)) - logGammaReal(1 - value);
      }
      let sum = LANCZOS_COEFFS[0];
      const v = value - 1;
      for (let i = 1; i < LANCZOS_COEFFS.length; i++) {
        sum += LANCZOS_COEFFS[i] / (v + i);
      }
      // These coefficients use g = 7, irrespective of the array length.
      const t = v + 7.5;
      return 0.5 * Math.log(2 * Math.PI) + (v + 0.5) * Math.log(t) - t + Math.log(sum);
    }

    function gammaReal(z){
      const value = statsReal(z);
      if (!Number.isFinite(value)) throw new Error(errorText('gammaFinite', 'gamma の引数は有限の実数で指定してください。'));
      if (value > 0) return Math.exp(logGammaReal(value));
      if (Number.isInteger(value)) throw new Error(errorText('gammaPole', 'gamma は 0 以下の整数で定義されません。'));
      const phase = value % 2;
      const reduced = phase < -1.5 ? phase + 2 : phase < -0.5 ? -1 - phase : phase;
      const sin = Math.sin(Math.PI * reduced);
      const logMagnitude = Math.log(Math.PI) - Math.log(Math.abs(sin)) - logGammaReal(1 - value);
      return Math.sign(sin) * Math.exp(logMagnitude);
    }

    function stirlingCorrection(x){
      const inv = 1 / x;
      const sq = inv * inv;
      return inv * (1 / 12 - sq * (1 / 360 - sq * (1 / 1260 - sq / 1680)));
    }

    function betaReal(x, y){
      const left = statsReal(x);
      const right = statsReal(y);
      if (!Number.isFinite(left) || left <= 0) {
        throw new Error(errorText('betaFirstArg', 'beta の第1引数には正の実数を指定してください。'));
      }
      if (!Number.isFinite(right) || right <= 0) {
        throw new Error(errorText('betaSecondArg', 'beta の第2引数には正の実数を指定してください。'));
      }
      const a = Math.max(left, right);
      const b = Math.min(left, right);
      if (a < 16) return Math.exp(logGammaReal(a) + logGammaReal(b) - logGammaReal(a + b));
      const logRatio = Math.log1p(b / a);
      const correction = stirlingCorrection(a) - stirlingCorrection(a + b);
      const logA = Math.log(a);
      if (b < 16) {
        return Math.exp(logGammaReal(b) - b * logA - (a + b - 0.5) * logRatio + b + correction);
      }
      return Math.exp(-a * logRatio - b * Math.log1p(a / b)
        - 0.5 * (Math.log(b) - logRatio) + 0.5 * Math.log(2 * Math.PI)
        + correction + stirlingCorrection(b));
    }

    function lambertWReal(x, branch = 0){
      const value = statsReal(x);
      if (!Number.isFinite(value)) throw new Error(errorText('lambertFinite', 'lambertW の引数は有限の実数で指定してください。'));
      const branchIndex = statsInteger(branch);
      if (!Number.isFinite(branchIndex)) {
        throw new Error(errorText('lambertBranchInteger', 'lambertW のブランチは整数で指定してください。'));
      }
      if (branchIndex !== 0 && branchIndex !== -1) {
        throw new Error(errorText('lambertBranchRange', 'この実装では分枝 0 と -1 のみ対応しています。'));
      }
      const minValue = -1 / Math.E;
      if (branchIndex === 0 && value < minValue) {
        throw new Error(errorText('lambertPrincipalDomain', 'lambertW の主枝は x ≥ -1/e の範囲でのみ定義されます。'));
      }
      if (branchIndex === -1 && (value < minValue || value >= 0)) {
        throw new Error(errorText('lambertNegativeDomain', 'lambertW の分枝 -1 は -1/e ≤ x < 0 の範囲でのみ定義されます。'));
      }
      if (value === 0) return 0;
      if (value === minValue) return -1;
      // Subtract the distance from the rounded -1/e to the real branch
      // point before the square root magnifies that error.
      const p = Math.sqrt(2 * Math.E * (value - minValue - 1.2428753672788363e-17));
      if (p < 0.003) {
        const q = branchIndex === 0 ? p : -p;
        return -1 + q * (1 + q * (-1 / 3 + q * (11 / 72 + q * (-43 / 540 + q * 769 / 17280))));
      }
      let lo, hi, f;
      const logValue = Math.log(Math.abs(value));
      if (branchIndex === -1) {
        lo = 2 * logValue - 2;
        hi = -1;
        f = w => w + Math.log(-w) - logValue;
      } else if (value >= 1) {
        lo = 0;
        hi = logValue + 1;
        f = w => w + Math.log(w) - logValue;
      } else {
        lo = value < 0 ? Math.max(-1, value * Math.E) : 0;
        hi = value < 0 ? value : Math.min(value, 1);
        f = w => w * Math.exp(w) - value;
      }
      // The transformed function is increasing on each of these brackets.
      for (let i = 0; i < 64; i++) {
        const mid = lo + (hi - lo) / 2;
        if (mid === lo || mid === hi) return Math.abs(f(lo)) < Math.abs(f(hi)) ? lo : hi;
        const residual = f(mid);
        if (residual === 0) return mid;
        if (residual < 0) lo = mid;
        else hi = mid;
      }
      return lo + (hi - lo) / 2;
    }

    function logErfcPositive(value){
      if (value < 1.25) return Math.log1p(-mathRef.erf(value));
      if (!Number.isFinite(value * value)) return -Infinity;
      // Γ(1/2,x²)/√π: evaluate the upper tail directly by continued
      // fraction (modified Lentz), avoiding cancellation in 1−erf(x).
      const z = value * value;
      let b = z + 0.5;
      let c = 1e300;
      let d = 1 / b;
      let fraction = d;
      for (let i = 1; i <= 256; i++) {
        const a = -i * (i - 0.5);
        b += 2;
        d = 1 / (b + a * d);
        c = b + a / c;
        const factor = c * d;
        fraction *= factor;
        if (Math.abs(factor - 1) <= 4 * Number.EPSILON) {
          return -z + Math.log(value * fraction) - 0.5 * Math.log(Math.PI);
        }
      }
      throw new Error(errorText('erfcConvergence', 'erfc の計算が収束しませんでした。'));
    }

    function erfcReal(x){
      const value = statsReal(x);
      if (Number.isNaN(value)) throw new Error(errorText('erfcReal', 'erfc の引数には実数を指定してください。'));
      const magnitude = Math.abs(value);
      const tail = magnitude >= 28 ? 0 : Math.exp(logErfcPositive(magnitude));
      return value < 0 ? 2 - tail : tail;
    }

    function erfReal(x){
      const value = statsReal(x);
      if (Number.isNaN(value)) throw new Error(errorText('erfReal', 'erf の引数には実数を指定してください。'));
      return value >= -6 && value <= 6 ? mathRef.erf(value) : Math.sign(value);
    }

    function normalParameters(mu, sigma, name){
      const mean = statsReal(mu);
      const stdev = statsReal(sigma);
      if (!Number.isFinite(mean)) throw new Error(errorText(name + 'Mean', name + ' の平均には有限の実数を指定してください。'));
      if (!Number.isFinite(stdev) || stdev <= 0) throw new Error(errorText(name + 'Sigma', name + ' の標準偏差は正の実数で指定してください。'));
      return [mean, stdev];
    }

    function standardized(x, mean, stdev){
      const diff = x - mean;
      return Number.isFinite(diff) ? diff / stdev : x / stdev - mean / stdev;
    }

    function normalPdfReal(x, mu = 0, sigma = 1){
      const [mean, stdev] = normalParameters(mu, sigma, 'normalPdf');
      const value = statsReal(x);
      if (!Number.isFinite(value)) throw new Error(errorText('normalPdfInput', 'normalPdf の第1引数は有限の実数で指定してください。'));
      const z = standardized(value, mean, stdev);
      return Math.exp(-0.5 * z * z - Math.log(stdev) - 0.5 * Math.log(2 * Math.PI));
    }

    function standardNormalCdf(z){
      return z < 0 ? erfcReal(-z / Math.SQRT2) / 2 : 1 - erfcReal(z / Math.SQRT2) / 2;
    }

    function normalCdfReal(x, mu = 0, sigma = 1){
      const [mean, stdev] = normalParameters(mu, sigma, 'normalCdf');
      const value = statsReal(x);
      if (Number.isNaN(value)) throw new Error(errorText('normalCdfInput', 'normalCdf の第1引数は実数で指定してください。'));
      return standardNormalCdf(standardized(value, mean, stdev));
    }

    function normalInvReal(p, mu = 0, sigma = 1){
      const [mean, stdev] = normalParameters(mu, sigma, 'normalInv');
      const probabilities = statsProbability(p);
      if (!probabilities) throw new Error(errorText('normalInvRange', 'normalInv の確率は 0〜1 の範囲で指定してください。'));
      const [prob, complement] = probabilities;
      if (prob.isZero()) return -Infinity;
      if (complement.isZero()) return Infinity;
      const lower = prob.lte(complement);
      const tail = lower ? prob : complement;
      const probability = tail.toNumber();
      let z;
      if (probability < 0.02425) {
        // Acklam's lower-tail approximation; use the actual smaller tail
        // for either sign, not 1−Number(p).
        const q = Math.sqrt(-2 * (probability >= 1e-300 ? Math.log(probability) : tail.ln().toNumber()));
        const num = (((((-7.784894002430293e-3 * q - 0.3223964580411365) * q - 2.400758277161838) * q
          - 2.549732539343734) * q + 4.374664141464968) * q + 2.938163982698783);
        const den = ((((7.784695709041462e-3 * q + 0.3224671290700398) * q + 2.445134137142996) * q
          + 3.754408661907416) * q + 1);
        z = num / den;
      } else {
        const q = tail.minus(0.5).toNumber();
        const r = q * q;
        const num = (((((-39.69683028665376 * r + 220.9460984245205) * r - 275.9285104469687) * r
          + 138.357751867269) * r - 30.66479806614716) * r + 2.506628277459239) * q;
        const den = ((((-54.47609879822406 * r + 161.5858368580409) * r - 155.6989798598866) * r
          + 66.80131188771972) * r - 13.28068155288572) * r + 1;
        z = num / den;
      }
      // Refine in the log domain if either the CDF or its derivative
      // would underflow; the slope of log CDF is PDF/CDF.
      if (probability >= 1e-300 && probability < 0.5) {
        z -= (standardNormalCdf(z) - probability) / (Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI));
      } else if (probability < 1e-300) {
        const logCdf = logErfcPositive(-z / Math.SQRT2) - Math.LN2;
        const slope = Math.exp(-0.5 * z * z - 0.5 * Math.log(2 * Math.PI) - logCdf);
        z -= (logCdf - tail.ln().toNumber()) / slope;
      }
      return mean + stdev * (lower ? z : -z);
    }

    function poissonLogMass(k, rate){
      if (k < 16) return k * Math.log(rate) - rate - logGammaReal(k + 1);
      const diff = (rate - k) / k;
      // Avoid subtracting two ~k*log(k) terms near the mode. The Taylor
      // series for d−log1p(d) remains accurate even when d is tiny.
      let deviance;
      if (Math.abs(diff) < 0.125) {
        let term = diff * diff;
        deviance = term / 2;
        for (let j = 3; j <= 20; j++) {
          term *= -diff;
          deviance += term / j;
        }
        deviance *= k;
      } else {
        deviance = rate - k + k * (Math.log(k) - Math.log(rate));
      }
      return -deviance - stirlingCorrection(k) - 0.5 * Math.log(2 * Math.PI * k);
    }

    function poissonPmfReal(k, lambda){
      const rate = statsReal(lambda);
      if (!Number.isFinite(rate) || rate <= 0) throw new Error(errorText('poissonMean', 'poissonPmf の平均には正の実数を指定してください。'));
      const count = statsInteger(k);
      if (!Number.isFinite(count) || count < 0) throw new Error(errorText('poissonCount', 'poissonPmf の回数には 0 以上の整数を指定してください。'));
      return Math.exp(poissonLogMass(count, rate));
    }

    function poissonCdfReal(k, lambda){
      const rate = statsReal(lambda);
      if (!Number.isFinite(rate) || rate <= 0) throw new Error(errorText('poissonCdfMean', 'poissonCdf の平均には正の実数を指定してください。'));
      const count = statsFloor(k);
      if (count < 0) return 0;
      if (k === Infinity || (mathRef.isBigNumber(k) && !k.isFinite() && k.isPositive())) return 1;
      if (!Number.isSafeInteger(count)) throw new Error(errorText('poissonCdfCutoff', 'poissonCdf の上限には安全な範囲の実数を指定してください。'));
      const descending = count < rate;
      let i = descending ? count : count + 1;
      const logMass = poissonLogMass(i, rate);
      // Start at the largest mass on the chosen side of the mode, then
      // add relative masses. Even a subnormal boundary mass can contribute.
      let term = 1;
      let sum = 1;
      for (let step = 0; step <= 100000; step++) {
        const ratio = descending ? i / rate : rate / (i + 1);
        // At the initial ratio a geometric bound can prove the entire
        // tail rounds to zero, so far-away thresholds need no iteration.
        if (step === 0 && ratio < 1
          && logMass - Math.log1p(-ratio) < Math.log(Number.MIN_VALUE) - Math.LN2) return descending ? 0 : 1;
        if (ratio < 1 && term * ratio / (1 - ratio) <= sum * Number.EPSILON) {
          const logTail = logMass + Math.log(sum);
          return descending ? Math.exp(logTail) : -Math.expm1(logTail);
        }
        if (descending) i--;
        else i++;
        term *= ratio;
        sum += term;
      }
      throw new Error(errorText('poissonCdfLimit', 'poissonCdf はこの上限と平均では反復上限に達しました。'));
    }

    const BINOMIAL_MAX_TRIALS = 10000;

    function binomialMass(k, n, p, q){
      const m = Math.min(k, n - k);
      let coefficient = 1n;
      for (let i = 1; i <= m; i++) coefficient = coefficient * BigInt(n - m + i) / BigInt(i);
      return numericMath.bignumber(coefficient.toString()).times(p.pow(k)).times(q.pow(n - k));
    }

    function binomialDistribution(k, n, p, cumulative){
      const name = cumulative ? 'binomialCdf' : 'binomialPmf';
      const trials = statsInteger(n);
      if (!Number.isFinite(trials) || trials < 0) {
        throw new Error(errorText(name + 'Trials', name + ' の試行回数には 0 以上の整数を指定してください。'));
      }
      if (trials > BINOMIAL_MAX_TRIALS) throw new Error(errorText('binomialLimit', '二項分布の試行回数は 10000 まで指定できます。'));
      const probabilities = statsProbability(p);
      if (!probabilities) throw new Error(errorText(name + 'Probability', name + ' の成功確率は 0〜1 の範囲で指定してください。'));
      const successes = cumulative ? statsFloor(k) : statsInteger(k);
      if (Number.isNaN(successes) || (!cumulative && successes < 0)) {
        throw new Error(errorText(name + 'Successes', name + ' の成功回数には ' + (cumulative ? '実数' : '0 以上の整数') + 'を指定してください。'));
      }
      if (successes < 0) return 0;
      if (successes > trials) return cumulative ? 1 : 0;
      if (cumulative && successes === trials) return 1;
      const [prob, complement] = probabilities;
      if (prob.isZero()) return successes === 0 || cumulative ? 1 : 0;
      if (complement.isZero()) return successes === trials ? 1 : 0;
      if (!cumulative) return binomialMass(successes, trials, prob, complement);
      const lower = successes < prob.times(trials + 1).floor().toNumber();
      const tailEnd = lower ? successes : trials - successes - 1;
      const [a, b] = lower ? [prob, complement] : [complement, prob];
      const odds = b.div(a);
      let term = binomialMass(tailEnd, trials, a, b);
      let sum = term;
      for (let i = tailEnd; i > 0; i--) {
        term = term.times(i).times(odds).div(trials - i + 1);
        const next = sum.plus(term);
        if (next.eq(sum)) break;
        sum = next;
      }
      return lower ? sum : numericMath.bignumber(1).minus(sum);
    }

    function logitReal(p){
      const probabilities = statsProbability(p);
      if (!probabilities) throw new Error(errorText('logitRange', 'logit は 0 と 1 の間の値で指定してください。'));
      const [prob, complement] = probabilities;
      if (prob.isZero()) return -Infinity;
      if (complement.isZero()) return Infinity;
      return prob.ln().minus(complement.ln()).toNumber();
    }

    function sigmoidReal(x){
      const value = statsReal(x);
      if (Number.isNaN(value)) throw new Error(errorText('sigmoidReal', 'sigmoid の引数には実数を指定してください。'));
      if (!Number.isFinite(value)) return value > 0 ? 1 : 0;
      if (value >= 0) return 1 / (1 + Math.exp(-value));
      const expPos = Math.exp(value);
      return expPos / (1 + expPos);
    }

    function adaptRealApproximation(target, value){
      // Preserve the original double's decimal representation so math.js
      // can compose it with BigNumbers without an implicit conversion error.
      // This conversion does not increase the precision of the result.
      return target === numericMath && typeof value === 'number' && Number.isFinite(value)
        ? numericMath.bignumber(String(value)) : value;
    }

    function bindMath(mathjs){
      mathRef = mathjs;
      math = mathjs.create(mathjs.all);
      math.config({ number: 'Fraction', precision: 64, matrix: 'Matrix' });
      numericMath = mathjs.create(mathjs.all);
      numericMath.config({ number: 'BigNumber', precision: 128, matrix: 'Matrix' });

      const fractionFallbackSkip = new Set(['config', 'import', 'createUnit', 'chain', 'typed', 'evaluate', 'parser']);
      const fractionFallbackPatterns = [
        /Cannot implicitly convert a number to a Fraction/,
        /Cannot implicitly convert .* to Fraction/,
        /Cannot implicitly convert .* to BigNumber or vice versa/,
        /TypeError: Unexpected type of argument in function/
      ];
      const needsFractionFallback = (error) => {
        const message = error?.message || '';
        return fractionFallbackPatterns.some(pattern => pattern.test(message));
      };
      const convertForFallback = (value, ctx) => {
        if (ctx?.isFraction?.(value)) return value.valueOf();
        if (ctx?.isBigNumber?.(value)) return value.toNumber();
        if (ctx?.isComplex?.(value)) {
          const re = convertForFallback(value.re, ctx);
          const im = convertForFallback(value.im, ctx);
          return typeof ctx?.complex === 'function' ? ctx.complex(re, im) : { re, im };
        }
        if (ctx?.isMatrix?.(value)) {
          return value.map(item => convertForFallback(item, ctx));
        }
        if (Array.isArray(value)) {
          return value.map(item => convertForFallback(item, ctx));
        }
        return value;
      };
      const wrapFunctionWithFractionFallback = (target, name, numericTarget) => {
        if (!target || typeof name !== 'string' || fractionFallbackSkip.has(name)) return;
        const original = target[name];
        if (typeof original !== 'function' || original._fractionSafeWrapped) return;
        const wrapper = function fractionSafeWrapper(...args){
          const context = this || target;
          const detectionContext = (context && (
            typeof context.isFraction === 'function' ||
            typeof context.isBigNumber === 'function' ||
            typeof context.isComplex === 'function' ||
            typeof context.isMatrix === 'function'
          )) ? context : target;
          try {
            return original.apply(context, args);
          } catch (err) {
            if (needsFractionFallback(err)) {
              const converted = args.map(arg => convertForFallback(arg, detectionContext));
              try {
                return original.apply(context, converted);
              } catch (innerErr) {
                if (!needsFractionFallback(innerErr)) throw innerErr;
                const numericCtx = numericTarget || null;
                const numericFn = numericCtx && typeof numericCtx[name] === 'function' ? numericCtx[name] : null;
                if (!numericFn) throw innerErr;
                const numericArgs = converted.map(arg => convertForFallback(arg, numericCtx || detectionContext));
                const numericResult = numericFn.apply(numericCtx, numericArgs);
                return convertForFallback(numericResult, detectionContext);
              }
            }
            throw err;
          }
        };
        wrapper._fractionSafeWrapped = true;
        try { Object.defineProperty(wrapper, 'name', { value: original.name || name }); } catch {}
        for (const key of Reflect.ownKeys(original)) {
          if (key === 'length' || key === 'name' || key === 'arguments' || key === 'caller' || key === 'prototype') continue;
          const descriptor = Object.getOwnPropertyDescriptor(original, key);
          if (descriptor) {
            try { Object.defineProperty(wrapper, key, descriptor); } catch {}
          }
        }
        target[name] = wrapper;
      };
      const baseFractionFallbackNames = [
        'sqrt', 'cbrt', 'nthRoot', 'pow',
        'exp', 'expm1', 'log', 'log10', 'log2', 'log1p', 'ln',
        'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
        'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
        'sec', 'csc', 'cot', 'asec', 'acsc', 'acot',
        'sech', 'csch', 'coth', 'asech', 'acsch', 'acoth'
      ];
      const applyFractionFallbacks = (target, extraNames = []) => {
        if (!target) return;
        const mathWithTransform = target.expression?.mathWithTransform;
        const numericMathWithTransform = numericMath?.expression?.mathWithTransform;
        const names = new Set([
          ...baseFractionFallbackNames,
          ...extraNames
        ]);
        names.forEach(fnName => {
          if (!fnName || typeof fnName !== 'string') return;
          wrapFunctionWithFractionFallback(target, fnName, numericMath);
          if (mathWithTransform) {
            wrapFunctionWithFractionFallback(mathWithTransform, fnName, numericMathWithTransform);
          }
        });
      };
      applyFractionFallbacks(math);

      function mapStructure(target, input, mapper){
        if (Array.isArray(input)) {
          return input.map(item => mapStructure(target, item, mapper));
        }
        if (target.isMatrix(input)) return input.map(item => mapper(item));
        return mapper(input);
      }

      function exactInteger(value, name, errorKey){
        const pair = (typeof value === 'number' && !Number.isSafeInteger(value))
          ? null : exactRational(value);
        if (pair && pair[0] >= 0n && pair[0] % pair[1] === 0n) {
          const integer = pair[0] / pair[1];
          if (integer >= EXACT_MAGNITUDE_LIMIT) throw exactLimitError();
          return integer;
        }
        throw new Error(errorText(errorKey, name + ' の引数には 0 以上の整数を指定してください。'));
      }

      // Products increase monotonically. Bound both the number of terms and the
      // exact accumulator before formatting or handing it back to math.js.
      function integerProduct(n, k, combination = false){
        if (k > EXACT_FACTOR_LIMIT) throw exactLimitError();
        let result = 1n;
        for (let i = 1n; i <= k; i++) {
          result *= n - k + i;
          if (combination) result /= i;
          if (result >= EXACT_MAGNITUDE_LIMIT) throw exactLimitError();
        }
        return result;
      }

      const circularInputs = ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'];
      const circularOutputs = ['asin', 'acos', 'atan', 'acsc', 'asec', 'acot', 'atan2'];
      const hyperbolics = ['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
        'sech', 'csch', 'coth', 'asech', 'acsch', 'acoth'];

      // Capture the original functions once so both typed math contexts can
      // use the same arithmetic without their wrappers recursing into each other.
      const trigBase = Object.fromEntries([...circularInputs, ...circularOutputs, ...hyperbolics]
        .map(name => [name, numericMath[name].bind(numericMath)]));
      const toPreciseScalar = value => mathRef.isFraction(value)
        ? numericMath.divide(numericMath.bignumber(String(value.s * value.n)), numericMath.bignumber(String(value.d)))
        : value;
      const inDegrees = value => numericMath.isComplex(value)
        ? numericMath.multiply(value, 180 / Math.PI)
        : numericMath.divide(numericMath.multiply(toPreciseScalar(value), numericMath.bignumber(180)), numericMath.pi);
      const inRadians = value => numericMath.isComplex(value)
        ? numericMath.multiply(value, Math.PI / 180)
        : numericMath.divide(numericMath.multiply(toPreciseScalar(value), numericMath.pi), numericMath.bignumber(180));
      const angleUnit = numericMath.unit('rad');

      function createMathOverrides(targetMath, numericPeer){
        if (!targetMath) return {};

        const overrides = {};
        const resultFromRatio = ([num, den]) => {
          if (targetMath === math) return targetMath.fraction(num, den);
          const numerator = targetMath.bignumber(String(num));
          return den === 1n ? numerator : targetMath.divide(numerator, targetMath.bignumber(String(den)));
        };
        const resultFromInteger = n => resultFromRatio([n, 1n]);
        overrides.factorial = value => mapStructure(targetMath, value, item => {
          const n = exactInteger(item, 'factorial', 'factorialNonNegativeInteger');
          return resultFromInteger(integerProduct(n, n));
        });
        overrides.permutations = (value, count) => mapStructure(targetMath, value, item => {
          const n = exactInteger(item, 'permutations', 'permutationsInteger');
          const k = count === undefined ? n : exactInteger(count, 'permutations', 'permutationsInteger');
          if (k > n) {
            throw new Error(errorText('permutationsRange', 'permutations の第2引数は第1引数以下の整数で指定してください。'));
          }
          return resultFromInteger(integerProduct(n, k));
        });
        overrides.combinations = (value, count) => mapStructure(targetMath, value, item => {
          if (count === undefined) {
            throw new Error(errorText('combinationsSecondArg', 'combinations の第2引数には 0 以上の整数を指定してください。'));
          }
          const n = exactInteger(item, 'combinations', 'combinationsInteger');
          const k = exactInteger(count, 'combinations', 'combinationsInteger');
          if (k > n) {
            throw new Error(errorText('combinationsRange', 'combinations の第2引数は第1引数以下の整数で指定してください。'));
          }
          return resultFromInteger(integerProduct(n, k > n - k ? n - k : k, true));
        });
        overrides.baseDecode = (value, base) => {
          const radix = ensureRadix(base);
          return mapStructure(targetMath, value, item => resultFromRatio(parseRadixText(item, radix)));
        };
        overrides.baseEncode = (value, base, precision) => {
          const radix = ensureRadix(base);
          const digits = clampRadixPrecision(precision);
          return mapStructure(targetMath, value, item => {
            const pair = exactRational(item);
            if (!pair) throw new Error(errorText('notFinite', '有限の数値ではありません。'));
            return encodeRadix(pair, radix, digits);
          });
        };
        overrides.baseConvert = (value, fromBase, toBase, precision) => {
          const from = ensureRadix(fromBase);
          const to = ensureRadix(toBase);
          const digits = clampRadixPrecision(precision);
          return mapStructure(targetMath, value, item => encodeRadix(parseRadixText(item, from), to, digits));
        };
        overrides.ln = function(value){
          const logContext = (targetMath && typeof targetMath.log === 'function')
            ? targetMath
            : numericPeer;
          if (!logContext || typeof logContext.log !== 'function') {
            throw new Error(errorText('lnUnavailable', '自然対数関数 ln が利用できません。'));
          }
          return logContext.log(value);
        };
        function rawCalculation(handler){
          function invoke(args, injectedMath, rawScope){
            if (!Array.isArray(args) || !injectedMath) {
              // Direct JS calls do not supply a math.js scope.
              return handler(Array.from(arguments), buildEvalScope());
            }
            return handler(args, buildEvalScope(rawScope));
          }
          invoke.rawArgs = true;
          return invoke;
        }
        const expressionArg = (node, local) => unwrapRawArg(node, local, { allowNode: true });
        const variableArg = (node, local) => unwrapRawArg(node, local, { preserveSymbolName: true });
        const valueArg = (node, local) => unwrapRawArg(node, local);

        overrides.simplify = rawCalculation(([expr, substitutions], local) => {
          const node = parseCalculationExpression(expressionArg(expr, local), targetMath);
          const values = substitutions === undefined ? {} : valueArg(substitutions, local);
          return simplifySymbolic(node, values);
        });
        overrides.derivative = rawCalculation(([expr, variable], local) =>
          symbolicDerivative(expressionArg(expr, local), variableArg(variable, local)));
        overrides.integral = rawCalculation(([expr, variable, lower, upper, options], local) => {
          const body = expressionArg(expr, local), name = variableArg(variable, local);
          if (lower === undefined && upper === undefined) return integrateExpressionSymbolic(body, name, local);
          if (lower === undefined || upper === undefined) {
            throw new Error(errorText('integralBounds', '定積分を求める場合は下限と上限を両方指定してください。'));
          }
          return numericIntegrate(body, name, valueArg(lower, local), valueArg(upper, local), valueArg(options, local), local);
        });
        overrides.integrate = overrides.integral;
        [...circularInputs, ...circularOutputs, ...hyperbolics].forEach(name => {
          const takesAngle = circularInputs.includes(name);
          const returnsAngle = circularOutputs.includes(name);
          const convertInput = value => {
            if (mathRef.isUnit(value)) {
              if (!takesAngle || !value.equalBase(angleUnit) || value.value == null) {
                throw new Error(errorText('angleInput', '三角関数に渡せる単位付きの値は、明示的な角度だけです。'));
              }
              if (!mathRef.isFraction(value.value)) return value;
              // Recreate the original angle in the BigNumber context instead
              // of scaling an already converted radian value twice.
              const units = value.formatUnits();
              return numericMath.unit(toPreciseScalar(value.toNumeric(units)), units);
            }
            return takesAngle && !radianMode ? inRadians(value) : toPreciseScalar(value);
          };
          const convertOutput = result => returnsAngle && !radianMode
            ? mapStructure(numericMath, result, inDegrees) : result;
          if (name === 'atan2') {
            // Keep math.js's shape checks and paired/scalar broadcasting.
            overrides[name] = (y, x) => convertOutput(trigBase[name](
              mapStructure(numericMath, y, convertInput), mapStructure(numericMath, x, convertInput)
            ));
          } else {
            overrides[name] = value => mapStructure(numericMath, value, item => (
              convertOutput(trigBase[name](convertInput(item)))
            ));
          }
        });

        overrides.tetra = function(base, height){
          const result = computeTetration(base, height);
          return Array.isArray(result) ? resultFromRatio(result) : result;
        };
        overrides.slog = function(base, value){
          return computeSlog(base, value);
        };
        overrides.gamma = function(x){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, gammaReal(value)));
        };
        overrides.beta = function(a, b){
          return mapStructure(targetMath, a, left => mapStructure(targetMath, b, right => adaptRealApproximation(targetMath, betaReal(left, right))));
        };
        overrides.taylorSeries = rawCalculation(([expr, variable, order, center], local) =>
          computeTaylorSeries(expressionArg(expr, local), variableArg(variable, local), valueArg(order, local), valueArg(center, local), local));
        overrides.numericIntegrate = rawCalculation(([expr, variable, lower, upper, options], local) =>
          numericIntegrate(expressionArg(expr, local), variableArg(variable, local), valueArg(lower, local), valueArg(upper, local), valueArg(options, local), local));
        overrides.solveEq = rawCalculation(([expr, variable, guess, options], local) =>
          newtonSolve(expressionArg(expr, local), variableArg(variable, local), valueArg(guess, local), valueArg(options, local), local));
        overrides.solveSystem = rawCalculation(([equations, variables, guess, options], local) =>
          newtonSystem(expressionArg(equations, local), variableArg(variables, local), valueArg(guess, local), valueArg(options, local), local));
        overrides.solveLinear = solveLinearSystem;
        overrides.minimize = rawCalculation(([expr, variable, guess, options], local) =>
          optimize(expressionArg(expr, local), variableArg(variable, local), valueArg(guess, local), valueArg(options, local), local));
        overrides.maximize = rawCalculation(([expr, variable, guess, options], local) =>
          optimize(expressionArg(expr, local), variableArg(variable, local), valueArg(guess, local), valueArg(options, local), local, true));
        overrides.digamma = function(x){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, digammaReal(value)));
        };
        overrides.polygamma = function(order, x){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, polygammaReal(order, value)));
        };
        overrides.harmonic = function(n, r){
          return mapStructure(targetMath, n, value => adaptRealApproximation(targetMath, harmonicNumber(value, r)));
        };
        overrides.zeta = function(s, terms){
          return mapStructure(targetMath, s, value => adaptRealApproximation(targetMath, riemannZeta(value, terms)));
        };
        overrides.logGamma = function(x){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, logGammaReal(value)));
        };
        overrides.lambertW = function(x, branch){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, lambertWReal(value, branch)));
        };
        overrides.normalPdf = function(x, mu, sigma){
          return adaptRealApproximation(targetMath, normalPdfReal(x, mu, sigma));
        };
        overrides.normalCdf = function(x, mu, sigma){
          return adaptRealApproximation(targetMath, normalCdfReal(x, mu, sigma));
        };
        overrides.normalInv = function(p, mu, sigma){
          return adaptRealApproximation(targetMath, normalInvReal(p, mu, sigma));
        };
        overrides.poissonPmf = function(k, lambda){
          return adaptRealApproximation(targetMath, poissonPmfReal(k, lambda));
        };
        overrides.poissonCdf = function(k, lambda){
          return adaptRealApproximation(targetMath, poissonCdfReal(k, lambda));
        };
        overrides.binomialPmf = function(k, n, p){
          return binomialDistribution(k, n, p, false);
        };
        overrides.binomialCdf = function(k, n, p){
          return binomialDistribution(k, n, p, true);
        };
        overrides.logit = function(p){
          return adaptRealApproximation(targetMath, logitReal(p));
        };
        overrides.sigmoid = function(x){
          return adaptRealApproximation(targetMath, sigmoidReal(x));
        };
        overrides.erf = function(x){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, erfReal(value)));
        };
        overrides.erfc = function(x){
          return mapStructure(targetMath, x, value => adaptRealApproximation(targetMath, erfcReal(value)));
        };

        // Integer-order real Bessel functions, evaluated at binary64 precision.
        for (const kind of ['j', 'y', 'i', 'k']) {
          overrides[`bessel${kind}`] = (order, x) => adaptRealApproximation(targetMath, besselInteger(kind, order, x, targetMath));
        }

        return overrides;
      }

      const mathOverrides = createMathOverrides(math, numericMath);
      math.import(mathOverrides, { override: true });
      applyFractionFallbacks(math, Object.keys(mathOverrides));

      const numericOverrides = createMathOverrides(numericMath, math);
      numericMath.import(numericOverrides, { override: true });
      updateVariables();
      renderSymbolicResult(lastSymbolicRaw);
      updateHistory();
      updateExpressionPreview();
    }

    function besselInteger(kind, order, value, engine){
      const real = v => {
        if (typeof v === 'number' || engine.isBigNumber?.(v) || engine.isFraction?.(v)) return Number(v.valueOf());
        return NaN;
      };
      const n = real(order), x = real(value);
      const exactOrder = engine.isBigNumber?.(order) ? order.isInteger()
        : engine.isFraction?.(order) ? order.d === 1n || order.d === 1
        : Number.isInteger(order);
      const mayBeZero = kind === 'j' || kind === 'i';
      if (!exactOrder || n < 0 || n > 12 || !Number.isFinite(x)
        || x > 12 || (!(mayBeZero && x === 0) && x < 1e-9)) {
        throw new RangeError(`Bessel ${kind.toUpperCase()}: n = 0–12 (integer), ${mayBeZero ? 'x = 0 or ' : ''}1e-9 ≤ x ≤ 12.`);
      }
      if (x === 0) return n === 0 ? 1 : 0;
      if (kind === 'k') {
        // DLMF 10.32.9. Positive integrand; at t=32 the omitted tail is negligible
        // throughout the restricted domain above, even for n=12 and x=1e-9.
        const h = 1 / 32;
        let weighted = 0;
        for (let k = 0; k <= 1024; k++) {
          const t = h * k;
          const weight = k === 0 || k === 1024 ? 1 : k % 2 === 0 ? 2 : 4;
          weighted += weight * Math.exp(-x * Math.cosh(t)) * Math.cosh(n * t);
        }
        return weighted * h / 3;
      }

      // DLMF 10.2.2, 10.25.2, 10.8.1. Each series term follows from the previous
      // one; fixed 64 terms are ample for the restricted argument range.
      const u = x / 2;
      const z = u * u;
      let term = 1, hn = 0;
      for (let j = 1; j <= n; j++) {
        term *= u / j;
        hn += 1 / j;
      }
      let sum = term, correction = 0;
      let psiSum = term * (hn - 2 * 0.5772156649015329);
      let hk = 0;
      const factor = kind === 'i' ? z : -z;
      for (let k = 1; k <= 64; k++) {
        term *= factor / (k * (n + k));
        const corrected = term - correction;
        const next = sum + corrected;
        correction = (next - sum) - corrected;
        sum = next;
        if (kind === 'y') {
          hk += 1 / k;
          hn += 1 / (n + k);
          psiSum += term * (hk + hn - 2 * 0.5772156649015329);
        }
      }
      if (kind !== 'y') return sum;
      let singular = 0;
      if (n > 0) {
        let item = u ** (-n);
        for (let j = 1; j < n; j++) item *= j;
        singular += item;
        for (let k = 1; k < n; k++) {
          item *= z / (k * (n - k));
          singular += item;
        }
      }
      return (2 * Math.log(u) * sum - psiSum - singular) / Math.PI;
    }

    const precisionFunctions = new Set([
      'abs', 'sqrt', 'cbrt', 'nthRoot', 'pow', 'log', 'ln', 'log2', 'log10', 'log1p',
      'exp', 'expm1', 'sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'atan2',
      'sec', 'csc', 'cot', 'asec', 'acsc', 'acot', 'sinh', 'cosh', 'tanh',
      'asinh', 'acosh', 'atanh', 'sech', 'csch', 'coth', 'asech', 'acsch', 'acoth',
      'floor', 'ceil', 'round', 'fix', 'sign', 'fraction', 'bignumber', 'number',
      'complex', 're', 'im', 'conj', 'arg', 'unit', 'sum', 'prod', 'min', 'max', 'mean',
      'det', 'trace', 'transpose', 'inv', 'dot', 'cross', 'norm', 'mod', 'gcd', 'lcm'
    ]);
    const replayableFunctions = new Set([...precisionFunctions,
      'erf', 'erfc', 'logit', 'sigmoid', 'normalPdf', 'normalCdf', 'normalInv',
      'poissonPmf', 'poissonCdf', 'binomialPmf', 'binomialCdf',
      'gamma', 'beta', 'digamma', 'polygamma', 'harmonic', 'zeta', 'logGamma', 'lambertW',
      'besselj', 'bessely', 'besseli', 'besselk', 'factorial', 'combinations', 'permutations',
      'baseDecode', 'baseEncode', 'baseConvert', 'tetra', 'slog'
    ]);

    function isReplayable(node, permitted = replayableFunctions){
      return !node.filter(part =>
        part.isFunctionAssignmentNode || (part.isFunctionNode &&
          (!part.fn?.isSymbolNode || !permitted.has(part.name) || Object.hasOwn(scope, part.name)))
      ).length;
    }

    function isTypeMismatch(error){
      return /Cannot implicitly convert|Unexpected type of argument|Dimension must be/.test(error?.message || '');
    }

    function parseWorksheet(expr){
      try { return { node: math.parse(expr), engine: math }; }
      catch (error) {
        // The Fraction parser can reject syntactically valid numeric literals.
        try { return { node: numericMath.parse(expr), engine: numericMath }; }
        catch { throw error; }
      }
    }

    function evaluatedValue(result){
      if (!mathRef.isResultSet(result)) return { hasValue: true, value: result };
      return result.entries.length
        ? { hasValue: true, value: result.entries.length === 1 ? result.entries[0] : result.entries }
        : { hasValue: false, value: undefined };
    }

    function evaluateExpression(){
      if (!active || destroyed) return;
      if (!math) {
        notifyStatusKey('engineWaiting', '数学エンジンの初期化を待っています…');
        return;
      }
      const displayExpr = (expressionMode === 'pretty'
        ? expressionInputPretty?.value : expressionInputClassic?.value) || '';
      let expr;
      let snapshot;
      let output;
      try {
        expr = convertPrettyToAscii(displayExpr).trim();
        if (!expr) {
          notifyStatusKey('enterExpression', '式を入力してください。');
          return;
        }
        const checked = parseWorksheet(expr);
        const { node } = checked;
        if (node.isConstantNode && node.value === undefined) {
          notifyStatusKey('enterExpression', '式を入力してください。');
          return;
        }
        const replayable = isReplayable(node);
        const hasAssignment = node.filter(part => part.isAssignmentNode || part.isFunctionAssignmentNode).length > 0;
        snapshot = cloneScope(scope, true);
        let result;
        let engine = checked.engine;
        if (engine === math) {
          try {
            result = node.compile().evaluate(scope);
          } catch (error) {
            if (!replayable || !isTypeMismatch(error)) throw error;
            restoreScope(cloneScope(snapshot, true));
            engine = numericMath;
          }
        }
        if (engine === numericMath) {
          const localScope = buildNumericScope(snapshot);
          result = numericMath.parse(expr).compile().evaluate(localScope);
          if (hasAssignment) {
            // Do not replace pre-existing Fractions/Units when only another binding changed.
            for (const assignment of node.filter(part => part.isAssignmentNode)) {
              let rootNode = assignment.object;
              while (rootNode?.isAccessorNode) rootNode = rootNode.object;
              const name = rootNode?.name;
              if (localScope.has(name)) scope[name] = localScope.get(name);
            }
          }
        }
        const { hasValue, value } = evaluatedValue(result);
        if (hasValue) {
          let approx = value;
          if (engine === math && !hasAssignment && isReplayable(node, precisionFunctions) &&
              (typeof value === 'number' || mathRef.isUnit(value)) &&
              !node.filter(part => part.isConditionalNode || part.isRelationalNode || part.isSymbolNode && Object.hasOwn(snapshot, part.name)).length) {
            try {
              const candidate = evaluatedValue(numericMath.parse(expr).compile().evaluate(buildNumericScope(snapshot)));
              if (candidate.hasValue && (numericMath.isBigNumber(candidate.value) || mathRef.isUnit(candidate.value))) {
                approx = candidate.value;
              }
            } catch (error) {
              if (!isTypeMismatch(error)) throw error;
            }
          }
          const symbolic = formatValue(value);
          const display = setResults(symbolic, approx);
          scope.ans = value;
          output = { expr: displayExpr.trim(), symbolic, approx: display };
        } else {
          // Semicolon-suppressed statements have run, but do not replace ans with undefined.
          setResults(null, null);
        }
      } catch (error) {
        if (snapshot) restoreScope(snapshot);
        setResults(resultText('errorLabel', 'Error'), error.message || String(error));
        notifyStatusKey('error', 'エラー: {message}', { message: error.message || error });
        return;
      }
      if (output) addHistory(output);
      updateVariables();
      totalComputations += 1;
      try { awardXp && awardXp(12, { type: 'compute', expression: expr }); } catch {}
      notifyStatusKey('calculationComplete', '計算が完了しました。');
    }

    function canPlotWithNumber(node, xmin, xmax){
      // Canvas only uses doubles. Fast path for simple, bounded radian curves;
      // ambiguous syntax, units, custom bindings and domains use the full worksheet engine.
      if (!radianMode || xmax - xmin < 1e-2 || Math.max(Math.abs(xmin), Math.abs(xmax)) > 1024) return false;
      const isX = arg => arg?.isSymbolNode && arg.name === 'x';
      const isSmallConstant = arg => {
        if (!arg?.isConstantNode || !numericMath.isBigNumber(arg.value)) return false;
        const n = arg.value.abs();
        return n.isZero() || (n.gte('1e-6') && n.lte(1024) && n.precision() <= 14);
      };
      function simple(part, depth = 0){
        if (depth > 10 || !part) return false;
        if (isX(part) || isSmallConstant(part)) return true;
        if (part.isParenthesisNode) return simple(part.content, depth + 1);
        if (part.isFunctionNode) {
          if (!part.fn?.isSymbolNode || !['sin', 'cos'].includes(part.name) ||
              Object.hasOwn(scope, part.name) || part.args.length !== 1) return false;
          const [arg] = part.args;
          if (isX(arg) || isSmallConstant(arg)) return true;
          return arg.isOperatorNode && arg.op === '*' &&
            ((isX(arg.args[0]) && isSmallConstant(arg.args[1])) ||
            (isSmallConstant(arg.args[0]) && isX(arg.args[1])));
        }
        if (!part.isOperatorNode) return false;
        // Only x is supported as denominator: exact zero becomes an ordinary gap.
        if (part.op === '/') return isX(part.args[1]) && simple(part.args[0], depth + 1);
        return ['+', '-', '*'].includes(part.op) && part.args.every(arg => simple(arg, depth + 1));
      }
      return simple(node);
    }

    function plotGraph(){
      if (!active || destroyed) return;
      if (!math) {
        notifyStatusKey('engineWaiting', '数学エンジンの初期化を待っています…');
        return;
      }
      function reject(message){
        clearGraph();
        graphMessage.textContent = message;
        graphMessage.dataset.graphState = 'custom';
      }
      const total = 320;
      const left = graphXMin.value.trim();
      const right = graphXMax.value.trim();
      const xmin = Number(left);
      const xmax = Number(right);
      const span = xmax - xmin;
      if (!left || !right || !Number.isFinite(xmin) || !Number.isFinite(xmax) || !(span > 0)) {
        reject(graphText('invalidRange', '範囲は有限で xmin < xmax となるように設定してください。'));
        return;
      }
      const xs = Array.from({ length: total + 1 }, (_, i) => i === total ? xmax : xmin + span * (i / total));
      if (!Number.isFinite(span) || xs.some((x,i) => !Number.isFinite(x) || (i > 0 && x <= xs[i-1]))) {
        reject(graphText('unrepresentableRange', 'グラフの範囲を十分な精度で分割できません。'));
        return;
      }

      let compiled;
      let snapshot;
      let usesWorksheetFunction;
      let usesNumber;
      try {
        const expr = convertPrettyToAscii(graphInput.value).trim();
        if (!expr) {
          reject(graphText('emptyExpression', 'グラフ式を入力してください。'));
          return;
        }
        const node = numericMath.parse(expr);
        if (node.filter(part => part.isAssignmentNode || part.isFunctionAssignmentNode).length) {
          reject(graphText('mutationUnsupported', 'グラフでは代入・関数定義はできません。'));
          return;
        }
        usesWorksheetFunction = node.filter(part => (part.isFunctionNode && !part.fn?.isSymbolNode) ||
          (part.isSymbolNode && typeof scope[part.name] === 'function')).length > 0;
        usesNumber = !usesWorksheetFunction && canPlotWithNumber(node, xmin, xmax);
        compiled = (usesWorksheetFunction ? math.parse(expr) : usesNumber ? mathRef.parse(expr) : node).compile();
        if (!usesNumber) snapshot = cloneScope(scope, true);
      } catch (error) {
        reject(graphText('parseFailed', () => '式の解析に失敗しました: ' + error.message, { message: error.message }));
        return;
      }

      const points = [];
      let validPoints = 0;
      let ymin = Infinity;
      let ymax = -Infinity;
      // Every input sample has its own binding for x, and a gap is not confused with the next valid point.
      const gaps = { units: 0, composite: 0, complex: 0, nonNumeric: 0, nonFinite: 0, evaluation: 0 };
      let firstError = null;
      for (const x of xs) {
        let sample;
        try {
          if (usesNumber) {
            sample = graphSample(compiled.evaluate({ x }));
          } else if (usesWorksheetFunction) {
            // User-defined functions close over the stable worksheet scope. Give them the
            // point's x and restore all bindings after evaluating this point.
            restoreScope(cloneScope(snapshot, true));
            scope.x = math.fraction(numericMath.bignumber(String(x)).toFixed());
            sample = graphSample(compiled.evaluate(scope));
          } else {
            const localScope = buildNumericScope(snapshot);
            localScope.set('x', numericMath.bignumber(String(x)));
            sample = graphSample(compiled.evaluate(localScope));
          }
        } catch (error) {
          sample = 'evaluation';
          firstError ??= error.message;
        } finally {
          if (usesWorksheetFunction) restoreScope(snapshot);
        }
        if (typeof sample === 'number') {
          validPoints++;
          ymin = Math.min(ymin, sample);
          ymax = Math.max(ymax, sample);
          points.push({ x, y: sample });
        } else {
          gaps[sample]++;
          points.push(null);
        }
      }

      const reasons = Object.entries({
        units:'単位付き', composite:'ベクトル/行列', complex:'複素数',
        nonNumeric:'数値以外', nonFinite:'非有限', evaluation:'評価エラー'
      }).filter(([key]) => gaps[key]).map(([key, label]) =>
        graphText('reasons.' + key, () => label + ': ' + gaps[key], { count: gaps[key] })
      ).join(', ');
      const extra = reasons
        ? graphText('summaryExtra', () => ' / 除外 ' + reasons, { items: reasons })
        : '';
      const detail = firstError
        ? '\n' + graphText('evaluationDetail', () => '最初の評価エラー: ' + firstError, { message: firstError })
        : '';
      if (!validPoints) {
        reject(graphText('noPoints', '描画できる点がありません。', { detail: '' }) + extra + detail);
        return;
      }
      drawGraph(points, [xmin, xmax], [ymin, ymax]);
      graphMessage.textContent = graphText('summary', () => '描画ポイント: ' + validPoints + ' / ' + xs.length, { count: validPoints, total: xs.length }) + extra + detail;
      graphMessage.dataset.graphState = 'custom';
      totalGraphs += 1;
      try { awardXp && awardXp(8, { type: 'graph', expression: graphInput.value }); } catch {}
    }

    function refreshShortcutState(){
      const activeEl = document.activeElement;
      if (container.contains(activeEl) && isEditableElement(activeEl)) {
        lockShortcuts();
      } else {
        unlockShortcuts();
      }
    }

    let focusBeforeLoad = null;
    function focusWorksheet(){
      if (!expressionInput) return;
      expressionInput.focus({ preventScroll: true });
      const rect = expressionInput.getBoundingClientRect();
      if (rect.height <= 0) return;
      const footer = document.querySelector('#player-summary:not(.collapsed) .player-status-card');
      const footerRect = footer?.getBoundingClientRect();
      const bottom = footerRect?.height ? Math.min(window.innerHeight, footerRect.top) : window.innerHeight;
      const targetTop = Math.max(8, (bottom - rect.height) / 2);
      if (rect.top < 8 || rect.bottom > bottom - 8) {
        window.scrollBy({ top: rect.top - targetTop, behavior: 'instant' });
      }
    }

    function start(){
      if (active) return;
      active = true;
      if (math) focusWorksheet();
      else focusBeforeLoad = document.activeElement;
      notifyStatusKey('ready', '数学ラボの準備が整いました。');
      refreshShortcutState();
    }

    function stop(){
      if (!active) return;
      active = false;
      unlockShortcuts();
    }

    function destroy(){
      if (destroyed) return;
      destroyed = true;
      stop();
      container.removeEventListener('focusin', handleFocusIn);
      container.removeEventListener('focusout', handleFocusOut);
      unlockShortcuts();
      while (localeCleanup.length) {
        const cleanup = localeCleanup.pop();
        try { cleanup?.(); } catch (error) {
          console.warn('[math_lab:i18n] Failed to cleanup locale listener:', error);
        }
      }
      localeBindings.length = 0;
      lastStatusDescriptor = null;
      lastStatusTimestamp = null;
      try { root && root.contains(container) && root.removeChild(container); } catch {}
    }

    function getScore(){
      return totalComputations * 2 + totalGraphs * 3;
    }

    buildKeypad();
    buildWorkspace();
    registerLocaleBinding(() => {
      updateVariables();
      updateHistory();
    });
    setupLocaleSync();
    setResults(null, null);

    ensureMathJax()
      .then(() => {
        if (destroyed) return;
        renderSymbolicResult(lastSymbolicRaw);
        updateExpressionPreview();
        updateHistory();
      })
      .catch(() => {});

    ensureMathJs()
      .then(mathjs => {
        if (destroyed) return;
        bindMath(mathjs);
        loadingOverlay.remove();
        if (active && (document.activeElement === focusBeforeLoad || document.activeElement === document.body ||
          workspace.contains(document.activeElement))) focusWorksheet();
        focusBeforeLoad = null;
        notifyStatusKey('engineInitialized', '数学エンジンを初期化しました。');
      })
      .catch(err => {
        if (destroyed) return;
        loadingOverlay.innerHTML = '';
        const failureMessage = document.createElement('div');
        Object.assign(failureMessage.style, {
          color: '#fca5a5',
          fontSize: '14px',
          textAlign: 'center',
          maxWidth: '320px',
          lineHeight: '1.6',
          whiteSpace: 'pre-line',
          margin: '0 auto'
        });
        const errorMessage = err?.message || String(err || '');
        const failureText = statusText('loadFailed', '数学エンジンの読み込みに失敗しました。ページを再読み込みしてください。');
        failureMessage.textContent = errorMessage ? `${failureText}\n${errorMessage}` : failureText;
        loadingOverlay.appendChild(failureMessage);
      });

    return { start, stop, destroy, getScore };
  }

  window.registerMiniGame({
    id: 'math_lab',
    name: '数学ラボ', nameKey: 'selection.miniexp.games.math_lab.name',
    description: 'Mathematica風ワークシートで関数・単位・グラフ・テトレーションまで扱える超高機能電卓', descriptionKey: 'selection.miniexp.games.math_lab.description', categoryIds: ['utility'],
    category: 'ユーティリティ',
    create
  });
})();

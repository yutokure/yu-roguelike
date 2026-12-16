const assert = require('node:assert/strict');

// References: exact rational/elementary values, Python 3 math,
// SciPy stats/special, and 60-digit mpmath values (zeta, Lambert W).
const cases = [
  ['normalPdf(0)', 1 / Math.sqrt(2 * Math.PI)],
  ['normalPdf(1,1,2)', 1 / (2 * Math.sqrt(2 * Math.PI))],
  ['normalCdf(0)', 0.5],
  ['normalCdf(1)', 0.8413447460685429],
  ['normalCdf(-9)', 1.1285884059538324e-19, true],
  ['normalCdf(Infinity)', 1],
  ['normalInv(0)', -Infinity],
  ['normalInv(1)', Infinity],
  ['normalInv(0.01)', -2.3263478740408408, true],
  ['normalInv(0.99)', 2.3263478740408408],
  ['normalInv(0.02424)', -1.9731366119445441],
  ['normalInv(0.02425)', -1.972961051311885],
  ['normalInv(0.97575)', 1.972961051311885],
  ['normalInv(0.97576)', 1.9731366119445437],
  ['normalInv(0.01,100,10)', 76.7365212595916],
  ['normalInv(1-10^(-18))', 8.757290348782316],
  ['normalCdf(normalInv(0.01))', 0.01, true],
  ['normalInv(0,0,0)', /標準偏差/, true],
  ['normalInv(1,Infinity,1)', /平均/],
  ['normalCdf(0,0,-1)', /標準偏差/],
  ['normalInv(2)', /確率/],
  ['poissonPmf(0,0.1)', Math.exp(-0.1), true],
  ['poissonPmf(1,1)', Math.exp(-1)],
  ['poissonPmf(2,3)', 4.5 * Math.exp(-3)],
  ['poissonCdf(2,3)', 8.5 * Math.exp(-3)],
  ['poissonCdf(40,40)', 0.5419181783625371],
  ['poissonCdf(41,41)', 0.541407047128552, true],
  ['poissonCdf(50,50)', 0.5375166908531476],
  ['poissonCdf(1000,1000)', 0.508409367168506, true],
  ['poissonCdf(1000000000,1000000000)', /反復上限/],
  ['poissonCdf(1-10^(-18),1)', Math.exp(-1)],
  ['poissonCdf(-1,41)', 0],
  ['poissonPmf(1.9,1)', /整数/, true],
  ['poissonCdf(1,-1)', /平均/],
  ['binomialPmf(0,0,0.5)', 1],
  ['binomialPmf(0,1,0.5)', 0.5, true],
  ['binomialPmf(1,1,0.5)', 0.5],
  ['binomialPmf(2,4,0.5)', 6 / 16],
  ['binomialCdf(2,4,0.5)', 11 / 16, true],
  ['binomialCdf(10,100,0.1)', 0.5831555122664918],
  ['binomialCdf(1-10^(-18),4,0.5)', 1 / 16],
  ['binomialCdf(-1,4,0.2)', 0],
  ['binomialPmf(1,2,0)', 0],
  ['binomialCdf(1,2,1)', 0],
  ['binomialPmf(2,2,1)', 1],
  ['binomialCdf(1,2,0)', 1],
  ['binomialPmf(0,1,1-10^(-18))', 1e-18, true],
  ['binomialCdf(0,1,1-10^(-18))', 1e-18],
  ['binomialCdf(5000,10000,0.5)', 0.5039893230696911],
  ['binomialPmf(0,10001,0.5)', /10000/],
  ['binomialPmf(3,2,1.3)', /成功確率/, true],
  ['binomialPmf(1,2.000000000000000001,0.5)', /整数/, true],
  ['binomialPmf(1.1,2,0.5)', /整数/],
  ['binomialPmf(1,2,true)', /成功確率/],
  ['sigmoid(0)', 0.5],
  ['sigmoid(1)', 0.7310585786300049],
  ['sigmoid(-1)', 0.2689414213699951],
  ['sigmoid(Infinity)', 1],
  ['sigmoid(logit(0))', 0],
  ['sigmoid(logit(1))', 1],
  ['sigmoid(logit(0.25))', 0.25, true],
  ['logit(0.9)', Math.log(9)],
  ['logit(1-10^(-18))', 41.44653167389282],
  ['logit(1.2)', /0 と 1/],
  ['logit([0.5])', /0 と 1/],
  ['erf(1)', 0.8427007929497149, true],
  ['erfc(0)', 1],
  ['erfc(1)', 0.15729920705028513, true],
  ['erfc(-1)', 1.8427007929497148],
  ['erfc(6)', 2.1519736712498916e-17, true],
  ['erfc(Infinity)', 0],
  ['erfc(-Infinity)', 2],
  ['gamma(0.5)', Math.sqrt(Math.PI), true],
  ['gamma(-0.5)', -2 * Math.sqrt(Math.PI)],
  ['gamma(-1.5)', 4 * Math.sqrt(Math.PI) / 3],
  ['gamma(0)', /定義されません/],
  ['gamma([1,2,3])', [1, 1, 2], true],
  ['logGamma(1)', 0],
  ['logGamma(10)', Math.log(362880)],
  ['logGamma(-1)', /正の実数/],
  ['beta(2,3)', 1 / 12, true],
  ['beta(0.5,0.5)', Math.PI],
  ['beta(1000,20)', 1.0071864110341476e-43],
  ['digamma(0.5)', -1.9635100260214235],
  ['digamma(1)', -0.5772156649015329, true],
  ['polygamma(1,1)', Math.PI ** 2 / 6],
  ['polygamma(2,1)', -2.4041138063191885],
  ['polygamma(1,1000)', 0.0010005001666666335, true],
  ['polygamma(50,100)', -7.732193628074279e-38],
  ['polygamma(1,[1,2])', [Math.PI ** 2 / 6, Math.PI ** 2 / 6 - 1]],
  ['polygamma(1.1,1)', /整数/],
  ['polygamma(1025,1)', /1024/],
  ['harmonic(0)', 0],
  ['harmonic(2,2)', 1.25, true],
  ['harmonic(10)', 7381 / 2520],
  ['harmonic(1000000000)', 21.300481502347946],
  ['harmonic(100001,2)', /100000/],
  ['zeta(2)', Math.PI ** 2 / 6, true],
  ['zeta(0.5)', -1.4603545088095868, true],
  ['zeta(-1)', -1 / 12],
  ['zeta(-0.000000000001)', -0.49999999999908106],
  ['zeta(-2)', 0],
  ['zeta(-2.5)', 0.00851692877785033],
  ['zeta(1)', /発散/],
  ['zeta(2,1.5)', /整数/],
  ['lambertW(0)', 0],
  ['lambertW(1)', 0.5671432904097839],
  ['lambertW(-0.1)', -0.11183255915896297],
  ['lambertW(-0.1,-1)', -3.577152063957297, true],
  ['lambertW(-0.36787944117144233,-1)', -1],
  ['lambertW(-0.3678794411714423)', -0.9999999846957459],
  ['lambertW(-0.3678794411714423,-1)', -1.0000000153042543],
  ['lambertW(-0.0000000000000001,-1)', -40.543742952048234],
  ['lambertW(-1)', /範囲/],
  ['lambertW(0,-1)', /範囲/],
  // Confirm type-only replay handles actual user compositions, not just
  // direct calls returning approximate scalar values.
  ['normalCdf(-9)*10^20', 11.285884059538324, true],
  ['erfc(6)*10^17', 2.1519736712498916, true],
  ['binomialPmf(0,1,1-10^(-18))*10^18', 1, true],
  ['binomialCdf(0,1,1-10^(-18))*10^18', 1, true],
  ['lambertW(-1/e,-1)', -1, true],
  ['normalInv(10^(-400))', -42.81022720661134]
];

function checkResult(expr, expected, symbolic, approx){
  assert.notEqual(symbolic, undefined, `${expr}: no result`);
  if (expected instanceof RegExp) {
    assert.match(symbolic, /エラー|Error/, expr);
    assert.match(approx, expected, expr);
    return null;
  }
  assert.doesNotMatch(symbolic, /エラー|Error/, `${expr}: ${approx}`);
  if (Array.isArray(expected)) {
    const values = approx.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/ig).map(Number);
    assert.equal(values.length, expected.length, expr);
    values.forEach((value, i) => assert.ok(Math.abs(value - expected[i]) <= 1e-10, expr));
    return values;
  }
  const value = Number(approx.replace(/\.{3}$/, ''));
  assert.ok(!Number.isNaN(value), `${expr}: nonnumeric result ${approx}`);
  // The test harness expands the display before reading it. Relative
  // tolerance for nonzero tails prevents a rounded zero from passing.
  if (!Number.isFinite(expected) || expected === 0) assert.ok(value === expected, `${expr}: ${value}`);
  else assert.ok(Math.abs(value - expected) / Math.abs(expected) <= 1e-10, `${expr}: ${value} != ${expected}`);
  return value;
}

function precisionSteps(expected){
  if (!Number.isFinite(expected) || expected === 0) return 0;
  return Math.max(0, Math.ceil((2 - Math.log10(Math.abs(expected))) / 5));
}

module.exports = { cases, checkResult, precisionSteps };

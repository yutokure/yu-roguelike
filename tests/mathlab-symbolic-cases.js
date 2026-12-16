const assert = require('node:assert/strict');

// The evaluator returns both result cards, in symbolic / decimal order.
async function checkCalculus(evaluate, useDegrees){
  const oracle = require('../libs/math.js');
  const close = (actual, expected, tol) => {
    assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tol,
      `expected ${expected} within ${tol}, got ${actual}`);
  };
  const result = async (expr) => {
    const [exact, decimal] = await evaluate(expr);
    assert.doesNotMatch(exact, /^(Error|エラー)$/, `${expr}: ${decimal}`);
    assert.ok(decimal && decimal !== '—', expr);
    return decimal;
  };
  const number = async (expr) => parseFloat(await result(expr));
  const error = async (expr) => assert.match((await evaluate(expr))[0], /^(Error|エラー)$/, expr);
  const formula = async (expr) => {
    const text = await result(expr);
    return oracle.compile(text.startsWith('"') ? JSON.parse(text) : text);
  };

  // Unbound variable and string forms work; a branch-sensitive power
  // stays sign-correct at a negative argument.
  const literal = await evaluate('((-2)^2)^0.5');
  assert.equal(literal[0], '2');
  assert.equal(literal[1], '2');
  close((await formula('simplify("(x^2)^0.5")')).evaluate({ x: -2 }), 2, 1e-12);
  close((await formula('simplify(x+x)')).evaluate({ x: -2 }), -4, 1e-12);
  close((await formula('derivative(x^2,x)')).evaluate({ x: -2 }), -4, 1e-12);
  close((await formula('derivative("(x^2)^0.5","x")')).evaluate({ x: -2 }), -1, 1e-12);
  close((await formula('derivative(ln(x),x)')).evaluate({ x: 2 }), 0.5, 1e-12);

  const h = 1e-5;
  for (const [expr, points, analytic] of [
    ['integral(x^2,x)', [-2, 2, 3], x => x * x],
    ['integral(1/x,x)', [-2, 1, 2], x => 1 / x],
    ['integral((2*x+1)^0.33333,x)', [1, 2], x => (2 * x + 1) ** 0.33333],
    ['integrate(sin(2*x), x)', [-1, 1, 2], x => Math.sin(2 * x)]
  ]) {
    const f = await formula(expr);
    for (const x of points) {
      close((f.evaluate({ x: x + h }) - f.evaluate({ x: x - h })) / (2 * h), analytic(x), 1e-7);
    }
  }
  await number('x=2');
  const bound = await formula('integral(x^2,x)');
  close(bound.evaluate({ x: 3 }), 9, 1e-12);
  close(await number('x'), 2, 0);
  await error('integral(exp(x^2),x)');
  await error('integral(sin(x^2),x)');
  await error('integral(x*sin(x),x)');
  await error('integral(x^2,x,0)');

  const taylor = await formula('taylorSeries((x^2)^0.5,x,1,-1)');
  close(taylor.evaluate({ x: -0.9 }), 0.9, 1e-12);
  close((await formula('taylorSeries(ln(x),x,2,1)')).evaluate({ x: 1.125 }), 0.1171875, 1e-12);
  await error('taylorSeries(abs(x),x,1,0)');
  await error('taylorSeries(x^2,x,33,0)');

  close(await number('integral(x^2,x,0,1)'), 1 / 3, 1e-9);
  close(await number('numericIntegrate(sin(x),x,pi,0)'), -2, 1e-9);
  close(await number('numericIntegrate(x^2,x,1,1)'), 0, 0);
  close(await number('numericIntegrate(cos(8*pi*x),x,0,1)'), 0, 2e-9);
  close(await number('numericIntegrate(x^0.33333,x,1,2)'), (2 ** 1.33333 - 1) / 1.33333, 1e-6);
  close(await number('numericIntegrate(sqrt(x),x,0,1)'), 2 / 3, 1e-8);
  close(await number('numericIntegrate(x^10000,x,0,1)'), 1 / 10001, 1e-8);
  close(await number('numericIntegrate(1,x,0,pi^0.5)'), Math.sqrt(Math.PI), 1e-9);
  close(await number('numericIntegrate(10000000000000000+1-10000000000000000,x,0,1)'), 1, 1e-9);
  close(await number('numericIntegrate("1e16+x-1e16",x,0,1)'), 0.5, 1e-9);
  close(await number('numericIntegrate(10^16+x-10^16,x,0,1)'), 0.5, 1e-9);
  close(await number('numericIntegrate("(1e16+1-1e16)*1000000*x",x,0,1)'), 500000, 1e-8);
  await number('big=10000000000000000');
  close(await number('numericIntegrate(big+2*x-big,x,0,1)'), 1, 1e-9);
  await error('numericIntegrate(x,x,10000000000000000,10000000000000001)');
  await error('numericIntegrate(1/(3*x-1)^2,x,0,1)');
  await error('numericIntegrate(x^6,x,0,1,{maxDepth:0})');
  await error('numericIntegrate(x,x,0,1,{maxDepth:10000})');
  await error('numericIntegrate(x,x,0,1,{tolerance:0})');

  for (const expr of ['solveEq("x^2=4",x,3)', 'solveEq(x^2==4,(x),3)', 'solveEq(x^2-4,x,3)']) {
    const root = await number(expr);
    close(root * root - 4, 0, 1e-9);
    assert.ok(root > 0);
  }
  close(await number('solveEq(x=3,x,0)'), 3, 1e-9);
  close(await number('solveEq(sin(x)=0.5,x,1)'), Math.PI / 6, 1e-9);
  close(await number('solveEq(0.00000000001*x+0.00000000001,x,0)'), -1, 1e-9);
  await error('solveEq(exp(1000000000000*x)+1,x,0)');
  await error('solveEq(1/(1000000000000*x-1),x,0)');
  await error('solveEq(exp(-x),x,0)');
  await error('solveEq(exp(-1000*x),x,1)');
  close(await number('solveEq("x - (1e16+1-1e16)",x,0)'), 1, 1e-9);
  close(await number('solveEq("1e16+x-1e16-1",x,0)'), 1, 1e-9);
  close(await number('solveEq("(big+1-big)*x-3",x,0)'), 3, 1e-9);
  await error('solveEq(x^2-2,x,1,{maxIterations:1})');
  await error('solveEq(x-1,x,0,{maxIterations:Infinity})');
  await error('solveEq(x^2+1,x,0)');

  for (const expr of [
    'solveSystem(["x+y=3","x-y=1"],["x","y"])',
    'solveSystem([x+y-3,x-y-1],[x,y],[0,0])'
  ]) {
    const { x, y } = JSON.parse(await result(expr));
    close(x + y, 3, 1e-9);
    close(x - y, 1, 1e-9);
  }
  await error('solveSystem([x+y-3,x-y-1],[x,x])');
  await error('solveSystem([x+y-3,x-y-1],[x,y],[0])');
  const rows = oracle.evaluate(await result('solveLinear([[1,1],[1,-1]],[3,1])')).toArray();
  assert.deepEqual(rows, [[2], [1]]);
  await error('solveLinear([[2,4],[1,2]],[3,1])');

  for (const [expr, expected] of [
    ['minimize((x-2)^2+3,x,1)', { point: 2, value: 3 }],
    ['maximize(3-(x-2)^2,x,1)', { point: 2, value: 3 }]
  ]) assert.deepEqual(JSON.parse(await result(expr)), expected);
  await error('minimize(x^3,x,0)');
  await error('maximize(x^4,x,0)');

  await useDegrees();
  close((await formula('taylorSeries(sin(x),x,1,0)')).evaluate({ x: 1 }), Math.PI / 180, 1e-11);
  close(await number('numericIntegrate(sin(x),x,0,180)'), 360 / Math.PI, 1e-8);
  close(await number('solveEq(sin(x)=0.5,x,29)'), 30, 1e-8);
  await error('derivative(sin(x),x)');
  await error('integral(sin(x),x)');

  // Nested raw calls must see function parameters in math.js's map adapter.
  await result('area(k)=numericIntegrate(k*x,x,0,1)');
  close(await number('area(6)'), 3, 1e-9);
}
module.exports = { checkCalculus };

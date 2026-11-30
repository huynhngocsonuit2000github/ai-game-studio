type Interval = [number, number];
type Expression = {
  value: (x: number) => number;
  range: (min: number, max: number) => Interval;
  slope: (min: number, max: number) => Interval;
  constant?: number;
};

const limit = 10_000;
const syntax = 'Dùng x, số, pi, sin(…), cos(…), tan(…) và các phép + − * / ^.';
const bounds = 'Giá trị của quỹ đạo phải hữu hạn và nằm trong ±10.000.';
const tangentBounds = 'Kiểm tra điểm gián đoạn của tan và giới hạn ±10.000 trên đoạn x từ 0 đến 8.';
const zero: Interval = [0, 0];
const add = ([a, b]: Interval, [c, d]: Interval): Interval => [a + c, b + d];
const subtract = ([a, b]: Interval, [c, d]: Interval): Interval => [a - d, b - c];
const enclose = (values: number[]): Interval => [Math.min(...values), Math.max(...values)];

function multiply([a, b]: Interval, [c, d]: Interval) {
  return enclose([a * c, a * d, b * c, b * d]);
}

function divide([a, b]: Interval, [c]: Interval) {
  return enclose([a / c, b / c]);
}

function raise([a, b]: Interval, exponent: number): Interval {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return [NaN, NaN];
  const [low, high] = enclose([a ** exponent, b ** exponent]);
  return [exponent === 2 && a <= 0 && b >= 0 ? 0 : low, high];
}

const constant = (number: number): Expression => {
  if (!Number.isFinite(number)) throw new Error(bounds);
  return { value: () => number, range: () => [number, number], slope: () => zero, constant: number };
};

const operators = {
  '+': { value: (a: number, b: number) => a + b, range: add },
  '-': { value: (a: number, b: number) => a - b, range: subtract },
  '*': { value: (a: number, b: number) => a * b, range: multiply },
  '/': { value: (a: number, b: number) => a / b, range: divide },
};
type Operator = keyof typeof operators;

function binary(operator: Operator, left: Expression, right: Expression): Expression {
  const { value, range } = operators[operator];
  if (operator === '/' && (right.constant === undefined || right.constant === 0)) {
    throw new Error('Mẫu số phải là một hằng số khác 0.');
  }
  if (left.constant !== undefined && right.constant !== undefined) return constant(value(left.constant, right.constant));
  return {
    value: (x) => value(left.value(x), right.value(x)),
    range: (min, max) => range(left.range(min, max), right.range(min, max)),
    slope: (min, max) => {
      const l = left.slope(min, max);
      if (operator === '/') return divide(l, right.range(min, max));
      const r = right.slope(min, max);
      if (operator === '*') return add(multiply(l, right.range(min, max)), multiply(left.range(min, max), r));
      return range(l, r);
    },
  };
}

function power(base: Expression, exponent: number): Expression {
  if (base.constant !== undefined) return constant(base.constant ** exponent);
  return {
    value: (x) => {
      const value = base.value(x);
      return Number.isFinite(value) ? value ** exponent : NaN;
    },
    range: (min, max) => raise(base.range(min, max), exponent),
    slope: (min, max) => exponent === 0 ? zero
      : multiply([exponent, exponent], multiply(raise(base.range(min, max), exponent - 1), base.slope(min, max))),
  };
}

type Trig = 'sin' | 'cos' | 'tan';
const isTrig = (name: string | undefined): name is Trig => name === 'sin' || name === 'cos' || name === 'tan';
const containsPhase = (min: number, max: number, first: number, period: number) =>
  Math.ceil((min - first) / period) <= Math.floor((max - first) / period);

function trigRange(name: Trig, [min, max]: Interval): Interval {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [NaN, NaN];
  const period = Math.PI * 2;
  const maximum = name === 'cos' ? 0 : Math.PI / 2;
  if (name === 'tan') {
    return containsPhase(min, max, Math.PI / 2, Math.PI)
      ? [-Infinity, Infinity] : [Math.tan(min), Math.tan(max)];
  }
  const [low, high] = enclose([Math[name](min), Math[name](max)]);
  return [
    containsPhase(min, max, maximum + Math.PI, period) ? -1 : low,
    containsPhase(min, max, maximum, period) ? 1 : high,
  ];
}

function trigonometric(name: Trig, angle: Expression): Expression {
  const evaluate = (value: number) => name === 'tan' && Math.abs(Math.cos(value)) < 1e-12 ? NaN : Math[name](value);
  if (angle.constant !== undefined) {
    const result = evaluate(angle.constant);
    if (!Number.isFinite(result) && name === 'tan') throw new Error(tangentBounds);
    return constant(result);
  }
  return {
    value: (x) => evaluate(angle.value(x)),
    range: (min, max) => trigRange(name, angle.range(min, max)),
    slope: (min, max) => {
      const phase = angle.range(min, max);
      const derivative = name === 'sin' ? trigRange('cos', phase)
        : name === 'cos' ? subtract(zero, trigRange('sin', phase))
          : add([1, 1], raise(trigRange('tan', phase), 2));
      return multiply(derivative, angle.slope(min, max));
    },
  };
}

function tokenize(input: string) {
  if (input.length > 80) throw new Error('Công thức tối đa 80 ký tự.');
  const tokens: string[] = [];
  const pattern = /\s+|(?:\d+(?:[.,]\d*)?|[.,]\d+)|sin|cos|tan|pi|π|[x()+*/^\x2d\u2212]/y;
  let position = 0;
  while (position < input.length) {
    pattern.lastIndex = position;
    const match = pattern.exec(input);
    if (!match) throw new Error(syntax);
    position = pattern.lastIndex;
    if (match[0].trim()) tokens.push(match[0].replace('−', '-'));
    if (tokens.length > 64) throw new Error('Công thức tối đa 64 ký hiệu.');
  }
  return tokens;
}

const priorities: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2 };

export function parseTrajectory(input: string) {
  const tokens = tokenize(input);
  const angles: Expression[] = [];
  const usesTangent = tokens.includes('tan');
  let position = 0;
  const take = () => tokens[position++];

  function factor(depth: number): Expression {
    if (depth > 12) throw new Error('Công thức lồng tối đa 12 lớp.');
    const token = take();
    if (token === '+') return factor(depth + 1);
    if (token === '-') return binary('*', constant(-1), factor(depth + 1));

    let result: Expression;
    if (token === '(' || isTrig(token)) {
      if (token !== '(' && take() !== '(') throw new Error('Đặt đối số của sin, cos hoặc tan trong ngoặc.');
      result = expression(1, depth + 1);
      if (take() !== ')') throw new Error('Kiểm tra các dấu ngoặc trong công thức.');
      if (isTrig(token)) {
        angles.push(result);
        result = trigonometric(token, result);
      }
    } else if (token === 'pi' || token === 'π') result = constant(Math.PI);
    else if (token === 'x') result = { value: (x) => x, range: (min, max) => [min, max], slope: () => [1, 1] };
    else if (token && /\d/.test(token)) result = constant(Number(token.replace(',', '.')));
    else throw new Error(syntax);

    if (tokens[position] === '^') {
      take();
      const exponent = take();
      if (exponent === undefined || !/^[0-3]$/.test(exponent)) throw new Error('Số mũ chỉ được là 0, 1, 2 hoặc 3.');
      result = power(result, Number(exponent));
    }
    return result;
  }

  function expression(minimum: number, depth: number): Expression {
    let left = factor(depth);
    while (position < tokens.length) {
      const operator = tokens[position];
      const precedence = priorities[operator];
      if (!precedence || precedence < minimum) break;
      take();
      left = binary(operator as Operator, left, expression(precedence + 1, depth));
    }
    return left;
  }

  const result = expression(1, 0);
  if (position !== tokens.length) throw new Error(syntax);
  const launch = result.value(0);
  if (!Number.isFinite(launch)) throw new Error(usesTangent ? tangentBounds : bounds);
  if (Math.abs(launch) > .000001) throw new Error('Quỹ đạo phải đi qua Mầm Quỹ Đạo tại (0, 0).');
  return {
    ...result, usesTangent,
    angularRate: (end: number) => Math.max(0, ...angles.flatMap((angle) => angle.slope(0, end).map(Math.abs))),
  };
}

// Interval bounds prove that even portions between samples stay safe to evaluate.
export function validateDomain(expression: ReturnType<typeof parseTrajectory>, end: number) {
  let remaining = 8192;
  const error = expression.usesTangent ? tangentBounds : bounds;
  function visit(start: number, finish: number, depth: number) {
    const [low, high] = expression.range(start, finish);
    if (low >= -limit && high <= limit) return;
    const middle = (start + finish) / 2;
    if ([start, middle, finish].some((x) => !(Math.abs(expression.value(x)) <= limit))) throw new Error(error);
    if (Number.isFinite(low) && Number.isFinite(high)) {
      const [slow, fast] = expression.slope(start, finish);
      if (slow >= 0 || fast <= 0) return; // Endpoints bound a monotone segment.
    }
    if (depth >= 36 || --remaining === 0) throw new Error(error);
    visit(start, middle, depth + 1);
    visit(middle, finish, depth + 1);
  }
  visit(0, end, 0);
}

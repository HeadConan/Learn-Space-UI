// Deterministic mathematical expression parser, evaluator, symbolic polynomial differentiator,
// and LaTeX formatter for interactive validation without faking results.

export type VariableMap = Record<string, number>;

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const KNOWN_FUNCS = new Set(['sin', 'cos', 'tan', 'sqrt', 'abs', 'ln', 'exp']);

function normalizeMathInput(raw: string): string {
  return raw
    .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '(($1)/($2))')
    .replace(/\\sqrt\s*\{([^{}]+)\}/g, 'sqrt($1)')
    .replace(/\\cdot|\\times/g, '*')
    .replace(/\\left|\\right/g, '')
    .replace(/\^\{([^{}]+)\}/g, '^($1)')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/′|'/g, '')
    .replace(/\s+/g, '');
}

function tokenize(input: string): Token[] {
  const s = normalizeMathInput(input);
  const rawTokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i];
        i++;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) {
        throw new Error(`Invalid number: ${numStr}`);
      }
      rawTokens.push({ type: 'num', value: val });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        id += s[i];
        i++;
      }
      if (KNOWN_FUNCS.has(id.toLowerCase())) {
        rawTokens.push({ type: 'id', value: id.toLowerCase() });
      } else {
        // Split multi-letter identifiers like "xh" or "ax" into single variable tokens
        for (const char of id) {
          rawTokens.push({ type: 'id', value: char });
        }
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(' || ch === '{') {
      rawTokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')' || ch === '}') {
      rawTokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    throw new Error(`Unexpected symbol "${ch}"`);
  }

  // Insert implicit multiplication tokens (e.g. 2x -> 2*x, x(x+1) -> x*(x+1), xh -> x*h)
  const tokens: Token[] = [];
  for (let k = 0; k < rawTokens.length; k++) {
    const curr = rawTokens[k];
    tokens.push(curr);
    const next = rawTokens[k + 1];
    if (!next) continue;

    const currIsValue =
      curr.type === 'num' ||
      curr.type === 'rparen' ||
      (curr.type === 'id' && !KNOWN_FUNCS.has(curr.value));
    const nextStartsValue =
      next.type === 'num' || next.type === 'id' || next.type === 'lparen';

    if (currIsValue && nextStartsValue) {
      tokens.push({ type: 'op', value: '*' });
    }
  }

  return tokens;
}

type AstNode =
  | { kind: 'num'; value: number }
  | { kind: 'var'; name: string }
  | { kind: 'unary'; op: '-'; arg: AstNode }
  | { kind: 'bin'; op: '+' | '-' | '*' | '/' | '^'; left: AstNode; right: AstNode }
  | { kind: 'call'; fn: string; arg: AstNode };

function parseTokens(tokens: Token[]): AstNode {
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseAddSub(): AstNode {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: '+' | '-' }).value;
      const right = parseMulDiv();
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parseMulDiv(): AstNode {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek() as { value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: '*' | '/' }).value;
      const right = parseUnary();
      left = { kind: 'bin', op, left, right };
    }
    return left;
  }

  function parseUnary(): AstNode {
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
      consume();
      return { kind: 'unary', op: '-', arg: parseUnary() };
    }
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
      consume();
      return parseUnary();
    }
    return parsePow();
  }

  function parsePow(): AstNode {
    const base = parsePrimary();
    if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      const exp = parseUnary();
      return { kind: 'bin', op: '^', left: base, right: exp };
    }
    return base;
  }

  function parsePrimary(): AstNode {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.type === 'num') {
      consume();
      return { kind: 'num', value: tok.value };
    }

    if (tok.type === 'id') {
      consume();
      if (KNOWN_FUNCS.has(tok.value)) {
        if (peek()?.type !== 'lparen') {
          throw new Error(`Expected "(" after ${tok.value}`);
        }
        consume();
        const arg = parseAddSub();
        if (peek()?.type !== 'rparen') throw new Error('Missing closing ")"');
        consume();
        return { kind: 'call', fn: tok.value, arg };
      }
      return { kind: 'var', name: tok.value };
    }

    if (tok.type === 'lparen') {
      consume();
      const inner = parseAddSub();
      if (peek()?.type !== 'rparen') throw new Error('Missing closing ")"');
      consume();
      return inner;
    }

    throw new Error('Invalid syntax in expression');
  }

  const ast = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens');
  }
  return ast;
}

function evalAst(node: AstNode, vars: VariableMap): number {
  switch (node.kind) {
    case 'num':
      return node.value;
    case 'var': {
      if (!(node.name in vars)) {
        throw new Error(`Unknown variable "${node.name}"`);
      }
      return vars[node.name];
    }
    case 'unary':
      return -evalAst(node.arg, vars);
    case 'bin': {
      const l = evalAst(node.left, vars);
      const r = evalAst(node.right, vars);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return l / r;
        case '^':
          return Math.pow(l, r);
      }
    }
    case 'call': {
      const v = evalAst(node.arg, vars);
      switch (node.fn) {
        case 'sin':
          return Math.sin(v);
        case 'cos':
          return Math.cos(v);
        case 'tan':
          return Math.tan(v);
        case 'sqrt':
          return Math.sqrt(v);
        case 'abs':
          return Math.abs(v);
        case 'ln':
          return Math.log(v);
        case 'exp':
          return Math.exp(v);
        default:
          throw new Error(`Unsupported function ${node.fn}`);
      }
    }
  }
}

export function compileMathExpression(
  raw: string
): { fn: (vars: VariableMap) => number; error: null } | { fn: null; error: string } {
  const cleaned = raw.replace(/^(f'?|g'?)\(x\)\s*=\s*/i, '').trim();
  if (!cleaned) {
    return { fn: null, error: 'Expression is empty' };
  }
  try {
    const tokens = tokenize(cleaned);
    const ast = parseTokens(tokens);
    return {
      fn: (vars: VariableMap) => evalAst(ast, vars),
      error: null,
    };
  } catch (err) {
    return {
      fn: null,
      error: err instanceof Error ? err.message : 'Unable to parse expression',
    };
  }
}

export function areExpressionsEquivalent(
  exprA: string,
  exprB: string,
  options?: { allowH?: boolean }
): { valid: boolean; equivalent: boolean; error?: string } {
  const compA = compileMathExpression(exprA);
  if (!compA.fn) {
    return { valid: false, equivalent: false, error: compA.error };
  }
  const compB = compileMathExpression(exprB);
  if (!compB.fn) {
    return { valid: false, equivalent: false, error: compB.error };
  }

  const samples: VariableMap[] = options?.allowH
    ? [
        { x: -1.7, h: 0.43 },
        { x: 0.65, h: -0.29 },
        { x: 1.9, h: 0.17 },
        { x: 2.8, h: 0.61 },
      ]
    : [
        { x: -2.1, h: 0.0001 },
        { x: -0.65, h: 0.0001 },
        { x: 0.85, h: 0.0001 },
        { x: 2.35, h: 0.0001 },
      ];

  try {
    for (const s of samples) {
      const a = compA.fn(s);
      const b = compB.fn(s);
      if (!Number.isFinite(a) || !Number.isFinite(b)) {
        return { valid: true, equivalent: false };
      }
      if (Math.abs(a - b) > 1e-4) {
        return { valid: true, equivalent: false };
      }
    }
    return { valid: true, equivalent: true };
  } catch (err) {
    return {
      valid: false,
      equivalent: false,
      error: err instanceof Error ? err.message : 'Evaluation failed',
    };
  }
}

/**
 * Evaluates numeric derivative of a compiled univariate function via central difference
 */
export function numericDerivativeAt(fn: (x: number) => number, x: number): number {
  const eps = 1e-5;
  return (fn(x + eps) - fn(x - eps)) / (2 * eps);
}

/**
 * Formats user-entered shorthand math expressions into clean TeX for KaTeX preview.
 * Preserves already-TeX strings if backslashes are present.
 */
export function exprToLatex(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.includes('\\')) return trimmed;

  // Convert simple outer top-level division "(A) / h" or "A / B" to \frac{A}{B}
  let s = trimmed.replace(/\*/g, '\\cdot ');

  // Replace top-level slash outside nested parens when unambiguous
  let depth = 0;
  let slashIdx = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (c === '/' && depth === 0) {
      slashIdx = i;
      break;
    }
  }

  if (slashIdx > 0 && slashIdx < s.length - 1) {
    let left = s.slice(0, slashIdx).trim();
    let right = s.slice(slashIdx + 1).trim();
    if (left.startsWith('(') && left.endsWith(')')) {
      left = left.slice(1, -1);
    }
    if (right.startsWith('(') && right.endsWith(')')) {
      right = right.slice(1, -1);
    }
    s = `\\frac{${left}}{${right}}`;
  }

  return s.replace(/\^\(([^)]+)\)/g, '^{$1}');
}

/**
 * Formats a quadratic polynomial ax^2 + bx + c cleanly as TeX
 */
export function formatQuadraticTex(a: number, b: number, c: number): {
  fnTex: string;
  derivTex: string;
} {
  const terms: string[] = [];
  const pushTerm = (coef: number, suffix: string) => {
    if (Math.abs(coef) < 1e-9) return;
    const abs = Number(Math.abs(coef).toFixed(2));
    const absStr = Number.isInteger(abs) ? String(abs) : String(abs);
    const sign = coef < 0 ? '-' : '+';
    const body =
      suffix && abs === 1 ? suffix : `${absStr}${suffix}`;
    if (terms.length === 0) {
      terms.push(coef < 0 ? `-${body}` : body);
    } else {
      terms.push(`${sign} ${body}`);
    }
  };

  pushTerm(a, 'x^2');
  pushTerm(b, 'x');
  pushTerm(c, '');
  const fnBody = terms.length > 0 ? terms.join(' ') : '0';

  const dTerms: string[] = [];
  const pushDTerm = (coef: number, suffix: string) => {
    if (Math.abs(coef) < 1e-9) return;
    const abs = Number(Math.abs(coef).toFixed(2));
    const absStr = Number.isInteger(abs) ? String(abs) : String(abs);
    const sign = coef < 0 ? '-' : '+';
    const body = suffix && abs === 1 ? suffix : `${absStr}${suffix}`;
    if (dTerms.length === 0) {
      dTerms.push(coef < 0 ? `-${body}` : body);
    } else {
      dTerms.push(`${sign} ${body}`);
    }
  };

  pushDTerm(2 * a, 'x');
  pushDTerm(b, '');
  const derivBody = dTerms.length > 0 ? dTerms.join(' ') : '0';

  return {
    fnTex: `f(x) = ${fnBody}`,
    derivTex: `f'(x) = ${derivBody}`,
  };
}

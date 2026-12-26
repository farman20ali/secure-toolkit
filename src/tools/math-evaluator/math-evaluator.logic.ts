/**
 * Safe recursive-descent mathematical expression parser & evaluator.
 * Never uses eval() or new Function().
 */

type Token =
  | { type: 'number'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' }

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
  ln2: Math.LN2,
  ln10: Math.LN10,
}

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sqrt: (x) => Math.sqrt(x),
  cbrt: (x) => Math.cbrt(x),
  nthroot: (x, n) => Math.pow(x, 1 / n),
  abs: (x) => Math.abs(x),
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  asin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  log: (x) => Math.log10(x),
  log10: (x) => Math.log10(x),
  log2: (x) => Math.log2(x),
  ln: (x) => Math.log(x),
  exp: (x) => Math.exp(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x) => Math.round(x),
  trunc: (x) => Math.trunc(x),
  pow: (a, b) => Math.pow(a, b),
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  hypot: (...args) => Math.hypot(...args),
}

const SUPERSCRIPT_DIGIT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  'ⁿ': 'n',
}

/**
 * Normalizes Unicode math symbols (√, ∛, ×, ÷, −, ·, π, τ, φ, superscripts)
 * into clean ASCII parser syntax so pasted or clicked math characters evaluate seamlessly.
 */
export function normalizeMathExpression(raw: string): string {
  let expr = raw
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, ' pi ')
    .replace(/τ/g, ' tau ')
    .replace(/φ/g, ' phi ')

  // Convert superscripts like 2³ or (x)² -> ^3 / ^2
  expr = expr.replace(/[⁰¹²³ⁿ]+/g, (seq) => {
    const mapped = Array.from(seq)
      .map((ch) => SUPERSCRIPT_DIGIT_MAP[ch] ?? '')
      .join('')
    return mapped.length === 1 ? `^${mapped}` : `^(${mapped})`
  })

  // Convert √(...) -> sqrt(...) and √144 / √pi -> sqrt(144) / sqrt(pi)
  expr = expr
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([a-zA-Z_][a-zA-Z0-9_]*|\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/∛\s*\(/g, 'cbrt(')
    .replace(/∛\s*([a-zA-Z_][a-zA-Z0-9_]*|\d+(?:\.\d+)?)/g, 'cbrt($1)')

  return expr.trim()
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]!
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = ''
      let dots = 0
      while (i < expr.length && /[0-9._]/.test(expr[i]!)) {
        if (expr[i] === '.') dots++
        if (expr[i] !== '_') numStr += expr[i]
        i++
      }
      if (expr[i] === 'e' || expr[i] === 'E') {
        numStr += expr[i++]
        if (expr[i] === '+' || expr[i] === '-') numStr += expr[i++]
        while (i < expr.length && /[0-9]/.test(expr[i]!)) numStr += expr[i++]
      }
      const val = Number(numStr)
      if (dots > 1 || Number.isNaN(val)) {
        throw new Error(`Invalid number literal "${numStr}"`)
      }
      tokens.push({ type: 'number', value: val })
      continue
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = ''
      while (i < expr.length && /[a-zA-Z0-9_]/.test(expr[i]!)) {
        id += expr[i++]
      }
      tokens.push({ type: 'ident', value: id.toLowerCase() })
      continue
    }
    if ('+-*/%^!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch })
      i++
      continue
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch })
      i++
      continue
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' })
      i++
      continue
    }
    throw new Error(`Unexpected character "${ch}" at position ${i + 1}`)
  }
  return tokens
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) throw new Error('Factorial requires a non-negative integer')
  if (n > 170) throw new Error('Factorial overflow (max 170)')
  let res = 1
  for (let i = 2; i <= n; i++) res *= i
  return res
}

export function evaluateMathExpression(raw: string): number {
  const trimmed = normalizeMathExpression(raw)
  if (!trimmed) throw new Error('Expression is empty')

  const tokens = tokenize(trimmed)
  let pos = 0

  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  function parseExpression(): number {
    let left = parseTerm()
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value
      const right = parseTerm()
      left = op === '+' ? left + right : left - right
    }
    return left
  }

  function parseTerm(): number {
    let left = parsePower()
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/%]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value
      const right = parsePower()
      if (op === '*') left *= right
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero')
        left /= right
      } else {
        if (right === 0) throw new Error('Modulo by zero')
        left %= right
      }
    }
    return left
  }

  function parsePower(): number {
    const base = parseUnary()
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume()
      const exp = parsePower() // right-associative
      return Math.pow(base, exp)
    }
    return base
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && ((peek() as { type: 'op'; value: string }).value === '-' || (peek() as { type: 'op'; value: string }).value === '+')) {
      const op = (consume() as { type: 'op'; value: string }).value
      const val = parseUnary()
      return op === '-' ? -val : val
    }
    return parsePostfix()
  }

  function parsePostfix(): number {
    let val = parsePrimary()
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '!') {
      consume()
      val = factorial(val)
    }
    return val
  }

  function parsePrimary(): number {
    const tok = peek()
    if (!tok) throw new Error('Unexpected end of expression')

    if (tok.type === 'number') {
      consume()
      return tok.value
    }

    if (tok.type === 'ident') {
      consume()
      const next = peek()
      if (next?.type === 'paren' && next.value === '(') {
        const fn = FUNCTIONS[tok.value]
        if (!fn) throw new Error(`Unknown function "${tok.value}"`)
        consume() // '('
        const args: number[] = []
        if (!(peek()?.type === 'paren' && (peek() as { type: 'paren'; value: string }).value === ')')) {
          args.push(parseExpression())
          while (peek()?.type === 'comma') {
            consume()
            args.push(parseExpression())
          }
        }
        const close = consume()
        if (!close || close.type !== 'paren' || close.value !== ')') {
          throw new Error(`Expected closing ")" after "${tok.value}" arguments`)
        }
        return fn(...args)
      }
      if (tok.value in CONSTANTS) {
        return CONSTANTS[tok.value]!
      }
      throw new Error(`Unknown identifier "${tok.value}"`)
    }

    if (tok.type === 'paren' && tok.value === '(') {
      consume()
      const val = parseExpression()
      const close = consume()
      if (!close || close.type !== 'paren' || close.value !== ')') {
        throw new Error('Missing closing ")"')
      }
      return val
    }

    throw new Error('Unexpected token in expression')
  }

  const result = parseExpression()
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing input')
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number')
  }
  return result
}

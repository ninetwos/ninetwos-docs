/**
 * Minimal SPDX license-expression policy used by check-licenses.mjs.
 *
 * Supports AND, OR, parentheses, and WITH exception suffixes. The parser is
 * intentionally small: malformed expressions evaluate to "not allowed" so
 * unknown license families fail closed.
 */

export const approvedLicenses = new Set([
  '0BSD',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'BlueOak-1.0.0',
  'CC-BY-4.0',
  'CC0-1.0',
  'ISC',
  'LGPL-3.0-or-later',
  'MIT',
  'MIT-0',
  'MPL-2.0',
  'Python-2.0',
  'Unlicense',
  'Unlicensed',
]);

// LGPL-3.0-or-later (sharp/libvips optional image dependency) and MPL-2.0
// (lightningcss build-time CSS tooling) are intentionally allowlisted above.
// AGPL/SSPL/GPL/Commons-Clause remain forbidden.
export const deniedLicensePatterns = [
  /AGPL/i,
  /SSPL/i,
  /(?<!L)GPL-3/i,
  /(?<!L)GPL-2/i,
  /Commons-Clause/i,
];

function tokenize(expression) {
  return expression.match(/\(|\)|[^\s()]+/g) ?? [];
}

/**
 * Parse an SPDX-like expression into a small AST.
 *
 * OR has lower precedence than AND, matching SPDX. Parentheses are supported.
 * Returns null for malformed/empty expressions.
 */
function parseExpression(expression) {
  const tokens = tokenize(expression);
  let index = 0;

  function parsePrimary() {
    const token = tokens[index++];
    if (!token) return null;

    if (token === '(') {
      const node = parseOr();
      if (!node || tokens[index] !== ')') return null;
      index++;
      return node;
    }

    if (token === ')') return null;

    if (tokens[index]?.toUpperCase() === 'WITH') {
      index++;
      const exception = tokens[index++];
      if (!exception) return null;
      return { type: 'license', id: token, exception };
    }

    return { type: 'license', id: token };
  }

  function parseAnd() {
    let left = parsePrimary();
    if (!left) return null;

    while (tokens[index]?.toUpperCase() === 'AND') {
      index++;
      const right = parsePrimary();
      if (!right) return null;
      left = { type: 'and', left, right };
    }

    return left;
  }

  function parseOr() {
    let left = parseAnd();
    if (!left) return null;

    while (tokens[index]?.toUpperCase() === 'OR') {
      index++;
      const right = parseAnd();
      if (!right) return null;
      left = { type: 'or', left, right };
    }

    return left;
  }

  const ast = parseOr();
  if (!ast || index !== tokens.length) return null;
  return ast;
}

export function createLicensePolicy(
  allowedLicenses = approvedLicenses,
  deniedPatterns = deniedLicensePatterns,
) {
  function evaluate(node) {
    if (node.type === 'license') {
      return {
        allowed: allowedLicenses.has(node.id),
        denied: deniedPatterns.some((pattern) => pattern.test(node.id)),
      };
    }

    const left = evaluate(node.left);
    const right = evaluate(node.right);

    if (node.type === 'and') {
      return {
        allowed: left.allowed && right.allowed,
        denied: left.denied || right.denied,
      };
    }

    // Project policy is deliberately conservative for both AND and OR:
    // every referenced license must already be approved. This prevents an
    // unknown or unreviewed alternative from being hidden in an OR expression.
    // Denial also remains conservative: any denied component fails.
    return {
      allowed: left.allowed && right.allowed,
      denied: left.denied || right.denied,
    };
  }

  function analyze(license) {
    const ast = parseExpression(String(license));
    if (!ast) return { allowed: false, denied: false, parsed: false };
    return { ...evaluate(ast), parsed: true };
  }

  return {
    analyze,
    isAllowed(license) {
      return analyze(license).allowed;
    },
    isDenied(license) {
      return analyze(license).denied;
    },
    isAcceptable(license) {
      const result = analyze(license);
      return result.parsed && result.allowed && !result.denied;
    },
  };
}

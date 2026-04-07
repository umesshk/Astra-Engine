function nodeRangeToIndices(node, source) {
  if (typeof node?.startIndex === 'number' && typeof node?.endIndex === 'number') {
    return { startIndex: node.startIndex, endIndex: node.endIndex };
  }

  if (node?.startPoint && node?.endPoint) {
    const lines = source.split('\n');
    const lineOffsets = [0];
    for (let i = 0; i < lines.length - 1; i++) {
      lineOffsets[i + 1] = lineOffsets[i] + lines[i].length + 1;
    }
    const startIndex = (lineOffsets[node.startPoint.row] || 0) + node.startPoint.column;
    const endIndex = (lineOffsets[node.endPoint.row] || 0) + node.endPoint.column;
    return { startIndex, endIndex };
  }

  return { startIndex: 0, endIndex: 0 };
}

function getNodeText(node, source) {
  const { startIndex, endIndex } = nodeRangeToIndices(node, source);
  return source.slice(startIndex, endIndex);
}

const PYTHON_BUILTINS = new Set([
  'abs', 'all', 'any', 'ascii', 'bin', 'bool', 'breakpoint', 'bytearray', 'bytes', 'callable', 'chr',
  'classmethod', 'compile', 'complex', 'delattr', 'dict', 'dir', 'divmod', 'enumerate', 'eval', 'exec',
  'filter', 'float', 'format', 'frozenset', 'getattr', 'globals', 'hasattr', 'hash', 'help', 'hex',
  'id', 'input', 'int', 'isinstance', 'issubclass', 'iter', 'len', 'list', 'locals', 'map', 'max',
  'memoryview', 'min', 'next', 'object', 'oct', 'open', 'ord', 'pow', 'print', 'property', 'range',
  'repr', 'reversed', 'round', 'set', 'setattr', 'slice', 'sorted', 'staticmethod', 'str', 'sum',
  'super', 'tuple', 'type', 'vars', 'zip', '__import__',
]);

const JS_GLOBAL_BUILTINS = new Set([
  'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURI', 'decodeURI', 'encodeURIComponent',
  'decodeURIComponent', 'eval', 'Function', 'Object', 'Array', 'String', 'Number', 'Boolean',
  'Symbol', 'Map', 'Set', 'WeakMap', 'WeakSet', 'Promise', 'JSON', 'Math', 'console', 'Intl',
  'ArrayBuffer', 'DataView', 'Date', 'RegExp', 'Error', 'Proxy', 'Reflect',
]);

function getOperatorFamilyFromText(opText) {
  const t = String(opText || '').trim();
  if (!t) return 'OP';

  if (/(==|!=|===|!==|<=|>=|<|>)/.test(t)) return 'CMP';
  if (/(in|is|contains)/i.test(t)) return 'CMP';

  if (/(&&|\|\||\band\b|\bor\b|\bxor\b|!)/.test(t)) return 'LOGIC';
  if (t === 'and' || t === 'or' || t === 'not') return 'LOGIC';

  if (/(\+|-|\*|\/|%|\*\*|\/\/)/.test(t)) return 'ARITH';

  return 'OP';
}

function isSubscriptType(lang, nodeType) {
  if (lang === 'python') return nodeType === 'subscript';
  return nodeType === 'subscript_expression';
}

function isMemberAccessType(lang, nodeType) {
  if (lang === 'python') return nodeType === 'attribute';
  return nodeType === 'member_expression' || nodeType === 'field_expression';
}

function subtreeHasSubscript(n, lang, depth = 0, maxDepth = 10) {
  if (!n || depth > maxDepth) return false;
  if (isSubscriptType(lang, n.type)) return true;
  for (let i = 0; i < n.namedChildCount; i++) {
    if (subtreeHasSubscript(n.namedChild(i), lang, depth + 1, maxDepth)) return true;
  }
  return false;
}

function getBinarySides(n) {
  const count = n.namedChildCount;
  if (count >= 3) return [n.namedChild(0), n.namedChild(2)];
  if (count === 2) return [n.namedChild(0), n.namedChild(1)];
  return [n.namedChild(0), null];
}

function isMatrixArithmeticHeuristic(n, opText, ctx, lang) {
  if (ctx.forDepth < 2) return false;
  if (!opText.includes('*') && !opText.includes('+')) return false;
  const [l, r] = getBinarySides(n);
  if (!l || !r) return false;
  return subtreeHasSubscript(l, lang) && subtreeHasSubscript(r, lang);
}

function isGraphWhileHeuristic(n, lang, source) {
  if (n.type !== 'while_statement') return false;
  const text = getNodeText(n, source);
  if (!/\[/.test(text)) return false;
  return /\b(popleft|pop\s*\(\s*0\s*\)|deque|heapq|visited|adjacenc|neighbor|neighbour|bfs|dfs|graph)\b/i.test(
    text,
  );
}

function isIoNoiseCall(n, lang, source) {
  const t = n.type;
  if (t !== 'call' && t !== 'call_expression') return false;

  const callee = n.namedChild(0);
  if (!callee) return false;

  if (lang === 'python') {
    if (callee.type === 'identifier') {
      const name = getNodeText(callee, source);
      if (name === 'print' || name === 'input') return true;
    }
    return false;
  }

  if (lang === 'javascript' || lang === 'typescript' || lang === 'typescript_tsx') {
    const txt = getNodeText(callee, source);
    if (/^console\.(log|debug|info|warn|error|trace|dir|table)$/.test(txt)) return true;
    if (txt === 'alert' || txt === 'prompt' || txt === 'confirm') return true;
    if (txt === 'document.write' || txt.startsWith('document.writeln')) return true;
    return false;
  }

  return false;
}

function isNoiseSubtreeRoot(n, lang, source) {
  const t = n.type;

  if (lang === 'python') {
    if (t === 'import_statement' || t === 'import_from_statement') return true;
    if (t === 'pass_statement') return true;
    if (t === 'print_statement') return true;
    if (t === 'if_statement' && /__name__\s*==\s*['"]__main__['"]/.test(getNodeText(n, source))) {
      return true;
    }
  }

  if (lang === 'javascript' || lang === 'typescript' || lang === 'typescript_tsx') {
    if (t === 'import_statement') return true;
    if (t === 'export_statement') {
      const tx = getNodeText(n, source);
      // Re-export only: export ... from 'mod'; — strip signal from barrel files
      if (/\bfrom\s+['"]/.test(tx) && !/\b(const|let|var|function|class|interface|type)\b/.test(tx)) {
        return true;
      }
    }
  }

  if (isIoNoiseCall(n, lang, source)) return true;

  return false;
}

function classifyCallKind(n, lang, source) {
  const callee = n.namedChild(0);
  if (!callee) return 'CALL_USER_DEFINED';

  if (lang === 'python') {
    if (callee.type === 'identifier') {
      const name = getNodeText(callee, source);
      if (PYTHON_BUILTINS.has(name)) return 'CALL_BUILTIN';
      return 'CALL_USER_DEFINED';
    }
    if (callee.type === 'attribute') {
      const attr = callee.namedChild(1);
      if (attr && attr.type === 'identifier') {
        const method = getNodeText(attr, source);
        if (method === 'append' || method === 'pop' || method === 'popleft' || method === 'extend') {
          return 'CALL_USER_DEFINED';
        }
      }
    }
    return 'CALL_USER_DEFINED';
  }

  if (callee.type === 'identifier') {
    const name = getNodeText(callee, source);
    if (JS_GLOBAL_BUILTINS.has(name)) return 'CALL_BUILTIN';
    return 'CALL_USER_DEFINED';
  }

  if (callee.type === 'member_expression' || callee.type === 'field_expression') {
    const obj = callee.namedChild(0);
    const prop = callee.namedChild(1);
    const objTxt = obj ? getNodeText(obj, source) : '';
    const propTxt = prop ? getNodeText(prop, source) : '';
    if (objTxt === 'Math' || objTxt === 'JSON' || objTxt === 'Object' || objTxt === 'Number') {
      return 'CALL_BUILTIN';
    }
    if (objTxt === 'console') return 'CALL_BUILTIN';
    if (propTxt === 'toString' || propTxt === 'valueOf' || propTxt === 'push' || propTxt === 'pop') {
      return 'CALL_USER_DEFINED';
    }
    return 'CALL_USER_DEFINED';
  }

  return 'CALL_USER_DEFINED';
}

function isLiteralNode(lang, nodeType) {
  const pyLits = new Set(['integer', 'float', 'string', 'string_content', 'true', 'false', 'none']);
  const jsLits = new Set([
    'number',
    'number_literal',
    'string',
    'template_string',
    'true',
    'false',
    'null',
  ]);
  if (lang === 'python') return pyLits.has(nodeType);
  return jsLits.has(nodeType);
}

function getLiteralToken(lang, nodeType) {
  if (lang === 'python') {
    if (nodeType === 'integer' || nodeType === 'float') return 'LIT_NUM';
    if (nodeType === 'string') return 'LIT_STR';
    if (nodeType === 'true' || nodeType === 'false') return 'LIT_BOOL';
    if (nodeType === 'none') return 'LIT_NULL';
    return 'LIT';
  }

  if (nodeType === 'number' || nodeType === 'number_literal') return 'LIT_NUM';
  if (nodeType === 'string' || nodeType === 'template_string') return 'LIT_STR';
  if (nodeType === 'true' || nodeType === 'false') return 'LIT_BOOL';
  if (nodeType === 'null') return 'LIT_NULL';
  return 'LIT';
}

function isFunctionNode(lang, nodeType) {
  if (lang === 'python') return nodeType === 'function_definition';
  return ['function_declaration', 'function_expression', 'arrow_function', 'method_definition'].includes(nodeType);
}

/**
 * @param {object} n
 * @param {'javascript'|'typescript'|'typescript_tsx'|'python'} lang
 * @param {string} source
 * @param {{ push: (token: string, struct: string, node: object) => void }} acc
 * @param {{ parentType: string | null, forDepth: number }} ctx
 */
function walkIr(n, lang, source, acc, ctx) {
  if (!n) return;

  if (isNoiseSubtreeRoot(n, lang, source)) {
    return;
  }

  if (isLiteralNode(lang, n.type)) {
    acc.push(getLiteralToken(lang, n.type), 'LIT', n);
    return;
  }

  if (isSubscriptType(lang, n.type)) {
    acc.push('ARRAY_ACCESS', 'ARRAY_ACCESS', n);
    return;
  }

  if (isMemberAccessType(lang, n.type)) {
    acc.push('MEMBER_ACCESS', 'MEMBER_ACCESS', n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (n.type === 'else_clause') {
    const tag = ctx.parentType === 'if_statement' ? 'ELSE_CONDITION' : 'LOOP_ELSE_CLAUSE';
    acc.push(tag, tag, n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, { ...ctx, parentType: n.type });
    }
    return;
  }

  if (n.type === 'while_statement' && isGraphWhileHeuristic(n, lang, source)) {
    acc.push('GRAPH_TRAVERSAL', 'GRAPH_TRAVERSAL', n);
    const nextCtx = { parentType: n.type, forDepth: ctx.forDepth + 1 };
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, nextCtx);
    }
    return;
  }

  if (n.type === 'for_statement' || n.type === 'while_statement') {
    const label = n.type === 'for_statement' ? 'FOR_LOOP' : 'WHILE_LOOP';
    acc.push(label, label, n);
    const nextCtx = { parentType: n.type, forDepth: ctx.forDepth + 1 };
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, nextCtx);
    }
    return;
  }

  if (n.type === 'do_statement') {
    acc.push('DO_WHILE_LOOP', 'DO_WHILE_LOOP', n);
    const nextCtx = { parentType: n.type, forDepth: ctx.forDepth + 1 };
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, nextCtx);
    }
    return;
  }

  if (n.type === 'if_statement' || n.type === 'elif_clause') {
    acc.push('IF_CONDITION', 'IF_CONDITION', n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, { ...ctx, parentType: 'if_statement' });
    }
    return;
  }

  if (n.type === 'switch_statement') {
    acc.push('SWITCH_BLOCK', 'SWITCH_BLOCK', n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, { ...ctx, parentType: n.type });
    }
    return;
  }

  if (n.type === 'break_statement' || n.type === 'continue_statement') {
    acc.push('LOOP_CONTROL', 'LOOP_CONTROL', n);
    return;
  }

  if (n.type === 'binary_expression' || n.type === 'binary_operator') {
    const opText = getNodeText(n, source);
    const fam = getOperatorFamilyFromText(opText);
    if (fam === 'ARITH' && isMatrixArithmeticHeuristic(n, opText, ctx, lang)) {
      acc.push('MATRIX_OPERATION', 'MATRIX_OPERATION', n);
    } else if (fam === 'ARITH') {
      acc.push('ARITHMETIC_OP', 'ARITHMETIC_OP', n);
    } else if (fam === 'LOGIC') {
      acc.push('LOGICAL_OP', 'LOGICAL_OP', n);
    } else if (fam === 'CMP') {
      acc.push('COMPARISON_OP', 'COMPARISON_OP', n);
    } else {
      acc.push('OPERATOR_OTHER', 'OPERATOR_OTHER', n);
    }
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (n.type === 'unary_expression' || n.type === 'unary_operator') {
    const opText = getNodeText(n, source);
    const fam = getOperatorFamilyFromText(opText);
    if (fam === 'LOGIC') {
      acc.push('LOGICAL_OP', 'LOGICAL_OP', n);
    } else if (fam === 'ARITH') {
      acc.push('ARITHMETIC_OP', 'ARITHMETIC_OP', n);
    } else {
      acc.push('UNARY_OP', 'UNARY_OP', n);
    }
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (n.type === 'call' || n.type === 'call_expression') {
    const callKind = classifyCallKind(n, lang, source);
    acc.push(callKind, callKind, n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (
    n.type === 'assignment' ||
    n.type === 'assignment_expression' ||
    n.type === 'augmented_assignment' ||
    n.type === 'variable_declarator' ||
    n.type === 'update_expression'
  ) {
    acc.push('ASSIGNMENT', 'ASSIGNMENT', n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (n.type === 'return_statement') {
    acc.push('RETURN', 'RETURN', n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (isFunctionNode(lang, n.type)) {
    acc.push('FUNC_DEF', 'FUNC_DEF', n);
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  if (n.type === 'identifier') {
    acc.push('ID', 'ID', n);
    return;
  }

  if (
    n.type === 'try_statement' ||
    n.type === 'except_clause' ||
    n.type === 'catch_clause' ||
    n.type === 'finally_clause'
  ) {
    for (let i = 0; i < n.namedChildCount; i++) {
      walkIr(n.namedChild(i), lang, source, acc, ctx);
    }
    return;
  }

  for (let i = 0; i < n.namedChildCount; i++) {
    walkIr(n.namedChild(i), lang, source, acc, ctx);
  }
}

/**
 * @param {object} tree - web-tree-sitter tree
 * @param {'javascript'|'typescript'|'typescript_tsx'|'python'} lang
 * @param {string} source
 */
export function buildUnifiedIr(tree, lang, source) {
  const tokens = [];
  const structSeq = [];

  const root = tree?.rootNode;
  if (!root) {
    return {
      tokenObjects: [],
      tokenStrings: [],
      structSeq: [],
      functions: [],
    };
  }

  const acc = {
    push(token, structCategory, node) {
      const { startIndex, endIndex } = nodeRangeToIndices(node, source);
      tokens.push({ t: token, startIndex, endIndex });
      structSeq.push(structCategory);
    },
  };

  walkIr(root, lang, source, acc, { parentType: null, forDepth: 0 });

  const functions = [];
  (function findFunctions(n) {
    if (!n) return;
    if (isFunctionNode(lang, n.type)) {
      const unitTokens = [];
      const unitStruct = [];
      const unitAcc = {
        push(token, structCategory, node) {
          const { startIndex, endIndex } = nodeRangeToIndices(node, source);
          unitTokens.push({ t: token, startIndex, endIndex });
          unitStruct.push(structCategory);
        },
      };
      walkIr(n, lang, source, unitAcc, { parentType: null, forDepth: 0 });
      functions.push({
        startIndex: nodeRangeToIndices(n, source).startIndex,
        endIndex: nodeRangeToIndices(n, source).endIndex,
        tokenObjects: unitTokens,
        tokenStrings: unitTokens.map((tt) => tt.t),
        structSeq: unitStruct,
      });
    }
    for (let i = 0; i < n.namedChildCount; i++) findFunctions(n.namedChild(i));
  })(root);

  return {
    tokenObjects: tokens,
    tokenStrings: tokens.map((t) => t.t),
    structSeq,
    functions,
  };
}

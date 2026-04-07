/**
 * DFS preorder: emit structural node types; strip identifier-specific noise.
 * @param {object} node
 * @returns {string[]}
 */
export function astStructuralSequence(node) {
  const seq = [];

  function walk(n) {
    if (!n || typeof n !== 'object') return;
    if (n.type) {
      seq.push(n.type);
    }

    const childKeys = childOrder(n);
    for (const key of childKeys) {
      const v = n[key];
      if (!v) continue;
      if (Array.isArray(v)) {
        for (const item of v) {
          if (item && typeof item === 'object' && item.type) walk(item);
        }
      } else if (typeof v === 'object' && v.type) {
        walk(v);
      }
    }
  }

  walk(node);
  return seq;
}

function childOrder(node) {
  const order = [
    'id', 'params', 'body', 'left', 'right', 'test', 'consequent', 'alternate',
    'object', 'property', 'argument', 'arguments', 'callee', 'elements',
    'properties', 'key', 'value', 'init', 'update', 'declarations',
    'expression', 'block', 'handler', 'finalizer', 'discriminant', 'cases',
  ];
  const keys = Object.keys(node).filter((k) => k !== 'type' && k !== 'loc' && k !== 'range');
  keys.sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  return keys;
}

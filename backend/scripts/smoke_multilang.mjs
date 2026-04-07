import { comparePair } from '../src/services/similarity/engine.js';

const jsA = `
function sum(a, b) {
  return a + b;
}
`;

const jsB = `
function add(x, y) {
  return x + y;
}
`;

const pyA = `
def sum(a, b):
  return a + b
`;

const pyB = `
def add(x, y):
  return x + y
`;

async function run() {
  const r1 = await comparePair(jsA, jsB, 'javascript', 'javascript');
  console.log('JS vs JS:', { sim: r1.similarity_percentage, cls: r1.classification });

  const maxA = 'function max(a,b){return a>b?a:b;}';
  const maxB = 'function max(x,y){return x>y?x:y;}';
  const rMax = await comparePair(maxA, maxB, 'javascript', 'javascript');
  console.log('max vs renamed max:', { sim: rMax.similarity_percentage, cls: rMax.classification });

  const big = Array.from({ length: 120 }, (_, i) => `arr.push(${i});`).join('\\n');
  const jsLongA = `function process(arr){\\n${big}\\n  return arr.sort((a,b)=>a-b);\\n}`;
  const jsLongB = `function process(data){\\n${big}\\n  return data.sort((x,y)=>x-y);\\n}`;
  const rLong = await comparePair(jsLongA, jsLongB, 'javascript', 'javascript');
  console.log('long identical:', { sim: rLong.similarity_percentage, cls: rLong.classification });

  const r2 = await comparePair(jsA, pyA, 'javascript', 'python');
  console.log('JS vs PY:', { sim: r2.similarity_percentage, cls: r2.classification });

  const r3 = await comparePair(jsA, pyB, 'javascript', 'python');
  console.log('JS vs PY (renamed):', { sim: r3.similarity_percentage, cls: r3.classification });
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});


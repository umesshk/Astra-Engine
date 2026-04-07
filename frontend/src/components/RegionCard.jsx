import { useState } from 'react';

export default function RegionCard({ title, code }) {
  const text = (code || '').trim() || '// (empty)';
  const lines = text.split('\n');
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <div style={s.card}>
      {/* header bar */}
      <div style={s.header}>
        <div style={s.headerLeft}>
          <span style={s.dot} />
          <span style={s.dot} />
          <span style={s.dot} />
          <span style={s.title}>{title}</span>
        </div>
        <div style={s.headerRight}>
          <span style={s.lineCount}>{lines.length} {lines.length === 1 ? 'line' : 'lines'}</span>
          <button
            onClick={handleCopy}
            style={{ ...s.copyBtn, ...(copied ? s.copyBtnDone : {}) }}
            title="Copy code"
          >
            {copied ? (
              <>
                <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                Copied
              </>
            ) : (
              <>
                <svg width={11} height={11} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* code body */}
      <div style={s.codeWrap}>
        <table style={s.codeTable}>
          <tbody>
            {lines.map((line, idx) => (
              <tr key={idx} style={s.lineRow}>
                <td style={s.lineNum}>{idx + 1}</td>
                <td style={s.lineCode}>
                  <code style={s.code}>{colorize(line) || <span style={{ opacity: 0 }}>{'​'}</span>}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ─── very light syntax tinting (no deps) ──────────────────────── */
function colorize(line) {
  // Keywords
  const keywordRx = /\b(const|let|var|function|return|if|else|for|while|class|import|export|default|from|new|this|async|await|of|in|try|catch|throw|typeof|instanceof)\b/g;
  const stringRx = /(["'`])(?:(?!\1)[^\\]|\\.)*?\1/g;
  const commentRx = /(\/\/.*$)/;
  const numberRx = /\b(\d+(?:\.\d+)?)\b/g;

  if (commentRx.test(line)) {
    return <span style={{ color: '#a89880', fontStyle: 'italic' }}>{line}</span>;
  }

  // Tokenize by splitting on strings first
  const parts = [];
  let last = 0;
  const allMatches = [];

  let m;
  const sRx = new RegExp(stringRx.source, 'g');
  while ((m = sRx.exec(line)) !== null) allMatches.push({ start: m.index, end: m.index + m[0].length, type: 'string', text: m[0] });

  allMatches.sort((a, b) => a.start - b.start);

  for (const match of allMatches) {
    const before = line.slice(last, match.start);
    if (before) parts.push(<span key={last}>{tintText(before)}</span>);
    parts.push(<span key={match.start} style={{ color: '#2a9d8f' }}>{match.text}</span>);
    last = match.end;
  }
  const remaining = line.slice(last);
  if (remaining) parts.push(<span key={last}>{tintText(remaining)}</span>);

  return parts.length ? parts : line;
}

function tintText(text) {
  const keyRx = /\b(const|let|var|function|return|if|else|for|while|class|import|export|default|from|new|this|async|await|of|in|try|catch|throw|typeof|instanceof)\b/g;
  const numRx = /\b(\d+(?:\.\d+)?)\b/g;
  const parts = [];
  let last = 0;
  const matches = [];

  let m;
  while ((m = keyRx.exec(text)) !== null) matches.push({ s: m.index, e: m.index + m[0].length, type: 'kw', t: m[0] });
  while ((m = numRx.exec(text)) !== null) matches.push({ s: m.index, e: m.index + m[0].length, type: 'num', t: m[0] });
  matches.sort((a, b) => a.s - b.s);

  for (const mk of matches) {
    if (mk.s < last) continue;
    if (mk.s > last) parts.push(text.slice(last, mk.s));
    parts.push(
      <span key={mk.s} style={{ color: mk.type === 'kw' ? '#e63946' : '#c07a2f', fontWeight: mk.type === 'kw' ? 600 : 400 }}>
        {mk.t}
      </span>
    );
    last = mk.e;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/* ─── styles ───────────────────────────────────────────────────── */
const s = {
  card: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 12,
    background: '#1a1208',
    borderRadius: 4,
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 14px',
    background: '#251c0f',
    borderBottom: '1px solid #352a18',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8, height: 8,
    borderRadius: '50%',
    background: '#3d3020',
    display: 'inline-block',
  },
  title: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: '#8a7e6e',
    marginLeft: 6,
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  lineCount: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 9,
    letterSpacing: '0.08em',
    color: '#5a4e3a',
    textTransform: 'uppercase',
  },
  copyBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontFamily: '"DM Mono", monospace',
    fontSize: 9,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: '#8a7e6e',
    background: 'transparent',
    border: '1px solid #352a18',
    padding: '3px 8px',
    borderRadius: 2,
    cursor: 'pointer',
    transition: 'color 0.15s, border-color 0.15s',
  },
  copyBtnDone: {
    color: '#2a9d8f',
    borderColor: '#2a9d8f',
  },
  codeWrap: {
    overflowX: 'auto',
    overflowY: 'auto',
    maxHeight: 240,
    padding: '10px 0',
  },
  codeTable: {
    borderCollapse: 'collapse',
    width: '100%',
    tableLayout: 'fixed',
  },
  lineRow: {
    verticalAlign: 'top',
  },
  lineNum: {
    width: 42,
    padding: '0 12px',
    textAlign: 'right',
    color: '#4a3f2f',
    fontSize: 10,
    userSelect: 'none',
    letterSpacing: '0.04em',
    borderRight: '1px solid #2a2010',
    lineHeight: '1.7',
    verticalAlign: 'top',
  },
  lineCode: {
    padding: '0 16px',
    lineHeight: '1.7',
    whiteSpace: 'pre',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    verticalAlign: 'top',
  },
  code: {
    fontFamily: '"DM Mono", monospace',
    fontSize: 11.5,
    color: '#d4c9b4',
    letterSpacing: '0.01em',
  },
};

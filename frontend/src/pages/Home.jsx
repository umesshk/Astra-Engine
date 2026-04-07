import { useMemo, useState } from 'react';
import FileUpload from '../components/FileUpload.jsx';
import SimilarityMatrix from '../components/SimilarityMatrix.jsx';
import RegionCard from '../components/RegionCard.jsx';
import { uploadFiles, compareStored } from '../services/api.js';
import { badgeClass, labelForClassification } from '../utils/classifyLabel.js';

// Inject fonts once
if (typeof document !== 'undefined' && !document.getElementById('gf-dark')) {
  const l = document.createElement('link');
  l.id = 'gf-dark';
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&family=Syne:wght@700;800&family=JetBrains+Mono:wght@400;500;700&display=swap';
  document.head.appendChild(l);
}

function ScoreRing({ value, label, sub }) {
  const r = 40, cx = 52, cy = 52, stroke = 5;
  const circ = 2 * Math.PI * r;
  const filled = (value / 100) * circ;
  const color = value >= 80 ? '#ff3b5c' : value >= 50 ? '#ffb627' : '#00f5c4';
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <svg width={104} height={104}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#1e2030" strokeWidth={stroke} />
        <circle
          cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${filled} ${circ}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(.4,0,.2,1)', filter: `drop-shadow(0 0 6px ${color}88)` }}
        />
        <text x={cx} y={cy - 4} textAnchor="middle" fill="#e8eaf6"
          style={{ font: '700 13px "JetBrains Mono", monospace' }}>{value.toFixed(1)}%</text>
        <text x={cx} y={cy + 13} textAnchor="middle" fill="#aab0d6"
          style={{ font: '400 9px "JetBrains Mono", monospace' }}>{label}</text>
      </svg>
      {sub && <span style={{ fontSize: 9, color: '#aab0d6', fontFamily: '"JetBrains Mono", monospace', letterSpacing: '0.06em' }}>{sub}</span>}
    </div>
  );
}

function VerdictTag({ classification, label }) {
  const palettes = {
    normal:         { bg: '#001a14', color: '#00f5c4', border: '#00f5c430', glow: '#00f5c4' },
    suspicious:     { bg: '#1a1400', color: '#ffb627', border: '#ffb62730', glow: '#ffb627' },
    highly_similar: { bg: '#1a0008', color: '#ff3b5c', border: '#ff3b5c30', glow: '#ff3b5c' },
  };
  const p = palettes[classification] || palettes.normal;
  return (
    <span style={{
      background: p.bg, color: p.color, border: `1px solid ${p.border}`,
      padding: '3px 12px', borderRadius: 2, fontSize: 10,
      fontFamily: '"JetBrains Mono", monospace', fontWeight: 700, letterSpacing: '0.1em',
      textTransform: 'uppercase', boxShadow: `0 0 10px ${p.glow}22`,
    }}>{label}</span>
  );
}

export default function Home() {
  const [uploaded, setUploaded] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const storedNames = useMemo(() => uploaded.map((f) => f.storedName), [uploaded]);

  async function handleFiles(fileList) {
    if (!fileList?.length) return;
    setError(''); setLoading(true);
    try {
      const data = await uploadFiles(fileList);
      setUploaded(data.files || []);
      setResult(null);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  async function runCompare() {
    if (storedNames.length < 2) { setError('Upload at least two files.'); return; }
    setError(''); setLoading(true);
    try {
      const data = await compareStored(storedNames);
      setResult(data);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }

  function handleDrop(e) {
    e.preventDefault(); setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }

  const pairs = result?.pairs || [];
  const isBatch = pairs.length > 1;
  const singlePair = pairs.length === 1 ? pairs[0] : null;

  return (
    <div style={styles.root}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes flicker { 0%,100%{opacity:1} 92%{opacity:0.97} 94%{opacity:0.85} 96%{opacity:0.97} }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::selection { background: #00f5c422; color: #00f5c4; }
        ::-webkit-scrollbar { width: 4px; } 
        ::-webkit-scrollbar-track { background: #0b0d14; }
        ::-webkit-scrollbar-thumb { background: #1e2030; border-radius: 2px; }
      `}</style>

      {/* Scanline overlay */}
      <div style={styles.scanline} />
      {/* Grid background */}
      <div style={styles.gridBg} />

      {/* Top accent bar */}
      <div style={styles.topBar}>
        <div style={styles.topBarAccent} />
        <span style={styles.topBarText}>FORENSIC CODE ANALYSIS SYSTEM v2.4.1</span>
        <span style={styles.topBarBlink}>■</span>
      </div>

      <header style={styles.header}>
        <div style={styles.headerLeft}>
          <p style={styles.eyebrow}>// plagiarism_detector.exe</p>
          <h1 style={styles.h1}>
            ASTRA <br />
            <span style={styles.h1Accent}>ENGINE</span>
            <span style={styles.cursor}>_</span>
          </h1>
          <p style={styles.tagline}>MOSS · AST · Winnowing</p>
        </div>
        <div style={styles.headerRight}>
          <p style={styles.headerDesc}>
            MOSS-style winnowing fingerprints combined with Esprima AST structural
            comparison. Identifiers are normalized; submissions are compared only with each other.
          </p>
          <div style={styles.pillRow}>
            {['Fingerprint 60%', 'AST Structure 40%', 'Function-level bonus'].map(t => (
              <span key={t} style={styles.pill}>{t}</span>
            ))}
          </div>
          <div style={styles.thresholds}>
            <span style={{ color: '#00f5c4' }}>◆ Normal &lt;50%</span>
            <span style={{ color: '#ffb627' }}>◆ Suspicious 50–80%</span>
            <span style={{ color: '#ff3b5c' }}>◆ High Risk ≥80%</span>
          </div>
        </div>
      </header>

      <div style={styles.divider} />

      {/* Step 01 */}
      <section style={styles.section}>
        <div style={styles.stepLabel}>
          <span style={styles.stepNum}>01</span>
          <span style={styles.stepTitle}>Upload Submissions</span>
        </div>

        <div
          style={{ ...styles.dropZone, ...(dragOver ? styles.dropZoneActive : {}) }}
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => {
            const inp = document.createElement('input');
            inp.type = 'file'; inp.multiple = true; inp.accept = '.js,.ts,.jsx,.tsx,.py,.java,.c,.cpp,.cs';
            inp.onchange = e => handleFiles(e.target.files);
            inp.click();
          }}
        >
          <FileUpload onFiles={handleFiles} disabled={loading} style={{ display: 'none' }} />
          <div style={styles.dropIcon}>
            <svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke={dragOver ? '#00f5c4' : '#2a3050'} strokeWidth={1.5}>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="3" x2="12" y2="15"/>
            </svg>
          </div>
          <p style={styles.dropTitle}>{dragOver ? '> DROP TO UPLOAD' : '> DROP SOURCE FILES HERE'}</p>
          <p style={styles.dropSub}>.js .ts .py .java .c .cpp — minimum 2 files</p>
        </div>

        {uploaded.length > 0 && (
          <div style={styles.fileList}>
            <div style={styles.fileListHeader}>
              <span style={styles.fileListHeaderText}>// {uploaded.length} file{uploaded.length > 1 ? 's' : ''} loaded</span>
            </div>
            {uploaded.map((f, i) => (
              <div key={f.storedName} style={styles.fileRow}>
                <span style={styles.fileIdx}>[{String(i).padStart(2, '0')}]</span>
                <span style={styles.fileName}>{f.filename}</span>
                <span style={styles.fileStored}>{f.storedName}</span>
                <span style={styles.fileCheck}>✓</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Step 02 */}
      <section style={{ ...styles.section, paddingTop: 0 }}>
        <div style={styles.stepLabel}>
          <span style={styles.stepNum}>02</span>
          <span style={styles.stepTitle}>Run Analysis</span>
        </div>
        <button
          onClick={runCompare}
          disabled={loading || storedNames.length < 2}
          style={{
            ...styles.analyzeBtn,
            ...(loading || storedNames.length < 2 ? styles.analyzeBtnDisabled : {}),
          }}
        >
          {loading ? (
            <span style={styles.btnInner}>
              <span style={styles.spinner} />
              ANALYZING...
            </span>
          ) : (
            <span style={styles.btnInner}>
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              COMPARE SUBMISSIONS
            </span>
          )}
        </button>
        {error && <p style={styles.errorMsg}>! ERROR: {error}</p>}
      </section>

      {result && (
        <>
          <div style={styles.divider} />
          <section style={styles.section}>
            <p style={styles.resultsEyebrow}>// analysis_complete</p>
            <h2 style={styles.resultsH2}>RESULTS</h2>

            {result.similarity_matrix && result.file_order && (
              <div style={styles.blockWrap}>
                <p style={styles.blockLabel}>[ SIMILARITY MATRIX ]</p>
                <SimilarityMatrix fileOrder={result.file_order} matrix={result.similarity_matrix} />
              </div>
            )}

            {singlePair && (
              <div style={styles.spotlight}>
                <div style={styles.spotlightScore}>
                  <span style={styles.bigScore}>{singlePair.similarity.toFixed(2)}</span>
                  <span style={styles.bigScorePct}>%</span>
                  <span style={styles.bigScoreLabel}>// combined_similarity</span>
                </div>
                <div style={styles.spotlightRight}>
                  <VerdictTag
                    classification={singlePair.classification}
                    label={labelForClassification(singlePair.classification)}
                  />
                  <div style={styles.rings}>
                    <ScoreRing value={singlePair.fingerprint_score * 100} label="FP" sub="Fingerprint 60%" />
                    <ScoreRing value={singlePair.ast_score * 100} label="AST" sub="Structure 40%" />
                    <ScoreRing value={(singlePair.details?.function_score ?? 0) * 100} label="FN" sub="Function bonus" />
                  </div>
                </div>
              </div>
            )}

            {isBatch && (
              <div style={styles.blockWrap}>
                <p style={styles.blockLabel}>[ PAIRWISE RESULTS ]</p>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      {['Pair', 'Similarity', 'Fingerprint', 'AST', 'Verdict'].map(h => (
                        <th key={h} style={styles.th}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.pairs.map((p) => (
                      <tr key={`${p.file_a}-${p.file_b}`} style={styles.tr}>
                        <td style={styles.td}>
                          <span style={styles.mono}>{p.file_a}</span>
                          <span style={{ color: '#2a3050', margin: '0 8px' }}>↔</span>
                          <span style={styles.mono}>{p.file_b}</span>
                        </td>
                        <td style={{ ...styles.td, fontFamily: '"JetBrains Mono",monospace', fontWeight: 700, color: '#e8eaf6' }}>
                          {p.similarity.toFixed(2)}%
                        </td>
                        <td style={{ ...styles.td, color: '#8892b0', fontFamily: '"JetBrains Mono",monospace' }}>
                          {(p.fingerprint_score * 100).toFixed(1)}%
                        </td>
                        <td style={{ ...styles.td, color: '#8892b0', fontFamily: '"JetBrains Mono",monospace' }}>
                          {(p.ast_score * 100).toFixed(1)}%
                        </td>
                        <td style={styles.td}>
                          <VerdictTag classification={p.classification} label={labelForClassification(p.classification)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(isBatch ? result.top_pair?.matched_regions : singlePair?.matched_regions)?.length > 0 && (
              <div style={styles.blockWrap}>
                <p style={styles.blockLabel}>[ MATCHED REGIONS — SAMPLE ]</p>
                <div style={styles.regionsGrid}>
                  {(isBatch ? result.top_pair : singlePair).matched_regions.slice(0, 4).map((r, idx) => (
                    <div key={idx} style={styles.regionPair}>
                      <RegionCard title="File A" code={r.snippet_a} />
                      <div style={styles.regionDivider} />
                      <RegionCard title="File B" code={r.snippet_b} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      <div style={{ ...styles.divider, marginTop: 64 }} />
      <footer style={styles.footer}>
        <span style={{ color: '#2a3050' }}>{'>'}</span>
        <span> Compiler-based · MOSS Fingerprinting · Esprima AST · </span>
        <span style={{ color: '#00f5c4' }}>SYSTEM READY</span>
        <span style={{ animation: 'blink 1.2s step-end infinite', color: '#00f5c4' }}> ■</span>
      </footer>
    </div>
  );
}

/* ─── DARK THEME STYLES ─────────────────────────────────────────── */
const styles = {
  root: {
    background: '#080a10',
    minHeight: '100vh',
    fontFamily: '"Space Mono", monospace',
    color: '#c8cde8',
    padding: '0 0 32px',
    position: 'relative',
    overflow: 'hidden',
  },
  scanline: {
    position: 'fixed',
    top: 0, left: 0, right: 0,
    height: '3px',
    background: 'linear-gradient(transparent, #00f5c408, transparent)',
    animation: 'scanline 8s linear infinite',
    pointerEvents: 'none',
    zIndex: 100,
  },
  gridBg: {
    position: 'fixed',
    inset: 0,
    backgroundImage: `
      linear-gradient(rgba(0,245,196,0.015) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0,245,196,0.015) 1px, transparent 1px)
    `,
    backgroundSize: '40px 40px',
    pointerEvents: 'none',
    zIndex: 0,
  },
  topBar: {
    height: 36,
    background: '#0d0f1a',
    borderBottom: '1px solid #1e2030',
    display: 'flex',
    alignItems: 'center',
    padding: '0 32px',
    gap: 10,
    position: 'relative',
    zIndex: 10,
  },
  topBarAccent: {
    width: 3,
    height: 16,
    background: '#00f5c4',
    boxShadow: '0 0 10px #00f5c4',
    borderRadius: 1,
  },
  topBarText: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.12em',
    color: '#FFF',
    flex: 1,
  },
  topBarBlink: {
    color: '#00f5c4',
    fontSize: 8,
    animation: 'blink 1s step-end infinite',
  },
  header: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '56px 32px 44px',
    display: 'flex',
    gap: 80,
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    position: 'relative',
    zIndex: 10,
  },
  headerLeft: { flex: '0 0 auto' },
  eyebrow: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 11,
    letterSpacing: '0.06em',
    color: '#00f5c4',
    marginBottom: 12,
    opacity: 0.7,
  },
  h1: {
    fontFamily: '"Syne", sans-serif',
    fontSize: 'clamp(56px, 8vw, 96px)',
    fontWeight: 800,
    lineHeight: 0.95,
    color: '#FFF',
    letterSpacing: '-0.02em',
  },
  h1Accent: {
    color: '#00f5c4',
    display: 'block',
    textShadow: '0 0 40px #00f5c444',
  },
  cursor: {
    color: '#00f5c4',
    animation: 'blink 1s step-end infinite',
    fontSize: '0.6em',
  },
  tagline: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.2em',
    color: '#2a3050',
    marginTop: 16,
    textTransform: 'uppercase',
  },
  headerRight: {
    flex: '1 1 280px',
    paddingTop: 20,
  },
  headerDesc: {
    fontSize: 13,
    lineHeight: 1.8,
    color: '#FFF',
    maxWidth: 440,
    marginBottom: 24,
    fontFamily: '"Space Mono", monospace',
  },
  pillRow: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  pill: {
    background: '#0d0f1a',
    color: '#00f5c4',
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 9,
    letterSpacing: '0.08em',
    padding: '4px 10px',
    borderRadius: 2,
    border: '1px solid #1e2030',
    textTransform: 'uppercase',
  },
  thresholds: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    display: 'flex',
    gap: 20,
    flexWrap: 'wrap',
    color: '#aab0d6',
    letterSpacing: '0.04em',
  },
  divider: {
    maxWidth: 1100,
    margin: '0 auto',
    borderTop: '1px solid #1e2030',
    position: 'relative',
    zIndex: 10,
  },
  section: {
    maxWidth: 1100,
    margin: '0 auto',
    padding: '40px 32px',
    position: 'relative',
    zIndex: 10,
  },
  stepLabel: {
    display: 'flex',
    alignItems: 'baseline',
    gap: 18,
    marginBottom: 22,
  },
  stepNum: {
    fontFamily: '"Syne", sans-serif',
    fontSize: 48,
    fontWeight: 800,
    color: '#1e2030',
    lineHeight: 1,
    letterSpacing: '-0.03em',
  },
  stepTitle: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: '#aab0d6',
  },
  dropZone: {
    border: '1px solid #1e2030',
    borderRadius: 4,
    padding: '52px 32px',
    textAlign: 'center',
    cursor: 'pointer',
    background: '#0b0d14',
    transition: 'all 0.2s',
    userSelect: 'none',
    position: 'relative',
    overflow: 'hidden',
  },
  dropZoneActive: {
    borderColor: '#00f5c4',
    background: '#001a10',
    boxShadow: '0 0 30px #00f5c410, inset 0 0 30px #00f5c408',
  },
  dropIcon: { marginBottom: 18, display: 'flex', justifyContent: 'center' },
  dropTitle: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 14,
    fontWeight: 700,
    color: '#c8cde8',
    marginBottom: 8,
    letterSpacing: '0.06em',
  },
  dropSub: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    color: '#2a3050',
    letterSpacing: '0.06em',
  },
  fileList: {
    marginTop: 20,
    border: '1px solid #1e2030',
    borderRadius: 4,
    overflow: 'hidden',
    background: '#0b0d14',
  },
  fileListHeader: {
    padding: '8px 16px',
    borderBottom: '1px solid #1e2030',
    background: '#0d0f1a',
  },
  fileListHeaderText: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    color: '#00f5c4',
    letterSpacing: '0.06em',
  },
  fileRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: '10px 16px',
    borderBottom: '1px solid #0f1120',
    transition: 'background 0.15s',
  },
  fileIdx: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    color: '#2a3050',
    flexShrink: 0,
    width: 30,
  },
  fileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: 700,
    color: '#c8cde8',
    fontFamily: '"JetBrains Mono", monospace',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  fileStored: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 9,
    color: '#2a3050',
    flexShrink: 0,
  },
  fileCheck: {
    color: '#00f5c4',
    fontSize: 11,
    flexShrink: 0,
  },
  analyzeBtn: {
    background: 'transparent',
    color: '#00f5c4',
    border: '1px solid #00f5c4',
    padding: '12px 32px',
    fontSize: 11,
    fontFamily: '"JetBrains Mono", monospace',
    fontWeight: 700,
    letterSpacing: '0.12em',
    cursor: 'pointer',
    borderRadius: 2,
    transition: 'all 0.2s',
    marginTop: 8,
    textTransform: 'uppercase',
    boxShadow: '0 0 20px #00f5c418',
  },
  analyzeBtnDisabled: {
    color: '#2a3050',
    borderColor: '#1e2030',
    cursor: 'not-allowed',
    boxShadow: 'none',
  },
  btnInner: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  spinner: {
    width: 12, height: 12,
    border: '2px solid #00f5c420',
    borderTopColor: '#00f5c4',
    borderRadius: '50%',
    display: 'inline-block',
    animation: 'spin 0.7s linear infinite',
  },
  errorMsg: {
    marginTop: 12,
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    color: '#ff3b5c',
    background: '#1a0008',
    border: '1px solid #ff3b5c30',
    padding: '8px 14px',
    borderRadius: 2,
    letterSpacing: '0.06em',
  },
  resultsEyebrow: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.12em',
    color: '#00f5c4',
    marginBottom: 8,
    opacity: 0.6,
  },
  resultsH2: {
    fontFamily: '"Syne", sans-serif',
    fontSize: 48,
    fontWeight: 800,
    color: '#e8eaf6',
    marginBottom: 44,
    letterSpacing: '-0.02em',
  },
  blockWrap: { marginBottom: 52 },
  blockLabel: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 9,
    letterSpacing: '0.18em',
    textTransform: 'uppercase',
    color: '#2a3050',
    marginBottom: 16,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  spotlight: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 52,
    alignItems: 'flex-start',
    background: '#0b0d14',
    border: '1px solid #1e2030',
    borderRadius: 4,
    padding: '44px 52px',
    marginBottom: 52,
    position: 'relative',
    overflow: 'hidden',
  },
  spotlightScore: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  bigScore: {
    fontFamily: '"Syne", sans-serif',
    fontSize: 104,
    fontWeight: 800,
    color: '#e8eaf6',
    lineHeight: 1,
    letterSpacing: '-0.04em',
  },
  bigScorePct: {
    fontFamily: '"Syne", sans-serif',
    fontSize: 44,
    fontWeight: 800,
    color: '#00f5c4',
    marginTop: -12,
    textShadow: '0 0 30px #00f5c444',
  },
  bigScoreLabel: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 9,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: '#2a3050',
    marginTop: 10,
  },
  spotlightRight: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: 28,
  },
  rings: {
    display: 'flex',
    gap: 28,
    flexWrap: 'wrap',
  },
  // ── TABLE FIXES ──────────────────────────────────────────────────
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: 12,
    background: '#0b0d14',
    border: '1px solid #1e2030',
    borderRadius: 4,
    overflow: 'hidden',
  },
  th: {
    textAlign: 'left',
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: '#00f5c4',           // accent teal for headers
    padding: '12px 16px',
    borderBottom: '1px solid #1e2030',
    background: '#0d0f1a',     // slightly lighter than table body
  },
  tr: {
    borderBottom: '1px solid #141726',
    transition: 'background 0.2s',
  },
  td: {
    padding: '14px 16px',
    verticalAlign: 'middle',
    color: '#c8cde8',           // light lavender — clearly readable on dark bg
    fontSize: 12,
  },
  // ────────────────────────────────────────────────────────────────
  mono: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    color: '#8892b0',           // bumped up from #aab0d6 for legibility
  },
  regionsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(420px, 1fr))',
    gap: 20,
  },
  regionPair: {
    border: '1px solid #1e2030',
    borderRadius: 4,
    overflow: 'hidden',
    background: '#0b0d14',
  },
  regionDivider: {
    height: 1,
    background: '#1e2030',
  },
  footer: {
    maxWidth: 1100,
    margin: '16px auto 0',
    padding: '16px 32px',
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 10,
    letterSpacing: '0.1em',
    color: '#2a3050',
    textTransform: 'uppercase',
    position: 'relative',
    zIndex: 10,
  },
}

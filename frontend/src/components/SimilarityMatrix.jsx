export default function SimilarityMatrix({ fileOrder, matrix }) {
  if (!fileOrder?.length || !matrix?.length) return null;

  return (
    <div style={s.wrap}>
      <div style={s.scrollBox}>
        <table style={s.table}>
          <thead>
            <tr>
              {/* empty corner */}
              <th style={{ ...s.cornerCell }} />
              {fileOrder.map((name, idx) => (
                <th key={name} style={s.colHead} title={name}>
                  <div style={s.colHeadInner}>
                    <span style={s.colIdx}>{String(idx + 1).padStart(2, '0')}</span>
                    <span style={s.colName}>{truncate(name, 14)}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => (
              <tr key={fileOrder[i]}>
                <td style={s.rowHead} title={fileOrder[i]}>
                  <span style={s.rowIdx}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={s.rowName}>{truncate(fileOrder[i], 18)}</span>
                </td>
                {row.map((cell, j) => {
                  const diag = i === j;
                  const val = Number(cell);
                  return (
                    <td
                      key={`${i}-${j}`}
                      style={{
                        ...s.cell,
                        ...(diag ? s.diagCell : heatStyle(val)),
                      }}
                      title={diag ? fileOrder[i] : `${fileOrder[i]} vs ${fileOrder[j]}: ${val.toFixed(1)}%`}
                    >
                      {diag ? (
                        <span style={s.diagDash}>—</span>
                      ) : (
                        <span style={s.cellVal}>{val.toFixed(1)}%</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* legend */}
      <div style={s.legend}>
        {[
          { label: 'Normal', color: '#d4edda', border: '#a8d5b5', text: '#1a4a2a' },
          { label: 'Suspicious', color: '#fff3cd', border: '#fde68a', text: '#6b4c00' },
          { label: 'High risk', color: '#fde8e8', border: '#f5c0c0', text: '#8b1a1a' },
        ].map(({ label, color, border, text }) => (
          <span key={label} style={{ ...s.legendItem, background: color, border: `1px solid ${border}`, color: text }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function truncate(str, max) {
  return str.length > max ? str.slice(0, max) + '…' : str;
}

function heatStyle(v) {
  if (v >= 80) return {
    background: '#1a0008',
    color: '#ff3b5c',
    borderColor: '#ff3b5c30',
    boxShadow: 'inset 0 0 10px #ff3b5c22',
  };
  if (v >= 50) return {
    background: '#1a1400',
    color: '#ffb627',
    borderColor: '#ffb62730',
    boxShadow: 'inset 0 0 10px #ffb62722',
  };
  return {
    background: '#001a14',
    color: '#00f5c4',
    borderColor: '#00f5c430',
    boxShadow: 'inset 0 0 10px #00f5c422',
  };
}

const s = {
  wrap: {
    fontFamily: '"JetBrains Mono", monospace',
  },

  scrollBox: {
    overflowX: 'auto',
    border: '1px solid #1e2030',
    borderRadius: 4,
    background: '#0b0d14',
  },

  table: {
    borderCollapse: 'collapse',
    minWidth: '100%',
    fontSize: 11,
    background: '#0b0d14',
  },

  cornerCell: {
    background: '#0d0f1a',
    borderRight: '1px solid #1e2030',
    borderBottom: '1px solid #1e2030',
    width: 160,
    minWidth: 120,
    padding: '10px',
  },

  colHead: {
    background: '#0d0f1a',
    borderBottom: '1px solid #1e2030',
    borderRight: '1px solid #1e2030',
    padding: '10px',
    textAlign: 'center',
    verticalAlign: 'bottom',
    whiteSpace: 'nowrap',
    minWidth: 90,
  },

  colHeadInner: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
  },

  colIdx: {
    fontSize: 9,
    color: '#00f5c4',
    letterSpacing: '0.12em',
  },

  colName: {
    fontSize: 10,
    color: '#e8eaf6',
    letterSpacing: '0.04em',
    fontWeight: 600,
  },

  rowHead: {
    background: '#0d0f1a',
    borderRight: '1px solid #1e2030',
    borderBottom: '1px solid #1e2030',
    padding: '10px',
    whiteSpace: 'nowrap',
    maxWidth: 160,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },

  rowIdx: {
    fontSize: 9,
    color: '#00f5c4',
    letterSpacing: '0.12em',
    flexShrink: 0,
  },

  rowName: {
    fontSize: 10,
    color: '#ffffff',
    fontWeight: 600,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },

  cell: {
    padding: '10px 12px',
    textAlign: 'center',
    border: '1px solid #1e2030',
    transition: 'all 0.2s ease',
    cursor: 'default',
    background: '#0b0d14',
  },

  diagCell: {
    background: '#0d0f1a',
    border: '1px solid #1e2030',
  },

  diagDash: {
    color: '#4a5270',
    fontSize: 12,
  },

  cellVal: {
    fontWeight: 700,
    letterSpacing: '0.05em',
    fontSize: 11,
  },

  legend: {
    display: 'flex',
    gap: 10,
    marginTop: 14,
    flexWrap: 'wrap',
  },

  legendItem: {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 9,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    padding: '4px 12px',
    borderRadius: 2,
    fontWeight: 700,
    background: '#0d0f1a',
    border: '1px solid #1e2030',
    color: '#e8eaf6',
  },
};;

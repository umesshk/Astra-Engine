export function labelForClassification(c) {
  switch (c) {
    case 'highly_similar':
      return 'Highly similar';
    case 'suspicious':
      return 'Suspicious';
    default:
      return 'Normal';
  }
}

export function badgeClass(c) {
  switch (c) {
    case 'highly_similar':
      return 'bg-rose-500/20 text-rose-200 border border-rose-500/40';
    case 'suspicious':
      return 'bg-amber-500/15 text-amber-100 border border-amber-500/35';
    default:
      return 'bg-emerald-500/15 text-emerald-100 border border-emerald-500/30';
  }
}

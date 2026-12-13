/** Results maths. The method is stored on the edition because the brief says not to freeze a formula without the organiser. */

export function judgePercent(score, rubric) {
  const max = rubric.reduce((s, r) => s + Number(r.max), 0)
  if (!max) return null
  const got = rubric.reduce((s, r) => s + Number(score.marks?.[r.key] || 0), 0)
  return (got / max) * 100
}

export function rankContestants(contestants, scores, votes, edition, rubric) {
  const units = {}
  for (const v of votes) {
    if (v.status !== 'credited' || v.removed) continue
    units[v.contestantId] = (units[v.contestantId] || 0) + Number(v.units || 0)
  }
  const maxUnits = Math.max(0, ...Object.values(units))
  const pool = Object.values(units).reduce((a, n) => a + n, 0)
  const voteCap = Number(edition.voteWeight) * 100
  const judgeCap = Number(edition.judgeWeight) * 100

  const rows = contestants.map((c) => {
    const mine = scores.filter((s) => s.contestantId === c.id && !s.voided)
    const percents = mine.map((s) => judgePercent(s, rubric)).filter((n) => n != null)
    const judgePct = percents.length ? percents.reduce((a, n) => a + n, 0) / percents.length : null
    const judgePoints = judgePct == null ? null : (judgePct / 100) * judgeCap
    const u = units[c.id] || 0
    let votePoints = 0
    if (edition.voteMethod === 'pool') votePoints = pool > 0 ? (u / pool) * voteCap : 0
    else votePoints = maxUnits > 0 ? (u / maxUnits) * voteCap : 0
    const final = judgePoints == null ? null : judgePoints + votePoints
    return { ...c, judgePct, judgePoints, judgeCount: percents.length, voteUnits: u, votePoints, final }
  })

  rows.sort((a, b) => {
    if (a.final == null && b.final == null) return b.voteUnits - a.voteUnits
    if (a.final == null) return 1
    if (b.final == null) return -1
    if (b.final !== a.final) return b.final - a.final
    if ((b.judgePoints || 0) !== (a.judgePoints || 0)) return (b.judgePoints || 0) - (a.judgePoints || 0)
    return String(a.paidAt || '').localeCompare(String(b.paidAt || ''))
  })
  return rows
}

// How long research, script and voices usually take for a show like this one, in milliseconds:
// the average of the last 10, whoever they were for. Null if there are none.
// A longer show takes longer, and so do a story and our own voices.
export async function usualStepTimes(db, { audioLength, mood, hosts }) {
  const { _avg } = await db.digestDelivery.aggregate({
    where: { voiceMs: { not: null }, digest: { audioLength, mood, hosts } },
    orderBy: { createdAt: 'desc' },
    take: 10,
    _avg: { researchMs: true, scriptMs: true, voiceMs: true }
  })
  return _avg.voiceMs === null ? null : [_avg.researchMs, _avg.scriptMs, _avg.voiceMs]
}

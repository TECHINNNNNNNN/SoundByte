// How long research, script and voices usually take for an episode of this length, in
// milliseconds: the average of the last 10, whoever they were for. Null if there are none.
export async function usualStepTimes(db, audioLength) {
  const { _avg } = await db.digestDelivery.aggregate({
    where: { voiceMs: { not: null }, digest: { audioLength } },
    orderBy: { createdAt: 'desc' },
    take: 10,
    _avg: { researchMs: true, scriptMs: true, voiceMs: true }
  })
  return _avg.voiceMs === null ? null : [_avg.researchMs, _avg.scriptMs, _avg.voiceMs]
}

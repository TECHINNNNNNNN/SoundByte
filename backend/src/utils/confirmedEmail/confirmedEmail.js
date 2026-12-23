// The main email on a Google or GitHub profile, but only if they checked it's really theirs.
// GitHub lists several and marks one as primary. Google sends just one.
export function confirmedEmail(profile) {
  const email = profile.emails?.find(e => e.primary !== false)
  return [true, 'true'].includes(email?.verified) ? email.value : null
}

// Logging in, logging out and renewing all change the same cookies. Tabs do that one at a time,
// or the answer to one could overwrite the login of another. Never use it inside itself: it would wait forever.
export const takeTurns = async <T>(job: () => Promise<T>): Promise<T> =>
  navigator.locks ? navigator.locks.request('patongko_login', job) : job()

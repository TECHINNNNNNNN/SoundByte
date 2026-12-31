// A small Redis in memory, for tests. It knows the few commands we use, and nothing else.
export function pretendRedis() {
  const notes = new Map()

  function read(key) {
    const note = notes.get(key)
    if (note && note.until <= Date.now()) notes.delete(key)
    return notes.get(key)
  }

  const commands = {
    GET: key => read(key)?.value ?? null,
    MGET: (...keys) => keys.map(commands.GET),
    SET(key, value, ...options) {
      if (options.includes('NX') && read(key)) return null
      const ms = options.includes('PX') ? Number(options[options.indexOf('PX') + 1]) : Infinity
      notes.set(key, { value, until: Date.now() + ms })
      return 'OK'
    },
    DEL: key => Number(notes.delete(key)),
    DELEX: (key, _ifeq, value) => read(key)?.value === value ? commands.DEL(key) : 0,
    INCR(key) {
      const note = read(key) ?? { value: '0', until: Infinity }
      note.value = String(Number(note.value) + 1)
      notes.set(key, note)
      return Number(note.value)
    },
    EXPIRE(key, seconds, _nx) {
      const note = read(key)
      if (!note || note.until !== Infinity) return 0
      note.until = Date.now() + seconds * 1000
      return 1
    }
  }

  return async (name, ...args) => {
    if (!commands[name]) throw new Error(`pretendRedis doesn't know ${name}`)
    return commands[name](...args.map(String))
  }
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

// Whether this is an id like crypto.randomUUID() makes them
export const isUuid = value => typeof value === 'string' && UUID.test(value)

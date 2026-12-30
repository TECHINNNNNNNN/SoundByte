// Prisma's codes for "it belongs to something that isn't there" and "there's nothing to change"
const GONE = ['P2003', 'P2025']

// Whether something couldn't be saved because someone deleted what it belongs to
export const isGone = error => GONE.includes(error?.code)

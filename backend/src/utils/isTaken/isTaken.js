// Whether something couldn't be saved because there's already one with that id. P2002 is Prisma's code for it.
export const isTaken = error => error?.code === 'P2002'

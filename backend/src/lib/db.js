import { PrismaClient } from "../../generated/prisma/index.js"
import { isDevelopment } from "../utils/isDevelopment/isDevelopment.js"

const globalForPrisma = globalThis

const prismaClientSingleton = () => {
  return new PrismaClient({
    datasources: {
      db: {
        url: process.env.DATABASE_URL
      }
    },
    // The database sleeps when nobody needs it and takes about 3 seconds to wake up. Prisma would give up after 2.
    transactionOptions: { maxWait: 10_000 },
    log: isDevelopment() ?['error', 'warn'] : ['error'],
    errorFormat: 'minimal'
  })
}

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton()

if (isDevelopment()) globalForPrisma.prisma = prisma
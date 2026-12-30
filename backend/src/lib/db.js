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
    log: isDevelopment() ?['error', 'warn'] : ['error'],
    errorFormat: 'minimal'
  })
}

export const prisma = globalForPrisma.prisma ?? prismaClientSingleton()

if (isDevelopment()) globalForPrisma.prisma = prisma
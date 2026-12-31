import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { createClient } from '@redis/client'
import { within } from '../utils/within/within.js'

// What all servers have to know together, because one server can't look into another one's memory.
// The site has to keep working when Redis is gone, so nobody waits long for it.
const HALF_A_SECOND = 500
const TWO_SECONDS = 2000

// Without an address the client would try whatever Redis runs on this computer
if (!process.env.REDIS_URL) throw new Error('REDIS_URL is missing. See .env.example.')

const client = createClient({ url: process.env.REDIS_URL, disableOfflineQueue: true })
const ears = client.duplicate() // Listening takes a connection of its own

// Both keep trying to connect again by themselves, and redis() says it once in the log
client.on('error', () => {})
ears.on('error', () => {})
let hasTrouble = false

// Sends one command, like redis('GET', 'name'). A frozen Redis would never answer, so this gives up.
export async function redis(...command) {
  try {
    const answer = await within(HALF_A_SECOND, client.sendCommand(command.map(String)))
    if (hasTrouble) console.log('Redis works again')
    hasTrouble = false
    return answer
  } catch (error) {
    if (!hasTrouble) console.error("Redis has trouble, so limits and progress don't count for now:", error.message)
    hasTrouble = true
    throw error
  }
}

const us = randomUUID()
const listeners = new Map()

// Tells all other servers that something happened. Not a disaster if it gets lost: they look by themselves too.
export const tell = name => redis('PUBLISH', name, us).catch(() => {})

// Calls the listener when another server tells this, and when Redis is back, because we may have missed something
export const hear = (name, listener) => listeners.set(name, listener)

async function listen() {
  const lookAgain = () => listeners.forEach(listener => listener())
  await ears.connect()
  await ears.pSubscribe('*', (from, name) => from !== us && listeners.get(name)?.())
  ears.on('ready', lookAgain)
  lookAgain() // Only matters when Redis came later than we did
}

// Start without Redis if it isn't there. The client keeps trying.
await within(TWO_SECONDS, Promise.all([client.connect(), listen()])).catch(() => {})

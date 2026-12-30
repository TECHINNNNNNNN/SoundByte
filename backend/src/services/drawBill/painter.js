// A small program of its own: it reads a bill, paints it, hands back the picture and stops
import { json } from 'node:stream/consumers'
import { paintBill } from './paintBill/paintBill.js'

process.stdout.write(await paintBill(await json(process.stdin)))

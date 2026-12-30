import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canWrite } from './canWrite.js'

// Every letter in the font, read from the table of letters inside the file (cmap, format 4)
function lettersOf(font) {
  const tables = Array.from({ length: font.readUInt16BE(4) }, (_, i) => 12 + i * 16)
  const cmap = font.readUInt32BE(tables.find(at => font.toString('latin1', at, at + 4) === 'cmap') + 8)
  const letters = new Set()
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const list = cmap + font.readUInt32BE(cmap + 8 + i * 8)
    if (font.readUInt16BE(list) !== 4) continue
    const size = font.readUInt16BE(list + 6)
    for (let at = 0; at < size; at += 2) {
      const last = font.readUInt16BE(list + 14 + at)
      for (let code = font.readUInt16BE(list + 16 + size + at); code <= last && code < 0xffff; code++) letters.add(code)
    }
  }
  return letters
}

test('says yes to English, Thai and names with accents', () => {
  for (const text of ['Serie A: 6-2!', 'แพนด้าขาวล้วนในจีน', 'Atlético, Çalhanoğlu & Dvořák', '“Why?” – 5 €']) {
    assert.ok(canWrite(text), text)
  }
})

test('says no to letters the font lacks, and to nothing at all', () => {
  for (const text of ['今週のセリエA', 'Привет', '⚽', '']) assert.ok(!canWrite(text), text)
})

test('only says yes to letters that are in the font', () => {
  const font = readFileSync(new URL('../../services/drawBill/paintBill/Charm-Regular.ttf', import.meta.url))
  const letters = lettersOf(font)
  const missing = []
  for (let code = 0; code < 0xffff; code++) {
    if (canWrite(String.fromCharCode(code)) && !letters.has(code)) missing.push(code.toString(16))
  }
  assert.deepEqual(missing, [])
})

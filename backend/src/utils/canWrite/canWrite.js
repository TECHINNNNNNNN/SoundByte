// Charm, the handwriting on the bills, has the letters of Europe and Thailand, but not of Japan, for example
const UNKNOWN = /[^\u0020-\u007E\u00A0-\u00B4\u00B6-\u017E\u0E01-\u0E3A\u0E3F-\u0E5B\u1EA0-\u1EF9\u2010\u2012-\u2015\u2018-\u201A\u201C-\u201E\u2022\u2026€]/

// Says if a text can be written on a bill
export const canWrite = text => text !== '' && !UNKNOWN.test(text)

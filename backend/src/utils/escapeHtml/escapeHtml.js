const CODES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

// Makes text safe to put in an email, so "AI <3 jobs" shows up exactly like that
export function escapeHtml(text) {
  return text.replace(/[&<>"']/g, character => CODES[character])
}

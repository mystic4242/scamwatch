const crypto = require('crypto');
const secret = process.env.SESSION_SECRET || '';
if (process.env.NODE_ENV === 'production' && secret.length < 32) {
  throw new Error('SESSION_SECRET must be at least 32 characters in production');
}
function hashToken(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
function safeEqual(a, b) {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
module.exports = { hashToken, safeEqual };

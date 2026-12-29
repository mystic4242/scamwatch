const db = require('../db');
const { hashToken } = require('../lib/security');
async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies.swg_session;
    if (!token) return next();
    const result = await db.query(
      `SELECT u.id, u.email, u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at > NOW()`, [hashToken(token)]
    );
    if (result.rowCount) req.user = result.rows[0];
    next();
  } catch (err) { next(err); }
}
async function auth(req, res, next) {
  try {
    const token = req.cookies.swg_session;
    if (!token) return res.status(401).json({ error: 'Sign in required.' });
    const result = await db.query(
      `SELECT u.id, u.email, u.role FROM sessions s JOIN users u ON u.id=s.user_id
       WHERE s.token_hash=$1 AND s.expires_at > NOW()`, [hashToken(token)]
    );
    if (!result.rowCount) return res.status(401).json({ error: 'Session expired. Sign in again.' });
    req.user = result.rows[0]; next();
  } catch (err) { next(err); }
}
function adminOnly(req, res, next) {
  if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
  next();
}
module.exports = { auth, optionalAuth, adminOnly };

const router = require('express').Router();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { z } = require('zod');
const db = require('../db');
const { hashToken } = require('../lib/security');
const { auth } = require('../middleware/auth');
const credentials = z.object({ email: z.string().email().max(254).transform(v => v.toLowerCase()), password: z.string().min(10).max(100) });
function setSession(res, token) {
  res.cookie('swg_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', maxAge: 7*24*60*60*1000, path: '/' });
}
router.post('/register', async (req,res,next) => {
  try {
    const parsed = credentials.safeParse(req.body); if (!parsed.success) return res.status(400).json({error:'Use a valid email and a password of at least 10 characters.'});
    const {email,password}=parsed.data; const hash=await bcrypt.hash(password,12);
    const result=await db.query('INSERT INTO users(email,password_hash) VALUES($1,$2) RETURNING id,email,role',[email,hash]);
    const token=crypto.randomBytes(32).toString('hex');
    await db.query('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL \'7 days\')',[result.rows[0].id,hashToken(token)]);
    setSession(res,token); res.status(201).json({user:result.rows[0]});
  } catch(err) { if(err.code==='23505') return res.status(409).json({error:'An account with this email already exists.'}); next(err); }
});
router.post('/login', async (req,res,next) => {
  try {
    const parsed=credentials.safeParse(req.body); if(!parsed.success) return res.status(400).json({error:'Invalid email or password.'});
    const r=await db.query('SELECT id,email,password_hash,role FROM users WHERE email=$1',[parsed.data.email]);
    if(!r.rowCount || !(await bcrypt.compare(parsed.data.password,r.rows[0].password_hash))) return res.status(401).json({error:'Invalid email or password.'});
    const token=crypto.randomBytes(32).toString('hex');
    await db.query('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES($1,$2,NOW()+INTERVAL \'7 days\')',[r.rows[0].id,hashToken(token)]);
    setSession(res,token); res.json({user:{id:r.rows[0].id,email:r.rows[0].email,role:r.rows[0].role}});
  } catch(err){next(err);}
});
router.post('/logout', auth, async(req,res,next)=>{try{await db.query('DELETE FROM sessions WHERE token_hash=$1',[hashToken(req.cookies.swg_session)]);res.clearCookie('swg_session',{path:'/',sameSite:process.env.NODE_ENV==='production'?'none':'lax',secure:process.env.NODE_ENV==='production'});res.json({ok:true});}catch(e){next(e);}});
router.get('/me', auth, (req,res)=>res.json({user:req.user}));
module.exports=router;

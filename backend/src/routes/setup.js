const router=require('express').Router();const bcrypt=require('bcryptjs');const {z}=require('zod');const db=require('../db');
router.post('/claim-admin',async(req,res,next)=>{try{
 const p=z.object({email:z.string().email().max(254),password:z.string().min(14).max(100)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Use a valid admin email and a password of at least 14 characters.'});
 if(!process.env.ADMIN_EMAIL||p.data.email.toLowerCase()!==process.env.ADMIN_EMAIL.toLowerCase())return res.status(403).json({error:'Admin claim is not enabled for this email.'});
 const count=await db.query("SELECT COUNT(*)::int n FROM users WHERE role='admin'");if(count.rows[0].n>0)return res.status(409).json({error:'An admin has already been claimed.'});
 const hash=await bcrypt.hash(p.data.password,12);const r=await db.query("INSERT INTO users(email,password_hash,role) VALUES($1,$2,'admin') RETURNING id,email,role",[p.data.email.toLowerCase(),hash]);res.status(201).json({user:r.rows[0],message:'Admin created. Sign in normally.'});
 }catch(e){if(e.code==='23505')return res.status(409).json({error:'This email already has an account.'});next(e);}});
module.exports=router;

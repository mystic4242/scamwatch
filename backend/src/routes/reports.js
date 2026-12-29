const router=require('express').Router();
const {z}=require('zod');
const db=require('../db');
const {auth,optionalAuth}=require('../middleware/auth');
const categories=['website','phone','email','social','bank_account','payment_handle','crypto_wallet','business','other'];
const reportSchema=z.object({category:z.enum(categories),identifier:z.string().trim().min(3).max(220),countryCode:z.string().trim().length(2).optional().or(z.literal('')),title:z.string().trim().min(8).max(120),description:z.string().trim().min(30).max(4000),incidentDate:z.string().optional().or(z.literal('')),amount:z.number().positive().max(999999999).optional(),currency:z.string().length(3).optional(),anonymous:z.boolean().default(false)});
router.post('/', optionalAuth, async(req,res,next)=>{
 try{
  const p=reportSchema.safeParse(req.body);if(!p.success)return res.status(400).json({error:'Please check the report fields. Description must be at least 30 characters.'});
  const v=p.data; const user=req.user||null;
  const result=await db.query(`INSERT INTO reports(reporter_id,anonymous,category,identifier,country_code,title,description,incident_date,amount,currency)
   VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id,status,created_at`,[user?.id||null,v.anonymous||!user,v.category,v.identifier,v.countryCode?v.countryCode.toUpperCase():null,v.title,v.description,v.incidentDate||null,v.amount||null,v.currency?v.currency.toUpperCase():null]);
  res.status(201).json({report:result.rows[0],message:'Report received. It will remain private until moderation is complete.'});
 }catch(e){next(e);}
});
router.get('/search',async(req,res,next)=>{
 try{
  const q=String(req.query.q||'').trim().slice(0,180);const category=String(req.query.category||'').trim();
  if(q.length<2)return res.status(400).json({error:'Enter at least 2 characters to search.'});
  const values=[`%${q.replace(/[\\%_]/g,'\\$&')}%`];let sql=`SELECT id,category,identifier,country_code,title,description,created_at FROM reports WHERE status='approved' AND (identifier ILIKE $1 ESCAPE '\\' OR title ILIKE $1 ESCAPE '\\')`;
  if(categories.includes(category)){values.push(category);sql+=` AND category=$${values.length}`;}
  sql+=' ORDER BY created_at DESC LIMIT 30';const r=await db.query(sql,values);res.json({reports:r.rows});
 }catch(e){next(e);}
});
router.get('/mine',auth,async(req,res,next)=>{try{const r=await db.query('SELECT id,category,identifier,title,status,created_at FROM reports WHERE reporter_id=$1 ORDER BY created_at DESC LIMIT 100',[req.user.id]);res.json({reports:r.rows});}catch(e){next(e);}});
router.post('/:id/disputes',async(req,res,next)=>{
 try{const p=z.object({email:z.string().email().max(254),explanation:z.string().trim().min(30).max(3000)}).safeParse(req.body);if(!p.success)return res.status(400).json({error:'Provide a valid email and an explanation of at least 30 characters.'});
 const exists=await db.query(`SELECT id FROM reports WHERE id=$1 AND status='approved'`,[req.params.id]);if(!exists.rowCount)return res.status(404).json({error:'Public report not found.'});
 await db.query('INSERT INTO disputes(report_id,contact_email,explanation) VALUES($1,$2,$3)',[req.params.id,p.data.email,p.data.explanation]);res.status(201).json({message:'Dispute submitted for review.'});
 }catch(e){next(e);}
});
module.exports=router;

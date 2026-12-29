const router=require('express').Router();
const db=require('../db');
const {auth,adminOnly}=require('../middleware/auth');
router.use(auth,adminOnly);
router.get('/overview',async(req,res,next)=>{try{
 const [counts,pending,disputes]=await Promise.all([
  db.query(`SELECT COUNT(*) FILTER(WHERE status='pending')::int pending,COUNT(*) FILTER(WHERE status='approved')::int approved,COUNT(*) FILTER(WHERE status='rejected')::int rejected FROM reports`),
  db.query(`SELECT id,category,identifier,country_code,title,description,created_at FROM reports WHERE status='pending' ORDER BY created_at ASC LIMIT 100`),
  db.query(`SELECT d.id,d.report_id,d.contact_email,d.explanation,d.status,d.created_at FROM disputes d WHERE d.status!='resolved' ORDER BY d.created_at ASC LIMIT 100`)
 ]);res.json({counts:counts.rows[0],pending:pending.rows,disputes:disputes.rows});
 }catch(e){next(e);}});
router.patch('/reports/:id',async(req,res,next)=>{try{
 const {status,note=''}=req.body||{};if(!['approved','rejected','removed'].includes(status))return res.status(400).json({error:'Invalid moderation status.'});
 const r=await db.query('UPDATE reports SET status=$1,moderation_note=$2,reviewed_at=NOW() WHERE id=$3 RETURNING id,status',[status,String(note).slice(0,1000),req.params.id]);if(!r.rowCount)return res.status(404).json({error:'Report not found.'});
 await db.query('INSERT INTO admin_audit_logs(admin_id,action,report_id) VALUES($1,$2,$3)',[req.user.id,`report_${status}`,req.params.id]);res.json({report:r.rows[0]});
 }catch(e){next(e);}});
router.patch('/disputes/:id',async(req,res,next)=>{try{const status=req.body?.status;if(!['reviewing','resolved'].includes(status))return res.status(400).json({error:'Invalid dispute status.'});const r=await db.query('UPDATE disputes SET status=$1 WHERE id=$2 RETURNING id,status',[status,req.params.id]);if(!r.rowCount)return res.status(404).json({error:'Dispute not found.'});res.json({dispute:r.rows[0]});}catch(e){next(e);}});
module.exports=router;

const express = require("express")
const session = require("express-session")
const pool = require("./db")

const app = express()

app.set("trust proxy", 1)

app.use(express.json())
app.use(express.static("public"))

/* =========================
   SESSION CONFIG (Railway Safe)
========================= */

app.use(session({

 name:"bcso-session",

 secret:"rostersecret",

 resave:false,
 saveUninitialized:false,

 proxy:true,

 cookie:{
  secure:true,
  httpOnly:true,
  sameSite:"none",
  maxAge:1000 * 60 * 60 * 12
 }

}))



/* =========================
   SESSION CHECK
========================= */

app.get("/session",(req,res)=>{

 try{

  if(req.session && req.session.user){
   return res.json({loggedIn:true,user:req.session.user})
  }

  res.json({loggedIn:false})

 }catch(err){

  console.error("Session error:",err)
  res.json({loggedIn:false})

 }

})



/* =========================
   LOGIN
========================= */

app.post("/login", async(req,res)=>{

 try{

  const {username,password} = req.body

  const result = await pool.query(
   "SELECT * FROM admins WHERE username=$1 AND password=$2",
   [username,password]
  )

  if(result.rows.length){

   req.session.user = username

   req.session.save(()=>{

    res.json({success:true})

   })

   return

  }

  res.status(401).json({error:"Invalid login"})

 }catch(err){

  console.error("Login error:",err)
  res.status(500).json({error:"Login failed"})

 }

})



/* =========================
   AUTH MIDDLEWARE
========================= */

function auth(req,res,next){

 if(!req.session || !req.session.user){
  return res.status(401).json({error:"Unauthorized"})
 }

 next()

}



/* =========================
   GET ROSTER
========================= */

app.get("/deputies", async(req,res)=>{

 try{

  const result = await pool.query(
   "SELECT * FROM deputies ORDER BY callsign"
  )

  res.json(result.rows)

 }catch(err){

  console.error("Roster error:",err)
  res.status(500).json({error:"Roster failed"})

 }

})



/* =========================
   ADD DEPUTY
========================= */

app.post("/deputies", auth, async(req,res)=>{

 try{

  const {
   callsign,
   name,
   rank,
   date,
   division="",
   activity="",
   loa="",
   notes=""
  } = req.body

  await pool.query(
  `INSERT INTO deputies
  (callsign,name,rank,date,division,activity,loa,notes)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,
  [callsign,name,rank,date,division,activity,loa,notes]
  )

  res.json({success:true})

 }catch(err){

  console.error("Add deputy error:",err)
  res.status(500).json({error:"Add failed"})

 }

})



/* =========================
   UPDATE DEPUTY
========================= */

app.put("/deputies/:id", auth, async(req,res)=>{

 try{

  const {
   callsign,
   name,
   rank,
   date,
   division="",
   activity="",
   loa="",
   notes=""
  } = req.body

  await pool.query(
  `UPDATE deputies
   SET callsign=$1,
       name=$2,
       rank=$3,
       date=$4,
       division=$5,
       activity=$6,
       loa=$7,
       notes=$8
   WHERE id=$9`,
  [
   callsign,
   name,
   rank,
   date,
   division,
   activity,
   loa,
   notes,
   req.params.id
  ])

  res.json({success:true})

 }catch(err){

  console.error("Update error:",err)
  res.status(500).json({error:"Update failed"})

 }

})



/* =========================
   DELETE
========================= */

app.delete("/deputies/:id", auth, async(req,res)=>{

 try{

  await pool.query(
   "DELETE FROM deputies WHERE id=$1",
   [req.params.id]
  )

  res.json({success:true})

 }catch(err){

  console.error("Delete error:",err)
  res.status(500).json({error:"Delete failed"})

 }

})



/* =========================
   NOTES
========================= */

app.get("/notes/:id", auth, async(req,res)=>{

 try{

  const result = await pool.query(
   "SELECT * FROM deputy_notes WHERE deputy_id=$1 ORDER BY created_at DESC",
   [req.params.id]
  )

  res.json(result.rows)

 }catch(err){

  console.error("Notes error:",err)
  res.status(500).json({error:"Notes failed"})

 }

})


app.post("/notes/:id", auth, async(req,res)=>{

 try{

  const {note=""} = req.body

  await pool.query(
   `INSERT INTO deputy_notes
   (deputy_id,note,created_by)
   VALUES($1,$2,$3)`,
   [req.params.id,note,req.session.user]
  )

  res.json({success:true})

 }catch(err){

  console.error("Add note error:",err)
  res.status(500).json({error:"Add note failed"})

 }

})



/* =========================
   DISCIPLINE
========================= */

app.get("/discipline/:id", auth, async(req,res)=>{

 try{

  const result = await pool.query(
   "SELECT * FROM disciplinary_logs WHERE deputy_id=$1 ORDER BY report_time DESC",
   [req.params.id]
  )

  res.json(result.rows)

 }catch(err){

  console.error("Discipline error:",err)
  res.status(500).json({error:"Discipline failed"})

 }

})


app.post("/discipline/:id", auth, async(req,res)=>{

 try{

  const {report="",action_taken=""} = req.body

  await pool.query(
   `INSERT INTO disciplinary_logs
   (deputy_id,report,action_taken,reported_by)
   VALUES($1,$2,$3,$4)`,
   [req.params.id,report,action_taken,req.session.user]
  )

  res.json({success:true})

 }catch(err){

  console.error("Discipline add error:",err)
  res.status(500).json({error:"Discipline add failed"})

 }

})



/* =========================
   PROMOTIONS
========================= */

app.get("/promotions", auth, async(req,res)=>{

 try{

  const result = await pool.query(
   `SELECT promotions.*, deputies.name
    FROM promotions
    LEFT JOIN deputies
    ON promotions.deputy_id = deputies.id
    ORDER BY promotion_date DESC`
  )

  res.json(result.rows)

 }catch(err){

  console.error("Promotions error:",err)
  res.status(500).json({error:"Promotions failed"})

 }

})



/* =========================
   SERVER START
========================= */

const PORT = process.env.PORT || 3000

app.listen(PORT,()=>{
 console.log("Server running on port",PORT)
})

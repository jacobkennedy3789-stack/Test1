const THEME = "#141f16"

let loggedIn = false
let updating = false


/* RANK ORDER */

const rankOrder = [

"Probationary Deputy",
"Deputy",
"Senior Deputy",
"Corporal",
"Sergeant",
"Lieutenant",
"Captain",
"Major",
"Chief Deputy",
"Undersheriff",
"Sheriff"

]


/* CALLSIGN RANGES */

const callsignRanges = {

"Probationary Deputy":{start:700,end:730},
"Deputy":{start:600,end:630},
"Senior Deputy":{start:500,end:520},
"Corporal":{start:400,end:409},
"Sergeant":{start:300,end:309},
"Lieutenant":{start:200,end:209},
"Captain":{start:100,end:104},
"Major":{start:6,end:9},
"Chief Deputy":{start:3,end:4},
"Undersheriff":{start:2,end:2},
"Sheriff":{start:1,end:1}

}



/* SESSION */

async function checkSession(){

 const res = await fetch("/session",{credentials:"include"})
 const data = await res.json()

 if(data.loggedIn){

  loggedIn=true

  document.getElementById("adminControls").style.display="block"
  document.getElementById("loginBox").style.display="none"

 }

}



/* LOGIN */

async function login(){

 const username=document.getElementById("user").value
 const password=document.getElementById("pass").value

 const res=await fetch("/login",{

  method:"POST",
  credentials:"include",
  headers:{"Content-Type":"application/json"},
  body:JSON.stringify({username,password})

 })

 if(res.ok){

  await checkSession()
  loadRoster()

 }

}



/* CALLSIGN */

function getNextCallsign(rank,deputies){

 const range=callsignRanges[rank]

 if(!range) return null

 const used=deputies
  .filter(d=>d.rank===rank)
  .map(d=>parseInt(d.callsign.replace("C-","")))

 for(let i=range.start;i<=range.end;i++){

  if(!used.includes(i)){
   return "C-"+String(i).padStart(3,"0")
  }

 }

 return null

}



/* SAFE FETCH (retry + timeout) */

async function safeFetch(url,options={},timeout=8000){

 const controller = new AbortController()
 const id = setTimeout(()=>controller.abort(),timeout)

 try{

  const res = await fetch(url,{...options,signal:controller.signal})

  clearTimeout(id)
  return res

 }catch(err){

  clearTimeout(id)
  console.error("Network error:",err)
  throw err

 }

}



/* ADD DEPUTY */
let selectedDeputy = null

function openDeputyModal(deputy){

 selectedDeputy = deputy

 document.getElementById("modalRank").textContent = deputy.rank

 document.getElementById("modalName").value = deputy.name || ""
 document.getElementById("modalCallsign").value = deputy.callsign || ""

 document.getElementById("modalJoin").value = deputy.date || ""
 document.getElementById("modalDivision").value = deputy.division || ""
 document.getElementById("modalStrikes").value = deputy.strikes || 0
 document.getElementById("modalWarnings").value = deputy.warnings || ""
 document.getElementById("modalLoa").value = deputy.loa || ""
 document.getElementById("modalPromotion").value = deputy.promotion_date || ""

 document.getElementById("modalActivity").value = deputy.notes || ""

 document.getElementById("deputyModal").style.display = "flex"

}

async function addDeputy(){

 const res=await safeFetch("/deputies",{credentials:"include"})
 const deputies=await res.json()

 const callsign=getNextCallsign("Probationary Deputy",deputies)

 if(!callsign){
  alert("No probationary callsigns available")
  return
 }

 await safeFetch("/deputies",{

  method:"POST",
  credentials:"include",
  headers:{"Content-Type":"application/json"},

  body:JSON.stringify({

   callsign,
   name:document.getElementById("name").value || "Unnamed",
   rank:"Probationary Deputy",
   date:document.getElementById("date").value || ""

  })

 })

 loadRoster()

}



/* UPDATE DEPUTY (backend safe) */

async function updateDeputy(deputy,newRank,newCallsign){

 if(updating) return
 updating = true

 try{

  const body={

   callsign:newCallsign || deputy.callsign,
   name:deputy.name || "",
   rank:newRank || deputy.rank,
   date:deputy.date || ""

  }

  const res = await safeFetch("/deputies/"+deputy.id,{

   method:"PUT",
   credentials:"include",

   headers:{
    "Content-Type":"application/json"
   },

   body:JSON.stringify(body)

  })

  if(!res.ok){

   const text = await res.text()
   console.error("Server response:",text)

   alert("Server rejected update")

   updating=false
   return

  }

  await loadRoster()

 }catch(err){

  console.error("Update failed:",err)

 }finally{

  updating=false

 }

}



/* PROMOTE */
async function saveDeputyModal(){

 if(!selectedDeputy) return

 const body = {

  callsign: document.getElementById("modalCallsign").value,
  name: document.getElementById("modalName").value,
  rank: selectedDeputy.rank,
  date: document.getElementById("modalJoin").value,
  division: document.getElementById("modalDivision").value,
  activity: document.getElementById("modalActivity").value,
  loa: document.getElementById("modalLoa").value,
  notes: document.getElementById("modalActivity").value

 }

 const res = await fetch("/deputies/" + selectedDeputy.id,{

  method:"PUT",
  credentials:"include",
  headers:{ "Content-Type":"application/json" },
  body:JSON.stringify(body)

 })

 if(res.ok){

  closeDeputyModal()
  loadRoster()

 }else{

  alert("Update failed")

 }

}


async function promoteDeputy(deputy){

 const res = await safeFetch("/deputies",{credentials:"include"})
 const deputies = await res.json()

 const index = rankOrder.indexOf(deputy.rank)

 if(index === rankOrder.length-1){
  alert("Already highest rank")
  return
 }

 const newRank = rankOrder[index+1]
 const callsign = getNextCallsign(newRank,deputies)

 if(!callsign){
  alert("No callsigns available for "+newRank)
  return
 }

 updateDeputy(deputy,newRank,callsign)

}



/* DEMOTE */

async function demoteDeputy(deputy){

 const res=await safeFetch("/deputies",{credentials:"include"})
 const deputies=await res.json()

 const index=rankOrder.indexOf(deputy.rank)

 if(index===0) return

 const newRank=rankOrder[index-1]
 const callsign=getNextCallsign(newRank,deputies)

 updateDeputy(deputy,newRank,callsign)

}



/* DELETE */ 

async function saveDeputyModal(){

 if(!currentDeputy) return

 const body = {

  callsign: document.getElementById("modalCallsign").value,
  name: document.getElementById("modalName").value,
  rank: currentDeputy.rank,
  date: document.getElementById("modalJoin").value,
  division: document.getElementById("modalDivision").value,
  activity: document.getElementById("modalActivity").value,
  loa: document.getElementById("modalLoa").value,
  notes: document.getElementById("modalActivity").value

 }

 try{

  const res = await fetch("/deputies/" + currentDeputy.id,{

   method:"PUT",
   credentials:"include",
   headers:{
    "Content-Type":"application/json"
   },

   body:JSON.stringify(body)

  })

  if(!res.ok){
   alert("Update failed")
   return
  }

  closeDeputyModal()
  loadRoster()

 }catch(err){

  console.error(err)

 }

}

async function deleteDeputy(d){

 if(!confirm("Delete "+d.name+"?")) return

 try{

  const res = await fetch("/deputies/"+d.id,{

   method:"DELETE",
   credentials:"include",
   headers:{
    "Content-Type":"application/json"
   }

  })

  if(res.status === 401){

   alert("Session expired. Please log in again.")
   location.reload()
   return

  }

  if(!res.ok){

   const text = await res.text()
   console.error("Delete failed:",text)
   alert("Delete failed")

   return

  }

  loadRoster()

 }catch(err){

  console.error("Delete request error:",err)

 }

}


/* DRAG SYSTEM */

let currentDeputy = null

function openDeputyModal(deputy){

 currentDeputy = deputy

 document.getElementById("modalName").value = deputy.name || ""
 document.getElementById("modalCallsign").value = deputy.callsign || ""
 document.getElementById("modalRank").textContent = deputy.rank || ""

 document.getElementById("modalJoin").value = deputy.date || ""
 document.getElementById("modalDivision").value = deputy.division || ""
 document.getElementById("modalStrikes").value = deputy.strikes || 0
 document.getElementById("modalWarnings").value = deputy.warnings || ""
 document.getElementById("modalLoa").value = deputy.loa || ""
 document.getElementById("modalPromotion").value = deputy.promotion_date || ""

 document.getElementById("modalActivity").value = deputy.notes || ""

 document.getElementById("deputyModal").style.display="flex"

}

function closeDeputyModal(){

 document.getElementById("deputyModal").style.display = "none"

}

function enableDrag(deputies){

 const columns=document.querySelectorAll(".column")

 columns.forEach(column=>{

  column.addEventListener("dragover",e=>{
   e.preventDefault()
   column.classList.add("drag-over")
  })

  column.addEventListener("dragleave",()=>{
   column.classList.remove("drag-over")
  })

  column.addEventListener("drop",async e=>{

   e.preventDefault()

   column.classList.remove("drag-over")

   const card=document.querySelector(".dragging")
   if(!card) return

   const id=card.dataset.id
   const deputy=deputies.find(d=>d.id==id)

   const newRank=column.dataset.rank

   if(!newRank) return

   const callsign=getNextCallsign(newRank,deputies)

   if(!callsign){
    alert("No callsigns available for "+newRank)
    return
   }

   await updateDeputy(deputy,newRank,callsign)

  })

 })

}



/* LOAD ROSTER */

async function loadRoster(){

 const res=await safeFetch("/deputies",{credentials:"include"})
 const deputies=await res.json()

 /* SORT BY CALLSIGN */

 deputies.sort((a,b)=>{

  const A=parseInt(a.callsign.replace("C-",""))
  const B=parseInt(b.callsign.replace("C-",""))

  return A-B

 })

 const sections={

  sheriff:document.getElementById("sheriff"),
  chief:document.getElementById("chief"),
  major:document.getElementById("major"),
  captain:document.getElementById("captain"),
  lieutenant:document.getElementById("lieutenant"),
  sergeant:document.getElementById("sergeant"),
  corporal:document.getElementById("corporal"),
  seniordep:document.getElementById("seniordep"),
  deputies:document.getElementById("deputies"),
  probationary:document.getElementById("probationary")

 }

 Object.values(sections).forEach(s=>s.innerHTML="")

 deputies.forEach(d=>{

  const card=document.createElement("div")
  card.className="card"
  card.draggable=true
  card.dataset.id=d.id

  card.innerHTML=`
  <b>${d.callsign}</b><br>
  ${d.name}<br>
  ${d.rank}
  `

  card.onclick = () => openDeputyModal(d)

  card.addEventListener("dragstart",()=>{
   card.classList.add("dragging")
  })

  card.addEventListener("dragend",()=>{
   card.classList.remove("dragging")
  })


  if(loggedIn){

   const promote=document.createElement("button")
   promote.textContent="Promote"
   promote.onclick=(e)=>{e.stopPropagation();promoteDeputy(d)}

   const demote=document.createElement("button")
   demote.textContent="Demote"
   demote.onclick=(e)=>{e.stopPropagation();demoteDeputy(d)}

   const del=document.createElement("button")
   del.textContent="Delete"
   del.onclick=(e)=>{e.stopPropagation();deleteDeputy(d)}

   card.appendChild(document.createElement("br"))
   card.appendChild(promote)
   card.appendChild(demote)
   card.appendChild(del)

  }


  if(d.rank==="Sheriff"||d.rank==="Undersheriff") sections.sheriff.appendChild(card)
  else if(d.rank==="Chief Deputy") sections.chief.appendChild(card)
  else if(d.rank==="Major") sections.major.appendChild(card)
  else if(d.rank==="Captain") sections.captain.appendChild(card)
  else if(d.rank==="Lieutenant") sections.lieutenant.appendChild(card)
  else if(d.rank==="Sergeant") sections.sergeant.appendChild(card)
  else if(d.rank==="Corporal") sections.corporal.appendChild(card)
  else if(d.rank==="Senior Deputy") sections.seniordep.appendChild(card)
  else if(d.rank==="Deputy") sections.deputies.appendChild(card)
  else sections.probationary.appendChild(card)

 })

 enableDrag(deputies)

}



/* START */

window.addEventListener("load",async()=>{

 await checkSession()
 loadRoster()

})








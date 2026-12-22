import { supabaseClient } from "./supabase-client.js";

const COUNTRY_LIST = ["Afghanistan","Albania","Algeria","Andorra","Angola","Antigua and Barbuda","Argentina","Armenia","Australia","Austria","Azerbaijan","Bahamas","Bahrain","Bangladesh","Barbados","Belarus","Belgium","Belize","Benin","Bhutan","Bolivia","Bosnia and Herzegovina","Botswana","Brazil","Brunei Darussalam","Bulgaria","Burkina Faso","Burundi","Cabo Verde","Cambodia","Cameroon","Canada","Central African Republic","Chad","Chile","China","Colombia","Comoros","Congo","Costa Rica","Côte d’Ivoire","Croatia","Cuba","Cyprus","Czechia","Democratic Republic of the Congo","Denmark","Djibouti","Dominica","Dominican Republic","Ecuador","Egypt","El Salvador","Equatorial Guinea","Eritrea","Estonia","Eswatini","Ethiopia","Fiji","Finland","France","Gabon","Gambia","Georgia","Germany","Ghana","Greece","Grenada","Guatemala","Guinea","Guinea-Bissau","Guyana","Haiti","Honduras","Hungary","Iceland","India","Indonesia","Iran","Iraq","Ireland","Israel","Italy","Jamaica","Japan","Jordan","Kazakhstan","Kenya","Kiribati","Kuwait","Kyrgyzstan","Laos","Latvia","Lebanon","Lesotho","Liberia","Libya","Liechtenstein","Lithuania","Luxembourg","Madagascar","Malawi","Malaysia","Maldives","Mali","Malta","Marshall Islands","Mauritania","Mauritius","Mexico","Micronesia","Moldova","Monaco","Mongolia","Montenegro","Morocco","Mozambique","Myanmar","Namibia","Nauru","Nepal","Netherlands","New Zealand","Nicaragua","Niger","Nigeria","North Korea","North Macedonia","Norway","Oman","Pakistan","Palau","Palestine","Panama","Papua New Guinea","Paraguay","Peru","Philippines","Poland","Portugal","Qatar","Romania","Russia","Rwanda","Saint Kitts and Nevis","Saint Lucia","Saint Vincent and the Grenadines","Samoa","San Marino","São Tomé and Príncipe","Saudi Arabia","Senegal","Serbia","Seychelles","Sierra Leone","Singapore","Slovakia","Slovenia","Solomon Islands","Somalia","South Africa","South Korea","South Sudan","Spain","Sri Lanka","Sudan","Suriname","Sweden","Switzerland","Syria","Taiwan","Tajikistan","Tanzania","Thailand","Timor-Leste","Togo","Tonga","Trinidad and Tobago","Tunisia","Türkiye","Turkmenistan","Tuvalu","Uganda","Ukraine","United Arab Emirates","United Kingdom","United States","Uruguay","Uzbekistan","Vanuatu","Vatican City","Venezuela","Vietnam","Yemen","Zambia","Zimbabwe"]; 

const $ = (selector) => document.querySelector(selector);
const form = $("#agreement-form");
const statusBox = $("#agreement-status");
const pads = new Map();
const uploaded = new Map();

document.addEventListener("DOMContentLoaded", async () => {
  bindLogout();
  if (!(await guardAdmin())) return;
  populateCountries();
  installClauseDropdowns();
  initSignaturePads();
  bindForm();
  updateAllocationTotal();
});

async function guardAdmin() {
  const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
  const user = sessionData?.session?.user;
  if (sessionError || !user) { window.location.replace("/admin-login.html"); return false; }
  const { data, error } = await supabaseClient.from("admin_users").select("id,user_id").eq("user_id", user.id).maybeSingle();
  if (error || !data) { await supabaseClient.auth.signOut(); window.location.replace("/admin-login.html"); return false; }
  return true;
}
function bindLogout() {
  document.querySelectorAll("[data-admin-logout]").forEach(button => button.addEventListener("click", async () => {
    await supabaseClient.auth.signOut(); window.location.replace("/admin-login.html");
  }));
}
function populateCountries() {
  const select = $("#governing-country");
  COUNTRY_LIST.forEach(country => { const option = document.createElement("option"); option.value = country; option.textContent = country; select.append(option); });
}
const CLAUSE_FIELDS = {
 profit:"Profit distribution and payment waterfall", revenue:"Revenue share calculation and payment", vesting:"Vesting, milestones and performance", contributions:"Capital, funding and contributions",
 smajDuties:"SMAJ responsibilities and support", partyBDuties:"Party B responsibilities and delivery", authority:"Management authority and reserved decisions", ip:"Intellectual property ownership and licences", confidentiality:"Confidentiality, data and security", special:"Special conditions and additional agreed terms",
 exit:"Termination and exit conditions", exitConsequences:"Consequences of termination and handover", courts:"Courts, venue and jurisdiction", lawNotes:"Governing law and jurisdiction notes",
 scheduleA:"Schedule A — ownership and participation", scheduleB:"Schedule B — contributions and budget", scheduleC:"Schedule C — background intellectual property and licences", scheduleD:"Schedule D — reserved matters and authority", scheduleE:"Schedule E — company records and resolutions"
};
const CLAUSE_OPTIONS = [
 {label:"Balanced standard clause",build:t=>"The parties shall act reasonably and in good faith in relation to "+t.toLowerCase()+". Each party shall perform its agreed obligations, provide information reasonably required by the other party, keep appropriate records and promptly notify the other party of any material issue. Any material change must be agreed in writing by authorised representatives of both parties."},
 {label:"Enhanced protection and controls",build:t=>"The parties shall maintain appropriate controls and records for "+t.toLowerCase()+". No party may materially vary, waive, transfer or commit the other party in relation to this matter without prior written approval from the authorised representative(s) specified in this agreement. Each party shall promptly disclose any conflict, breach, loss or material risk and take reasonable steps to mitigate it. Rights and remedies under this clause are subject to applicable law."},
 {label:"Milestone and performance-based clause",build:t=>"The parties shall implement "+t.toLowerCase()+" against written deliverables, responsible owners and agreed target dates. Progress shall be reviewed at the agreed reporting intervals and supported by reasonable evidence. If a milestone is missed, the responsible party shall provide a corrective action plan within a reasonable period. Any adjustment to scope, timing, cost or allocation must be approved in writing by both parties before it takes effect."},
 {label:"Mutual obligations and cooperation",build:t=>"Each party shall cooperate in good faith on "+t.toLowerCase()+", provide timely information and decisions within its control, and avoid actions that materially obstruct the other party’s performance. Each party remains responsible for its own personnel, costs and legal compliance unless expressly agreed otherwise in writing. The parties shall meet or communicate promptly to resolve operational issues and record material decisions in writing."},
 {label:"Concise short-form clause",build:t=>"The parties shall comply with the agreed arrangements for "+t.toLowerCase()+", maintain accurate supporting records and promptly notify one another of material changes or issues. No amendment is effective unless made in writing and approved by authorised representatives of both parties."}
];
function installClauseDropdowns(){
 Object.entries(CLAUSE_FIELDS).forEach(([name,topic])=>{
  const field=form.elements[name];if(!field||field.dataset.clausePicker==="ready")return;field.dataset.clausePicker="ready";
  const label=field.closest("label");if(!label)return;
  const picker=document.createElement("select");picker.className="agreement-clause-picker";picker.setAttribute("aria-label","Choose a clause for "+topic);
  const first=document.createElement("option");first.value="";first.textContent="Choose a paragraph template (optional)";picker.append(first);
  CLAUSE_OPTIONS.forEach((option,index)=>{const el=document.createElement("option");el.value=String(index);el.textContent=option.label;picker.append(el);});
  const custom=document.createElement("option");custom.value="custom";custom.textContent="Custom — write manually";picker.append(custom);
  const wrap=document.createElement("span");wrap.className="agreement-clause-picker-wrap";wrap.append(picker);label.insertBefore(wrap,field);
  picker.addEventListener("change",()=>{if(picker.value==="custom"){field.value="";field.focus();return;}if(picker.value===""){return;}const choice=CLAUSE_OPTIONS[Number(picker.value)];if(!choice)return;field.value=choice.build(topic);field.dispatchEvent(new Event("input",{bubbles:true}));field.focus();});
 });
}
function syncPartyBDetails(){
 const representative=fieldValue("signerB"),role=fieldValue("titleB");if($("#agreement-scope").value==="internal")return;
 if(representative)form.elements.printB.value=representative;if(role)form.elements.positionB.value=role;
 const partyB=fieldValue("partyB");document.querySelectorAll("[data-party-b-name]").forEach(el=>el.textContent=partyB||"Party B");
 document.querySelectorAll("[data-party-b-representative]").forEach(el=>el.textContent=representative||"Party B representative");
}
function bindPartyBFields(){
 const copy=(source,target)=>{const from=form.elements[source],to=form.elements[target];if(!from||!to)return;from.addEventListener("input",()=>{to.value=from.value;});from.addEventListener("change",()=>{to.value=from.value;});};
 copy("signerB","printB");copy("titleB","positionB");
 ["partyB","signerB","titleB"].forEach(name=>{const field=form.elements[name];if(field){field.addEventListener("input",syncPartyBDetails);field.addEventListener("change",syncPartyBDetails);}});syncPartyBDetails();
}
function bindForm() {
  $("#agreement-scope").addEventListener("change", applyDocumentScope);
  form.elements.venture.addEventListener("input",()=>{if($("#agreement-scope").value==="internal")form.elements.partyB.value=form.elements.venture.value.trim()?"SMAJ Ecosystem — "+form.elements.venture.value.trim():"";});
  bindPartyBFields();
  applyDocumentScope();
  ["#agreement-pdf","#agreement-pdf-bottom"].forEach(selector => $(selector).addEventListener("click", generatePDF));
  ["#agreement-reset","#agreement-reset-bottom"].forEach(selector => $(selector).addEventListener("click", resetForm));
  ["[name=smajShare]","[name=partyBShare]","[name=otherShare]"].forEach(selector => $(selector).addEventListener("input", updateAllocationTotal));
  document.querySelectorAll("[data-clear]").forEach(button => button.addEventListener("click", () => clearSignature(button.dataset.clear)));
  document.querySelectorAll("[data-signature-upload]").forEach(input => input.addEventListener("change", handleSignatureUpload));
}

function localDateValue(){const d=new Date();const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,"0"),day=String(d.getDate()).padStart(2,"0");return y+"-"+m+"-"+day;}
function makeAgreementId(){const d=new Date();const stamp=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("");const time=[String(d.getHours()).padStart(2,"0"),String(d.getMinutes()).padStart(2,"0"),String(d.getSeconds()).padStart(2,"0")].join("");return "SMAJ-AGR-"+stamp+"-"+time;}
function applyDocumentScope(){
 const internal=$("#agreement-scope").value==="internal";
 const set=(name,value)=>{const el=form.elements[name];if(el)el.value=value;};
 const lock=(name,yes)=>{const el=form.elements[name];if(el)el.readOnly=!!yes;};
 if(internal){
  if(!fieldValue("agreementType"))set("agreementType","Project / Venture Share Agreement");
  set("witnessA","Alhaji Ali Mala");
  set("parentEntity","SMAJ ECOSYSTEM LTD");set("partyA","SMAJ ECOSYSTEM LTD");set("signerA","Saleh Mala Ajimi");set("titleA","Founder & CEO");set("printA","Saleh Mala Ajimi");set("positionA","Founder & CEO");
  set("effectiveDate",localDateValue());
  const app=fieldValue("venture");set("partyB",app?"SMAJ Ecosystem — "+app:"");
  lock("parentEntity",true);lock("partyA",true);lock("signerA",true);lock("titleA",true);lock("printA",true);lock("positionA",true);lock("effectiveDate",true);
  form.elements.partyB.placeholder="Automatically follows the application / project name";
 }else{
  ["parentEntity","partyA","signerA","titleA","printA","positionA","partyB","signerB","titleB","effectiveDate","witnessA"].forEach(n=>set(n,""));
  form.elements.agreementType.value="";
  ["parentEntity","partyA","signerA","titleA","printA","positionA","effectiveDate"].forEach(n=>lock(n,false));
  form.elements.parentEntity.placeholder="Enter the actual legal entity";form.elements.partyA.placeholder="Partner / issuing legal entity";form.elements.partyB.placeholder="Partner or counterparty legal name";
  syncPartyBDetails();
 }
}
function updateAllocationTotal() {
  const values = ["smajShare","partyBShare","otherShare"].map(name => Number(form.elements[name].value) || 0);
  form.elements.totalShare.value = values.reduce((a,b)=>a+b,0).toFixed(2);
  form.elements.totalShare.classList.toggle("allocation-invalid", values.reduce((a,b)=>a+b,0)>100);
}
function initSignaturePads() {
  ["signature-a","signature-b","signature-wa","signature-wb"].forEach(id => {
    const canvas = document.getElementById(id);
    const ctx = canvas.getContext("2d");
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const saved = canvas.toDataURL("image/png");
      canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio);
      ctx.setTransform(ratio,0,0,ratio,0,0); ctx.lineWidth=2.1; ctx.lineCap="round"; ctx.lineJoin="round"; ctx.strokeStyle="#101827";
      if (pads.has(id) && pads.get(id).drawn) { const img=new Image(); img.onload=()=>ctx.drawImage(img,0,0,rect.width,rect.height); img.src=saved; }
    };
    resize();
    const point = e => { const r=canvas.getBoundingClientRect(); return {x:e.clientX-r.left,y:e.clientY-r.top}; };
    let drawing=false, drawn=false;
    canvas.addEventListener("pointerdown", e=>{drawing=true; drawn=true; canvas.setPointerCapture(e.pointerId); const p=point(e); ctx.beginPath();ctx.moveTo(p.x,p.y); e.preventDefault();});
    canvas.addEventListener("pointermove", e=>{if(!drawing)return;const p=point(e);ctx.lineTo(p.x,p.y);ctx.stroke();e.preventDefault();});
    const end=()=>{drawing=false; if(drawn) canvas.parentElement.querySelector("span").style.display="none"; pads.set(id,{canvas,drawn});};
    canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
    pads.set(id,{canvas,drawn:false});
    if ("ResizeObserver" in window) new ResizeObserver(()=>{if(!pads.get(id).drawn)resize();}).observe(canvas.parentElement);
  });
}
function clearSignature(id) {
  const canvas=document.getElementById(id),ctx=canvas.getContext("2d"),ratio=Math.max(window.devicePixelRatio||1,1);
  ctx.clearRect(0,0,canvas.width,canvas.height);pads.set(id,{canvas,drawn:false});uploaded.delete(id);
  const span=canvas.parentElement.querySelector("span");if(span)span.style.display="block";
  const input=document.querySelector('[data-signature-upload="'+id+'"]');if(input)input.value="";
}
async function handleSignatureUpload(event) {
  const file=event.target.files?.[0];if(!file)return;
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>5*1024*1024){event.target.value="";setStatus("Signature image must be PNG, JPG or WebP and under 5 MB.","error");return;}
  const id=event.target.dataset.signatureUpload;
  const data=await fileToDataURL(file);uploaded.set(id,data);pads.set(id,{canvas:document.getElementById(id),drawn:false});
  const canvas=document.getElementById(id),ctx=canvas.getContext("2d"),img=new Image();
  img.onload=()=>{const r=canvas.getBoundingClientRect(),ratio=Math.max(window.devicePixelRatio||1,1);ctx.clearRect(0,0,canvas.width,canvas.height);const scale=Math.min(r.width/img.width,r.height/img.height);const w=img.width*scale,h=img.height*scale;ctx.drawImage(img,(r.width-w)/2,(r.height-h)/2,w,h);canvas.parentElement.querySelector("span").style.display="none";};
  img.src=data;
}
function fileToDataURL(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});}
function signatureData(id) {
  if(uploaded.has(id)) return uploaded.get(id);
  const entry=pads.get(id);if(!entry?.drawn)return null;
  return entry.canvas.toDataURL("image/png");
}
function fieldValue(name){const el=form.elements[name];return el ? String(el.value||"").trim() : "";}
function collectData(){
  const data={};new FormData(form).forEach((value,key)=>{if(typeof value==="string")data[key]=value.trim();});
  data.signatures={a:signatureData("signature-a"),b:signatureData("signature-b"),wa:signatureData("signature-wa"),wb:signatureData("signature-wb")};
  return data;
}
function setStatus(message,type="info"){statusBox.textContent=message;statusBox.dataset.type=type;}
function resetForm(){
  if(!confirm("Clear all agreement fields and signatures?"))return;
  form.reset();document.querySelectorAll(".agreement-clause-picker").forEach(select=>select.value="");["signature-a","signature-b","signature-wa","signature-wb"].forEach(clearSignature);updateAllocationTotal();applyDocumentScope();syncPartyBDetails();setStatus("Form reset. Choose internal or external partner and enter the application / project name.");
}
async function generatePDF(){
  if(!form.reportValidity())return;
  if(!window.jspdf?.jsPDF){setStatus("The local PDF generator is unavailable. Reload the page; if the error remains, contact the administrator.","error");return;}
  const data=collectData();
  const generatedAt=new Date();
  data.agreementId=makeAgreementId();data.generatedAt=generatedAt.toLocaleString(undefined,{dateStyle:"long",timeStyle:"short"});
  if(data.documentScope==="partner"){data.printB=data.signerB||data.printB;data.positionB=data.titleB||data.positionB;}
  if(data.documentScope==="internal"){data.witnessA="Alhaji Ali Mala";data.parentEntity="SMAJ ECOSYSTEM LTD";data.partyA="SMAJ ECOSYSTEM LTD";data.signerA="Saleh Mala Ajimi";data.titleA="Founder & CEO";data.printA="Saleh Mala Ajimi";data.positionA="Founder & CEO";data.effectiveDate=data.effectiveDate||localDateValue();data.partyB="SMAJ Ecosystem — "+data.venture;}
  ["dateA","dateB","dateWA","dateWB"].forEach((name,index)=>{const sig=[data.signatures.a,data.signatures.b,data.signatures.wa,data.signatures.wb][index];if(sig&&!data[name])data[name]=localDateValue();});
  const total=Number(data.smajShare||0)+Number(data.partyBShare||0)+Number(data.otherShare||0);
  if(total>100.0001){setStatus("Ownership allocation exceeds 100%. Correct the percentages before exporting.","error");return;}
  const button=$("#agreement-pdf");button.disabled=true;setStatus("Preparing your branded agreement PDF…");
  try {
    const {jsPDF}=window.jspdf;const pdf=new jsPDF({orientation:"portrait",unit:"mm",format:"a4"});
    const pageW=210,pageH=297,margin=17,contentW=pageW-margin*2;
    const navy=[16,24,39],red=[225,29,46],teal=[20,184,166],ink=[31,41,55],muted=[102,112,133],pale=[246,247,249];
    let page=0,y=0,logoData=null,watermarkData=null;
    const text=(value)=>String(value??"").trim()||"—";
    const addHeader=(section,title,subtitle="")=>{
      if(page>0)pdf.addPage();page++;
      if(watermarkData){pdf.addImage(watermarkData,"PNG",pageW/2-43,pageH/2-43,86,86,undefined,"FAST");}
      pdf.setFillColor(...navy);pdf.rect(0,0,pageW,26,"F");
      pdf.setTextColor(255,255,255);pdf.setFont("helvetica","bold");pdf.setFontSize(10);pdf.text("SMAJ ECOSYSTEM",margin,11);
      pdf.setFont("helvetica","normal");pdf.setFontSize(7);pdf.setTextColor(225,225,235);pdf.text("CONNECT  •  EMPOWER  •  GROW",pageW-margin,11,{align:"right"});
      pdf.setFillColor(...red);pdf.roundedRect(margin,17,28,4,1.5,1.5,"F");pdf.setFontSize(6);pdf.setFont("helvetica","bold");pdf.setTextColor(255,255,255);pdf.text(section.toUpperCase(),margin+2,19.8);
      pdf.setTextColor(...navy);pdf.setFontSize(17);pdf.setFont("helvetica","bold");pdf.text(title,margin,39);
      if(subtitle){pdf.setTextColor(...muted);pdf.setFontSize(8);pdf.setFont("helvetica","normal");pdf.text(subtitle,margin,45);}
      y=55;
    };
    const footer=()=>{pdf.setDrawColor(225,29,46);pdf.setLineWidth(.35);pdf.line(margin,pageH-15,pageW-margin,pageH-15);pdf.setFont("helvetica","normal");pdf.setFontSize(6.5);pdf.setTextColor(...muted);pdf.text(data.agreementId||"SMAJ AGREEMENT",margin,pageH-10);pdf.text("CONFIDENTIAL • "+text(data.venture).toUpperCase()+" • REVIEW BEFORE EXECUTION",pageW/2,pageH-10,{align:"center"});pdf.text("PAGE "+pdf.internal.getCurrentPageInfo().pageNumber,pageW-margin,pageH-10,{align:"right"});};
    const ensure=(height)=>{if(y+height>pageH-23){footer();addHeader("Continuation","Agreement details");}};
    const heading=(label)=>{ensure(13);pdf.setFont("helvetica","bold");pdf.setFontSize(9);pdf.setTextColor(...red);pdf.text(label.toUpperCase(),margin,y);y+=6;};
    const line=(label,value)=>{const v=text(value);pdf.setFont("helvetica","bold");pdf.setFontSize(7.5);pdf.setTextColor(...muted);const lab=label+": ";const labW=pdf.getTextWidth(lab);const lines=pdf.splitTextToSize(v,contentW-labW-2);const h=Math.max(5,lines.length*4);ensure(h+2);pdf.setFont("helvetica","bold");pdf.setTextColor(...ink);pdf.text(lab,margin,y);pdf.setFont("helvetica","normal");pdf.text(lines,margin+labW,y);y+=h+2;};
    const paragraph=(label,value)=>{const v=text(value);pdf.setFont("helvetica","normal");pdf.setFontSize(8);const lines=pdf.splitTextToSize(v,contentW);const h=6+lines.length*4;ensure(h+2);pdf.setFont("helvetica","bold");pdf.setFontSize(8);pdf.setTextColor(...ink);pdf.text(label,margin,y);y+=4;pdf.setFont("helvetica","normal");pdf.setTextColor(...ink);pdf.text(lines,margin,y);y+=lines.length*4+4;};
    // Cover
    pdf.setFillColor(...navy);pdf.rect(0,0,pageW,pageH,"F");pdf.setFillColor(...red);pdf.circle(192,26,36,"F");pdf.setFillColor(35,47,67);pdf.circle(192,26,26,"F");
    try{const logo=await loadImage("/assets/images/smaj-logo-512.png");logoData=await imageToPngData(logo);watermarkData=await imageToPngData(logo,0.055);pdf.addImage(logoData,"PNG",margin,23,28,28,undefined,"FAST");}catch(e){pdf.setTextColor(255,255,255);pdf.setFont("helvetica","bold");pdf.setFontSize(13);pdf.text("SMAJ ECOSYSTEM",margin,35);}
    pdf.setTextColor(255,255,255);pdf.setFont("helvetica","normal");pdf.setFontSize(8);pdf.text("CONNECT  •  EMPOWER  •  GROW",margin,57);
    pdf.setFillColor(...teal);pdf.rect(margin,73,24,1.4,"F");
    pdf.setFont("helvetica","bold");pdf.setFontSize(23);const docTitle=text(data.agreementType).toUpperCase();const titleLines=pdf.splitTextToSize(docTitle,contentW);pdf.text(titleLines,margin,100);
    pdf.setFont("helvetica","normal");pdf.setFontSize(13);pdf.setTextColor(220,228,238);pdf.text(text(data.venture),margin,122);
    pdf.setFontSize(9);pdf.setTextColor(255,255,255);pdf.text(text(data.agreementType).toUpperCase(),margin,145);
    pdf.setFillColor(35,53,76);pdf.roundedRect(margin,177,contentW,63,4,4,"F");
    pdf.setFont("helvetica","bold");pdf.setFontSize(7);pdf.setTextColor(180,197,217);pdf.text("DOCUMENT REFERENCE",margin+8,191);
    pdf.setFontSize(13);pdf.setTextColor(255,255,255);pdf.text(text(data.agreementId),margin+8,200);
    pdf.setFontSize(7);pdf.setTextColor(180,197,217);pdf.text("ISSUING ENTITY",margin+8,216);pdf.text("DOCUMENT GENERATED",margin+93,216);
    pdf.setFont("helvetica","normal");pdf.setFontSize(9);pdf.setTextColor(255,255,255);pdf.text(text(data.parentEntity),margin+8,224);pdf.text(text(data.generatedAt),margin+93,224);
    pdf.setFontSize(7);pdf.setTextColor(220,228,238);pdf.text("CONFIDENTIAL CORPORATE DOCUMENT • "+text(data.venture).toUpperCase(),margin,269);
    pdf.text("This PDF reflects information entered by the parties. Obtain legal review before signing.",margin,275);
    footer();
    pdf.addPage();

    addHeader("01 / Parties","Parties & venture structure","Agreement identity, legal parties and the form of participation");
    heading("Agreement particulars");line("Agreement ID",data.agreementId);line("Agreement type",data.agreementType);line("Status",data.status);line("Effective date",data.effectiveDate);line("Term",data.term);line("Parent entity",data.parentEntity);line("Venture / project",data.venture);line("Venture legal entity",data.ventureEntity);
    heading("The parties");line("Party A",data.partyA);line("Party A signatory",data.signerA);line("Party A title",data.titleA);line("Party B",data.partyB);line("Party B representative",data.signerB);line("Party B title",data.titleB);
    heading("Ownership structure");line("Model",data.ownershipModel);line("Nature of interest",data.interestType);
    paragraph("Legal distinction","Project-level participation does not itself issue or transfer shares in a registered company. Any registered share issue or transfer must identify the issuer, class, number of shares, consideration, approvals, statutory register entries and filings.");

    addHeader("02 / Allocation","Share & financial allocation","Percentages and commercial arrangements recorded by the parties");
    heading("Allocation");line("SMAJ allocation",data.smajShare+"%");line("Party B allocation",data.partyBShare+"%");line("Other / reserve",data.otherShare+"%");line("Total allocation",total.toFixed(2)+"%");
    paragraph("Profit distribution",data.profit);paragraph("Revenue share",data.revenue);paragraph("Vesting / milestones",data.vesting);paragraph("Capital, funding & contributions",data.contributions);

    addHeader("03 / Governance","Responsibilities, control & IP","Operational duties, reserved matters and intellectual property");
    paragraph("SMAJ responsibilities",data.smajDuties);paragraph("Party B / leadership responsibilities",data.partyBDuties);paragraph("Management & decision-making authority",data.authority);paragraph("Intellectual property ownership",data.ip);paragraph("Confidentiality, data & security",data.confidentiality);paragraph("Special conditions",data.special);

    addHeader("04 / Legal terms","Term, exit & jurisdiction","Duration, termination, governing law and dispute resolution");
    heading("Duration and exit");line("Agreement term",data.term);line("Notice period",data.notice);line("Breach remedy period",data.cure);paragraph("Termination & exit conditions",data.exit);paragraph("Consequences of termination",data.exitConsequences);
    heading("Governing law & jurisdiction");line("Governing country",data.governingCountry);line("State / province / emirate",data.region);paragraph("Courts / jurisdiction",data.courts);line("Dispute resolution",data.dispute);line("Arbitration seat / rules",data.arbitration);paragraph("Additional jurisdiction notes",data.lawNotes);

    addHeader("05 / Schedules","Schedules & attachments","Schedules identified as forming part of this agreement");
    paragraph("Schedule A — ownership / participation",data.scheduleA);paragraph("Schedule B — contributions / budget",data.scheduleB);paragraph("Schedule C — background IP / licences",data.scheduleC);paragraph("Schedule D — reserved matters / authority",data.scheduleD);paragraph("Schedule E — company records / resolutions",data.scheduleE);
    paragraph("Incorporation","The schedules and attachments identified above form part of the agreement only when attached, completed and accepted by all parties.");

    addHeader("06 / Execution","Signatures & execution","The signatories should execute the final reviewed version in accordance with applicable law");
    paragraph("Execution statement","Each signatory confirms that they are authorised to sign for the party identified, have reviewed the final agreement and intend to be bound by the executed version.");
    const signatureBlock=async(label,name,role,date,id)=>{
      ensure(43);pdf.setFillColor(...pale);pdf.roundedRect(margin,y,contentW,37,2,2,"F");pdf.setFont("helvetica","bold");pdf.setFontSize(8);pdf.setTextColor(...navy);pdf.text(label,margin+4,y+6);
      pdf.setFont("helvetica","normal");pdf.setFontSize(7);pdf.setTextColor(...ink);pdf.text("Name: "+text(name),margin+4,y+12);pdf.text("Position: "+text(role),margin+4,y+17);pdf.text("Date: "+text(date),margin+4,y+22);
      const sig=data.signatures[id];if(sig){try{pdf.addImage(sig,"PNG",margin+contentW-53,y+3,47,18,undefined,"FAST");}catch(e){pdf.addImage(sig,"JPEG",margin+contentW-53,y+3,47,18,undefined,"FAST");}}
      pdf.setDrawColor(130,143,160);pdf.line(margin+4,y+30,margin+contentW-4,y+30);pdf.setFontSize(6);pdf.setTextColor(...muted);pdf.text("SIGNATURE",margin+4,y+34);y+=42;
    };
    await signatureBlock("PARTY A — SMAJ ECOSYSTEM LTD",data.printA,data.positionA,data.dateA,"a");
    await signatureBlock("PARTY B — "+text(data.partyB).toUpperCase(),data.printB,data.positionB,data.dateB,"b");
    await signatureBlock("WITNESS — PARTY A",data.witnessA,"Witness",data.dateWA,"wa");
    await signatureBlock("WITNESS — PARTY B",data.witnessB,"Witness",data.dateWB,"wb");
    paragraph("Execution reminder","Signature images inserted into this PDF are visual signature marks only. This tool does not verify identity, authority, witness eligibility, signing intent or electronic-signature compliance.");
    for(let i=1;i<=pdf.getNumberOfPages();i++){pdf.setPage(i);if(i>1)footer();}
    const safe=(v)=>String(v||"").normalize("NFKD").replace(/[^a-z0-9]+/gi,"-").replace(/^-|-$/g,"");const filename=[safe(data.venture),safe(data.agreementType),"SMAJ"].filter(Boolean).join("-")+".pdf";
    pdf.save(filename);setStatus("PDF downloaded. Review all entries and attachments with qualified counsel before execution.","success");
  } catch(error){console.error("Agreement PDF generation failed",error);setStatus("PDF generation failed: "+(error?.message||"Unexpected error")+". Please reload and try again.","error");}
  finally{button.disabled=false;}
}
function loadImage(src){return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src;});}
function imageToPngData(img,opacity=1){const canvas=document.createElement("canvas");canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;const ctx=canvas.getContext("2d");ctx.globalAlpha=opacity;ctx.drawImage(img,0,0);return canvas.toDataURL("image/png");}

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
 companyShares:"Company share allocation", projectAllocation:"Project-level allocation", profit:"Profit distribution", revenue:"Revenue share", vesting:"Vesting and milestones", contributions:"Capital, funding and contributions",
 smajDuties:"SMAJ responsibilities", partyBDuties:"Party B responsibilities and deliverables", authority:"Governance and decision-making authority", ip:"Intellectual property ownership and licences", confidentiality:"Confidentiality, data and security", special:"Special conditions",
 exit:"Termination and exit conditions", exitConsequences:"Exit consequences and handover", courts:"Court jurisdiction and venue", lawNotes:"Governing law notes",
 scheduleA:"Schedule A — ownership and participation", scheduleB:"Schedule B — contributions and budget", scheduleC:"Schedule C — background IP and licences", scheduleD:"Schedule D — reserved matters and authority", scheduleE:"Schedule E — company records and resolutions"
};
const PARTICIPANT_PROFILES = {
 investor:{label:"Investor",focus:"capital deployed, investment protections, information rights and agreed financial return; no employment or management rights unless expressly granted"},
 cofounder:{label:"Co-Founder",focus:"founder-level product and company-building duties, long-term commitment, vesting, governance and founder departure arrangements"},
 developer:{label:"Developer",focus:"technical deliverables, code quality, documentation, security, milestones and assignment or licensing of project work"},
 partner:{label:"Strategic Partner",focus:"the agreed commercial collaboration, reciprocal resources, referrals, service levels and boundaries between independent businesses"},
 advisor:{label:"Advisor",focus:"defined advisory services, time commitment, recommendations, conflicts and separately agreed compensation"},
 employee:{label:"Employee",focus:"the defined role, supervision, employment compensation, workplace obligations and mandatory employment protections"}
};
const CLAUSE_TEMPLATES = {
 companyShares:[
  "This clause applies only if a named incorporated company is issuing or transferring shares. It shall identify the exact legal issuer, jurisdiction, registration number, share class, number of shares and the person subscribing for or receiving them.",
  "The parties shall state the subscription price or transfer consideration, payment date, valuation basis and resulting ownership percentage, including whether the percentage is calculated on an issued-share or fully diluted basis.",
  "The rights attached to the shares, including voting, dividends, information, transfer restrictions, pre-emption, tag-along, drag-along and class rights, shall be set out in the company's constitutional documents and applicable shareholders' agreement.",
  "Any issue or transfer is conditional on required board and shareholder approvals, compliance with pre-emption rights, execution of subscription or transfer documents, payment of consideration and updating statutory registers and filings.",
  "A project allocation, revenue share or profit distribution is not a company share. No company ownership arises unless the issuer validly issues or transfers shares and completes all required legal and corporate steps."
 ],
 projectAllocation:[
  "This clause records contractual participation in the named project or venture and does not, by itself, issue shares in SMAJ ECOSYSTEM LTD or any other incorporated company.",
  "The parties shall identify the project, allocation pool, each participant's percentage and the exact benefit to which the percentage applies, such as project governance, defined proceeds or another contractual entitlement.",
  "The allocation table shall identify any reserve pool, unallocated portion, future contributor pool, vesting conditions and the method for approving changes. All percentages and their calculation basis must be stated clearly.",
  "Project allocation does not automatically confer shareholder voting rights, rights over parent-company assets, dividends from another legal entity or authority to bind SMAJ or the venture.",
  "Any transfer, dilution, forfeiture, buyback, departure treatment or change to the project allocation shall follow the written terms in this agreement and its schedules, subject to applicable law."
 ],
 profit:[
  "The parties shall calculate distributable profit from FAMIPAY or the named venture's recognised income for the relevant accounting period, less legitimate, documented and properly attributable operating costs. Revenue, accounting profit, cash available and distributable profit are not interchangeable.",
  "Before any distribution, the venture shall account for payment-provider and banking charges, refunds, chargebacks, taxes, payroll and contractor costs, hosting, licences, customer support, compliance, marketing and other approved operating expenses. Related-party payments and exceptional expenses must be recorded and treated consistently.",
  "The distributable balance shall be allocated only using the profit percentages expressly entered in this agreement or its signed schedule. Those percentages must total 100% of the amount designated for distribution; they do not, by themselves, create company shares, voting rights or ownership of the parent company.",
  "The authorised management body may retain a reasonable reserve for working capital, regulatory obligations, product development, disputes, contingencies and planned expansion. The reserve policy, target and any release of excess reserves shall be recorded and must not be used to disguise or indefinitely defer an otherwise approved distribution.",
  "Accounts shall be prepared for each distribution period and made available to the parties with a statement of the calculation. Subject to solvency, law, approval and available cash, approved distributions shall be paid on the agreed timetable; no distribution is promised for a period with no distributable profit."
 ],
 revenue:[
  "Revenue share is a contractual payment calculated on the precisely defined revenue base stated in this agreement. The parties must select gross receipts or a clearly defined net-revenue measure and identify which FAMIPAY products, services, territories, channels and customer transactions are included.",
  "The revenue base shall identify the treatment of VAT or similar taxes, refunds, reversals, chargebacks, discounts, promotional credits, payment-provider fees, foreign-exchange adjustments and amounts collected for third parties. No deduction may be made unless this agreement expressly permits it.",
  "The agreed revenue-share rate for each recipient shall be recorded separately, together with the start date, eligible revenue streams, currency and any cap or minimum. A revenue-share entitlement is not a company share, dividend, partnership interest or right to control the venture unless separate signed documents expressly provide otherwise.",
  "The venture shall produce a periodic statement showing eligible transactions, excluded amounts, adjustments, the calculation and the resulting payment. The statement shall be delivered monthly, with reasonable supporting records and a process for raising calculation questions within the agreed review period.",
  "Undisputed amounts shall be paid within the agreed number of business days after the reporting period and reconciliation. The agreement shall state when the entitlement ends, how post-termination receipts are treated, how overpayments are corrected and how a material calculation dispute is resolved."
 ],
 vesting:[
  "The agreement shall state exactly which interest is subject to vesting: issued company shares, options, contractual project participation or another defined right. Vesting does not issue shares automatically; any company equity remains subject to the issuer's constitutional documents, approvals, instrument terms and statutory records.",
  "The vesting commencement date, total vesting period, cliff (if any), instalment frequency and percentage or number earned at each stage shall be recorded in Schedule A. No date, percentage or milestone shall be inferred where the parties have not agreed it.",
  "Where vesting depends on milestones, each milestone shall describe an objective deliverable, acceptance criteria, responsible person, due date and evidence required. A reviewer must communicate acceptance or specific reasons for rejection within the agreed review period.",
  "If a milestone is delayed, incomplete or disputed, the parties shall follow the agreed cure, extension and review process. Any change to scope, resources, deadlines or vesting must be documented in writing; informal discussions do not amend the vesting schedule.",
  "On resignation, termination, incapacity or other departure, vested and unvested interests shall be treated under the express leaver provisions and applicable law. The agreement must distinguish cancellation of unvested rights from any lawful transfer, buyback or treatment of already-issued shares."
 ],
 contributions:[
  "Each party's contribution shall be itemised in Schedule B, identifying whether it is cash, equipment, services, staff time, technology, licences, facilities, customer access or another resource. Each item shall include its provider, description, agreed value where relevant and delivery date.",
  "Cash contributions shall state amount, currency, due date, recipient account and whether the payment is equity subscription, loan, reimbursable expense or non-refundable project funding. These categories have different legal and accounting consequences and must not be treated as interchangeable.",
  "Non-cash contributions shall state the scope, condition, ownership, permitted use and any valuation method. A promise to provide services or introductions is not automatically a cash investment or a transfer of intellectual property.",
  "The parties shall agree whether further funding is optional, required pro rata, subject to a separate approval or available from third parties. No party is obliged to provide additional capital, guarantee debts or fund cost overruns unless it expressly accepts that obligation in writing.",
  "Contributions shall be evidenced by receipts, transfer records, delivery notes, timesheets or acceptance records as appropriate. Any shortfall, late delivery, expense reimbursement or change in contribution value shall be handled through the agreed written change-control process."
 ],
 smajDuties:[
  "SMAJ ECOSYSTEM LTD shall provide the parent-company support expressly listed in this agreement and shall not be treated as guaranteeing every operational, financial or regulatory outcome of the venture.",
  "SMAJ's responsibilities may include ecosystem strategy, brand permissions, agreed oversight, introductions, access to approved shared services and coordination of parent-level approvals. Each service, resource and service level shall be described rather than assumed.",
  "SMAJ shall appoint an authorised contact for notices, approvals and escalation. That contact may coordinate decisions but may not amend ownership, financial rights or reserved matters without the required corporate authority.",
  "SMAJ shall communicate material decisions and known risks that directly affect its agreed obligations, while protecting confidential information and the interests of other ventures and stakeholders.",
  "SMAJ's duties are limited to the scope, resources and timelines expressly accepted. Any additional staffing, funding, guarantees, regulatory sponsorship or operational commitment requires a separate written approval."
 ],
 partyBDuties:[
  "Party B shall perform the specific role and deliverables stated in this agreement and its schedules, using reasonable skill, care and professional standards appropriate to that role.",
  "Party B shall provide the agreed outputs, milestones, documentation and handover materials by the stated dates. Deliverables shall be assessed against written acceptance criteria, not an undefined expectation of general contribution.",
  "Party B shall keep accurate progress, expense, access and work records relevant to the engagement and provide reports at the agreed frequency. Material delays, dependencies, security incidents or conflicts shall be raised promptly.",
  "Party B shall comply with applicable law, approved policies, confidentiality requirements, data-security controls and reasonable instructions within the scope of the engagement. Party B shall not make commitments on behalf of SMAJ or the venture without written authority.",
  "If Party B cannot perform an obligation, the parties shall use the agreed notice and remedy process. Changes to role, scope, deadlines, compensation or allocation require written approval and shall not be assumed from additional work alone."
 ],
 authority:[
  "The parties shall identify who is responsible for routine operational decisions, financial approvals, hiring, vendor selection, product releases, customer commitments and external communications. Authority must be delegated expressly and within documented limits.",
  "Reserved matters shall require prior written approval from the person, board or shareholders legally authorised to approve them. Examples may include issuing or transferring shares, borrowing, guarantees, material contracts, sale of assets, related-party transactions and changes to the venture's core business.",
  "Project managers and contributors may act only within their assigned authority and approved budgets. No person may bind SMAJ ECOSYSTEM LTD, another group company or a separate venture merely by using its name or participating in project discussions.",
  "The parties shall maintain decision records, approval evidence, meeting notes and a current delegation matrix. Conflicts of interest shall be disclosed before the affected decision is made and handled under the agreed approval process.",
  "This agreement does not override mandatory company law, constitutional documents, board powers, shareholder rights or regulatory requirements. Where formal corporate approval is required, the parties shall obtain it separately and retain the relevant resolution or record."
 ],
 ip:[
  "Each party shall identify its pre-existing intellectual property in Schedule C, including source code, libraries, designs, trademarks, documentation, inventions, data, domain names and third-party materials. Ownership remains with the existing owner unless a separate written assignment says otherwise.",
  "The agreement shall specify ownership of new work created specifically for the venture, including code, architecture, interfaces, designs, content, documentation, inventions and improvements. Any assignment must identify the rights, territory, duration, consideration and formalities required by applicable law.",
  "Where ownership is not transferred, the owner shall grant only the licence needed for the agreed project purpose, stating whether it is exclusive, transferable, sublicensable, royalty-free, limited by territory or time, and what happens when the agreement ends.",
  "Each contributor shall disclose third-party and open-source components and comply with their licence terms. No party shall introduce material that it does not have the right to use, or grant rights that conflict with an existing employer, client, funder or other rights holder.",
  "The parties shall keep provenance and contribution records, cooperate with reasonable protection and registration steps, and notify one another of suspected infringement. On exit, access, continued use, transition assistance and any surviving licence shall follow the express IP schedule."
 ],
 confidentiality:[
  "Confidential information includes non-public commercial plans, financial information, source code, credentials, security designs, product roadmaps, customer and user information, supplier terms and information marked or reasonably understood to be confidential.",
  "A receiving party shall use confidential information only to perform this agreement, restrict access to personnel who need it and are bound by appropriate duties, and protect it using safeguards proportionate to its sensitivity.",
  "Confidentiality does not apply to information that the receiving party can demonstrate is public without breach, already lawfully known, independently developed without use of the confidential information or lawfully received from a third party without restriction.",
  "Personal data shall be handled only for authorised purposes and in accordance with applicable data-protection law, documented instructions, retention limits and security requirements. A suspected breach or unauthorised access shall be reported promptly through the agreed incident channel.",
  "On request or termination, confidential materials shall be returned or securely deleted where lawful, subject to legitimate archival and legal-retention requirements. Confidentiality obligations shall continue for the stated survival period or, for trade secrets, while they remain protected as such by law."
 ],
 special:[
  "This clause shall contain only additional terms that are specific to the transaction and do not duplicate or contradict another clause. Each special condition shall identify the obligation, responsible party, trigger, deadline and consequence.",
  "Any exclusivity, territory restriction, non-solicitation, service-level commitment, minimum performance target or commercial restriction must be stated narrowly, with its scope, duration and applicable exceptions.",
  "Any condition precedent shall identify the event or approval that must occur before the relevant obligation becomes effective, the party responsible for satisfying it and the deadline or waiver process.",
  "Special conditions shall not create an unapproved company share issue, personal guarantee, debt assumption, regulatory representation or transfer of intellectual property. Those matters require express terms and any separate legal approvals.",
  "If a special condition conflicts with the main agreement, the parties shall state which provision prevails and why. No handwritten or informal change shall be effective unless properly approved and recorded by the parties."
 ],
 exit:[
  "The agreement shall state its commencement date, fixed term or continuing duration and any renewal mechanism. A renewal shall identify whether it is automatic or requires written agreement and how notice of non-renewal must be given.",
  "A party may terminate only on the grounds and by the procedure stated here, which may include mutual written agreement, material breach not remedied within the cure period, insolvency events where lawful, or another expressly agreed trigger.",
  "A party seeking termination for breach shall give written notice describing the breach and the reasonable remedy required, except where immediate action is permitted by law or necessary to address serious security, fraud or safety risks.",
  "Any voluntary exit right shall state the required notice, transition duties, treatment of ongoing work, customer obligations and any permitted transfer or buyout process. A party has no automatic right to force a purchase of its interest unless the agreement or law provides one.",
  "Termination shall not remove accrued payment obligations, valid confidentiality duties, intellectual-property provisions, dispute procedures or other clauses intended to survive. Mandatory statutory rights and remedies remain unaffected."
 ],
 exitConsequences:[
  "On expiry or termination, the parties shall prepare a closing statement of unpaid invoices, approved expenses, revenue-share amounts, distributable profits already declared and other accrued obligations. Contingent or disputed amounts shall be identified separately.",
  "Each party shall return or securely delete the other party's property, records, confidential materials and credentials, subject to lawful retention. System access shall be revoked or transferred through a documented and secure handover.",
  "The outgoing party shall deliver completed and in-progress work, current documentation, relevant source code and project records to the extent required by the agreed scope and applicable intellectual-property rights.",
  "Vested shares, options, contractual participation and unvested awards shall each be handled under their own governing terms. No clause shall silently confiscate issued shares or override mandatory employment, company or insolvency law.",
  "The parties shall cooperate on reasonable customer, supplier, regulatory and operational transition tasks for the agreed period and cost. Continuing licences, support, confidentiality, data deletion and dispute obligations shall be expressly identified."
 ],
 courts:[
  "The parties shall identify the courts with subject-matter and territorial competence to hear disputes arising from this agreement, taking account of the legal identity and place of incorporation of each party.",
  "The selected venue shall be stated precisely, including country and, where relevant, state, province, emirate or city. A general country selection alone may not identify the competent court.",
  "The parties shall state whether the chosen court jurisdiction is exclusive or non-exclusive, subject always to mandatory jurisdiction rules and the rights of regulators, consumers, employees or other protected persons.",
  "Nothing in this clause prevents an application for urgent interim or protective relief in a court that has lawful authority to grant it, where such relief is necessary to protect assets, confidential information or intellectual property.",
  "The final clause must be checked by counsel in the selected jurisdiction for enforceability, service-of-process requirements, mandatory local rules and consistency with any arbitration agreement."
 ],
 lawNotes:[
  "The governing-law provision shall name the legal system whose substantive law is intended to govern interpretation and contractual obligations, subject to its conflict-of-law rules and mandatory provisions.",
  "The selected law must be appropriate to the parties, the issuing entity, the place of performance and any regulated activity. The parties shall not assume that SMAJ's operating location automatically determines the governing law.",
  "Mandatory rules concerning companies, employment, tax, data protection, payment services, consumers, intellectual property and insolvency may apply despite a contractual choice of law.",
  "Where the venture operates across borders, the parties shall identify any local registrations, licences, consumer rules, tax obligations and data-transfer restrictions requiring separate compliance advice.",
  "Before execution, qualified counsel familiar with the chosen jurisdiction shall confirm the governing-law wording, corporate approvals, mandatory protections and consistency between this agreement and related documents."
 ],
 scheduleA:[
  "This schedule shall identify the precise interest being recorded: company shares, options, contractual project participation or another defined right. It shall name the legal issuer or project and must not combine legally different instruments in one percentage table.",
  "For company equity, record the issuer's full registered name, share class, number of shares, nominal value, consideration, resulting percentage on the stated capitalisation basis and any shareholder rights.",
  "For project participation, record the project, allocation pool, each participant's percentage, calculation basis, scope of entitlement and whether the allocation affects profits, revenue, governance or only another defined benefit.",
  "Any vesting, dilution, transfer restriction, option, reserve pool, leaver treatment or future issuance shall be set out with dates, formulas, approvals and examples sufficient to calculate the outcome.",
  "The schedule shall be reconciled with corporate registers, cap tables, board and shareholder resolutions, subscription or transfer documents and any applicable statutory filing. A schedule alone does not complete a legal share issue."
 ],
 scheduleB:[
  "List each cash contribution with the contributing party, amount, currency, payment date, destination, purpose and evidence. State clearly whether it is equity, debt, an expense advance or project funding.",
  "List non-cash contributions separately, including equipment, services, personnel time, facilities, software, licences and commercial access. Identify the owner and any conditions on use.",
  "Attach the approved venture budget with categories, assumptions, responsible approvers, forecast period and contingency. Identify which expenses require advance approval and which are within delegated limits.",
  "State the process for expense claims, supporting receipts, reimbursement deadlines, disputed costs and treatment of overspend. No unapproved cost shall automatically become a contribution or debt of another party.",
  "Record delivery and acceptance evidence for each contribution and update the schedule only through a dated written amendment approved by authorised representatives."
 ],
 scheduleC:[
  "Identify each party's background intellectual property by item, owner, creation date or version, registration or repository reference and any existing third-party restrictions.",
  "For each item used by the venture, specify the licence scope, permitted purpose, territory, duration, exclusivity, sublicensing, modification and any royalty or fee.",
  "Identify newly created project materials and state whether they are assigned to a named legal entity or licensed for defined use. Include the signed assignment or licence where required.",
  "List open-source, commercial, stock, API, font, dataset and other third-party components, including relevant licence terms, attribution duties and redistribution restrictions.",
  "On termination, record which materials must be returned, deleted, transferred or may continue to be used, and identify any transition licence or support needed to keep the product operating lawfully."
 ],
 scheduleD:[
  "List each reserved matter that requires prior approval, naming the approving body or role and any quorum, voting threshold or written-consent requirement.",
  "Set financial approval limits for budgets, purchases, contracts, refunds, borrowing and commitments, with currency, aggregation rules and emergency exceptions.",
  "Identify decisions reserved to the board, shareholders, parent company or venture management, while preserving statutory powers that cannot be reassigned by contract.",
  "Describe conflict-of-interest declarations, abstention requirements, related-party transaction review and the record that must be kept for each approval.",
  "Review this schedule when roles, ownership, budgets or legal structure change. Updates must be approved by the same or higher authority required for the affected decision."
 ],
 scheduleE:[
  "List the registered legal entities relevant to the agreement, including exact legal names, registration numbers, registered offices and the jurisdiction of incorporation.",
  "Attach or identify constitutional documents, current company extracts, shareholder or member registers and other records needed to verify the issuing entity and its authority.",
  "List board, shareholder or member resolutions authorising the transaction, share issue or transfer, investment, signatory and any related-party arrangement.",
  "Identify executed subscription, transfer, option, loan, IP assignment, licence or other supporting instruments and state their date and relationship to this agreement.",
  "Maintain a dated index of attachments and confirm that each schedule referenced in the agreement is actually attached, complete and approved before execution."
 ]
};
const PROFILE_GUIDANCE = {
 investor:"Investor-specific application: distinguish subscribed capital, loan funding, valuation, information and inspection rights, dilution, preference or return terms, reserved matters and exit rights. Do not promise a guaranteed return.",
 cofounder:"Co-founder-specific application: address founder commitment, role, founder vesting, deadlock, reserved decisions, founder departure and continuity of the venture. Do not treat project allocation as issued company equity.",
 developer:"Developer-specific application: define technical scope, repositories, code review, acceptance tests, documentation, secure access, third-party dependencies, maintenance and source-code handover.",
 partner:"Strategic-partner application: define each party's independent business, reciprocal contributions, territory, referrals, exclusivity if any, service levels, customer ownership and non-agency status.",
 advisor:"Advisor-specific application: define advisory scope, meeting cadence, deliverables, conflicts, confidentiality, compensation and whether any option or equity is separately approved and vested.",
 employee:"Employee-specific application: employment status, role, reporting, salary and benefits, working time, leave, workplace policies, statutory rights and lawful termination must be governed by a compliant employment document."
};
function buildClause(name, profile, style) {
 const paragraphs=CLAUSE_TEMPLATES[name];
 if(!paragraphs)return "";
 const p=PARTICIPANT_PROFILES[profile]||PARTICIPANT_PROFILES.partner;
 const guidance=PROFILE_GUIDANCE[profile]||PROFILE_GUIDANCE.partner;
 let items=paragraphs.slice().map(text=>text.replace(/FAMIPAY/g,fieldValue("venture")||"the named venture"));
 if(style==="enhanced"){
  items[0]+=" The parties shall retain contemporaneous records supporting compliance and shall not rely on an informal representation to vary this clause.";
  items[4]+=" Any remedy remains subject to applicable law and the express limitations elsewhere in this agreement.";
 }else if(style==="performance"){
  items[1]+=" The responsible party, evidence, acceptance process and review date shall be recorded in the relevant schedule.";
  items[3]+=" Missed targets shall be addressed through written notice, a proportionate corrective plan and an agreed review date.";
 }else if(style==="mutual"){
  items[0]+=" Each party shall provide reasonable cooperation and timely information within its control.";
  items[3]+=" The parties shall meet promptly and record any agreed adjustment in writing.";
 }
 items[0]+=" "+p.label+" profile: "+guidance;
 items[4]+=" The arrangement shall be applied consistently with the participant's agreed role: "+p.focus+".";
 return items.map((paragraph,index)=>(index+1)+". "+paragraph).join("\n\n");
}
function installClauseDropdowns(){
 const profileSelect=form.elements.participantProfile;
 const profile=()=>profileSelect?.value||"partner";
 Object.entries(CLAUSE_FIELDS).forEach(([name,topic])=>{
  const field=form.elements[name];if(!field||field.dataset.clausePicker==="ready")return;field.dataset.clausePicker="ready";
  const label=field.closest("label");if(!label)return;
  const picker=document.createElement("select");picker.className="agreement-clause-picker";picker.setAttribute("aria-label","Choose a dedicated "+topic+" clause template");
  const choices=[["standard","Generate dedicated 5-paragraph clause"],["enhanced","Enhanced safeguards — 5 paragraphs"],["performance","Performance and evidence — 5 paragraphs"],["mutual","Mutual cooperation — 5 paragraphs"],["custom","Custom — write manually"]];
  choices.forEach(([value,text])=>{const option=document.createElement("option");option.value=value;option.textContent=text;picker.append(option);});
  const wrap=document.createElement("span");wrap.className="agreement-clause-picker-wrap";wrap.append(picker);label.insertBefore(wrap,field);
  const generate=()=>{if(picker.value==="custom"){field.focus();return;}field.value=buildClause(name,profile(),picker.value);field.dispatchEvent(new Event("input",{bubbles:true}));};
  picker.addEventListener("change",generate);
  field.dataset.clauseTemplate=name;
 });
 if(profileSelect){
  profileSelect.addEventListener("change",()=>{
   Object.entries(CLAUSE_FIELDS).forEach(([name])=>{
    const field=form.elements[name];const picker=field?.closest("label")?.querySelector(".agreement-clause-picker");
    if(field&&picker&&picker.value&&picker.value!=="custom"){field.value=buildClause(name,profile(),picker.value);field.dispatchEvent(new Event("input",{bubbles:true}));}
   });
  });
 }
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
    paragraph("Company share allocation",data.companyShares);paragraph("Project-level allocation",data.projectAllocation);paragraph("Profit distribution",data.profit);paragraph("Revenue share",data.revenue);paragraph("Vesting / milestones",data.vesting);paragraph("Capital, funding & contributions",data.contributions);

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

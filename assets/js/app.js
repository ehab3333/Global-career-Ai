const SUPABASE_URL="https://wnmyermxwujdgfqmlngx.supabase.co";
const SUPABASE_KEY="sb_publishable_o-a3w_No9SKnabEJM8Mp-A_XhN3vlEK";
const FUNCTION_NAME="smooth-endpoint";
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{experimental:{passkey:true}}});
if(window.pdfjsLib)pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
let currentUser=null,lastJobs=[],allSearchJobs=[],cvText="",confirmedCareerProfile=null;
const $=id=>document.getElementById(id);
function msg(id,text,kind=""){const el=$(id);el.textContent=text;el.className="notice"+(kind?" "+kind:"");}
function requireUser(){if(!currentUser){msg("authMessage","Please sign in first.","error");return false;}return true;}
function uuidOK(v){return typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);}
function safeUrl(value){try{const u=new URL(value);return ["https:","http:"].includes(u.protocol)?u.href:"#";}catch{return "#";}}
function escapeHTML(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function jobMatchesWorkMode(job,requestedMode){
 if(!requestedMode||requestedMode==="Any Work Mode")return true;
 const normalize=value=>String(value||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const mode=normalize(job.work_mode||job.workMode||"");
 const details=normalize([job.title,job.description,job.type].flat().join(" "));
 const hybrid=mode.includes("hybrid")||/\bhybrid\b/.test(details);
 const remote=!hybrid&&(mode.includes("remote")||job.is_remote===true||/\b(remote|work from home|work from anywhere|distributed)\b/.test(details));
 const onsite=mode.includes("on site")||mode.includes("onsite")||/\b(on site|onsite|office based|in office)\b/.test(details);
 if(requestedMode==="Remote")return remote;
 if(requestedMode==="Hybrid")return hybrid;
 if(requestedMode==="On-site")return onsite&&!remote&&!hybrid;
 return true;
}

let authWorkspaceLoad=null;
async function loadAuthenticatedWorkspace(){
 if(!currentUser)return;
 if(authWorkspaceLoad)return authWorkspaceLoad;
 authWorkspaceLoad=(async()=>{
  const tasks=[loadProfile,loadCandidateMarketplace,loadSaved,loadApplications,loadAIHistory,loadEmployerPortal];
  if(isSiteAdmin())tasks.push(loadEmployerAdminReview,loadAdminReports,loadAdminSourceQuality);
  if(isSuperAdmin())tasks.push(loadAdminAccounts);
  const results=await Promise.allSettled(tasks.map(fn=>Promise.resolve().then(fn)));
  const failed=results.filter(x=>x.status==="rejected");
  if(failed.length)console.warn("Some account sections could not load:",failed.length);
 })().finally(()=>{authWorkspaceLoad=null;});
 return authWorkspaceLoad;
}
async function refreshUser(){
 try{
  const {data,error}=await client.auth.getSession();
  if(error)throw error;
  currentUser=data.session?.user||null;renderAuth();initEmployerComplaintForm();
  if(currentUser)await loadAuthenticatedWorkspace();else clearPrivateUI();
 }catch(e){
  console.error("Session refresh failed:",e);
  msg("authMessage","Your sign-in could not be verified right now. Please try again in a moment. "+(e?.message||""),"error");
  throw e;
 }
}
function clearPrivateUI(){
 $("savedJobs").textContent="Sign in to view your saved jobs."; $("applications").textContent="Sign in to view your applications."; $("aiHistoryList").textContent="Sign in to view your AI history.";
 confirmedCareerProfile=null;$("confirmationBadge").textContent="Not confirmed";$("profileMessage").textContent="Sign in to save your profile.";if($("candidateVisibilityToggle"))$("candidateVisibilityToggle").checked=false;if($("candidateVisibilityStatus"))$("candidateVisibilityStatus").textContent="Sign in to manage your visibility.";if($("candidateInterviewRequests"))$("candidateInterviewRequests").textContent="Sign in to view interview invitations.";
}
function toggleAccountDrawer(){
 const drawer=document.getElementById("accountDrawer");
 const button=document.getElementById("accountLauncher");
 if(!drawer)return;
 const opening=!drawer.classList.contains("open");
 drawer.classList.toggle("open",opening);
 drawer.setAttribute("aria-hidden",String(!opening));
 if(button)button.setAttribute("aria-expanded",String(opening));
 if(opening){
  const focusTarget=document.getElementById(currentUser?"userArea":"email");
  if(focusTarget)focusTarget.focus({preventScroll:true});
 }
}
function closeAccountDrawer(){
 const drawer=document.getElementById("accountDrawer");
 const button=document.getElementById("accountLauncher");
 if(drawer){drawer.classList.remove("open");drawer.setAttribute("aria-hidden","true");}
 if(button){button.setAttribute("aria-expanded","false");button.focus({preventScroll:true});}
}
document.addEventListener("keydown",function(event){if(event.key==="Escape")closeAccountDrawer();});
window.toggleAccountDrawer=toggleAccountDrawer;
window.closeAccountDrawer=closeAccountDrawer;
function openEmployerPortalFromNav(event){
 if(event)event.preventDefault();
 if(!currentUser){
  const account=document.getElementById("account");
  if(account)account.scrollIntoView({behavior:"smooth",block:"start"});
  const message=document.getElementById("authMessage");
  if(message)message.textContent="Please sign in or create an account to open the Company Portal.";
  return false;
 }
 const portal=document.getElementById("employerPortal");
 if(portal){portal.classList.remove("hidden");portal.scrollIntoView({behavior:"smooth",block:"start"});}
 return false;
}
window.openEmployerPortalFromNav=openEmployerPortalFromNav;
function renderAuth(){
 syncAdminUI();
 document.querySelectorAll(".requires-auth").forEach(el=>el.classList.toggle("hidden",!currentUser));
 // Keep the complete navigation visible for guests; protected sections prompt sign-in when opened.
 $("authForms").classList.toggle("hidden",!!currentUser);$("userArea").classList.toggle("hidden",!currentUser);$("accountBadge").textContent=currentUser?"Signed in":"Not signed in";
 if(currentUser){$("userInfo").textContent="Logged in: "+currentUser.email;msg("authMessage","Your account is ready.","good");}else msg("authMessage","Create an account or sign in to get started.");
}
let authRequestInProgress=false;
function authErrorText(error){
 const raw=String(error?.message||error||"");
 if(/failed to fetch|network|timeout|temporarily unavailable|500|502|503|504/i.test(raw))return "The account service is temporarily unavailable. Please wait a moment and try again.";
 if(/already registered|user already exists/i.test(raw))return "An account with this email already exists. Please sign in or use Forgot Password.";
 if(/invalid login credentials/i.test(raw))return "Email or password is incorrect. Check them or use Forgot Password.";
 if(/email not confirmed/i.test(raw))return "Please confirm your email using the link we sent before signing in.";
 return raw||"The request could not be completed. Please try again.";
}
async function signUp(){
 if(authRequestInProgress)return;
 const email=$("email").value.trim(),password=$("password").value;
 if(!$("policyConsent")?.checked)return msg("authMessage","Please read and accept the Terms of Use and Privacy Notice before creating an account.","error");
 if(!email||password.length<6)return msg("authMessage","Enter a valid email and password of at least 6 characters.","error");
 authRequestInProgress=true;msg("authMessage","Creating your account...","");
 try{
  const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:email.split("@")[0],policy_consent:true,policy_consent_at:new Date().toISOString(),terms_version:"2026-12-02",privacy_notice_version:"2026-12-03"}}});
  if(error)throw error;
  if(data.session){await refreshUser();msg("authMessage","Your account was created and you are signed in.","good");}
  else msg("authMessage","Account created. Check your email to confirm, then return here to sign in.","good");
 }catch(e){console.error("Account registration failed:",e);msg("authMessage",authErrorText(e),"error");}
 finally{authRequestInProgress=false;}
}
async function signIn(){
 if(authRequestInProgress)return;
 const email=$("email").value.trim(),password=$("password").value;
 if(!email||!password)return msg("authMessage","Enter email and password.","error");
 authRequestInProgress=true;msg("authMessage","Signing in...","");
 try{
  const {data,error}=await client.auth.signInWithPassword({email,password});
  if(error)throw error;
  if(!data.session)throw new Error("The account service did not return a sign-in session.");
  await refreshUser();
  msg("authMessage","Signed in successfully.","good");
 }catch(e){console.error("Sign-in failed:",e);msg("authMessage",authErrorText(e),"error");}
 finally{authRequestInProgress=false;}
}

function setupServicePanels(){
 document.querySelectorAll("main > section.panel").forEach(panel=>{
  if(panel.dataset.collapsibleReady==="1")return;
  panel.dataset.collapsibleReady="1";
  let heading=panel.firstElementChild;
  const header=document.createElement("div");
  header.className="service-header";
  panel.insertBefore(header,heading);
  if(heading && heading.classList.contains("section-head")){
   header.appendChild(heading);
  }else if(heading && heading.tagName==="H2"){
   header.appendChild(heading);
   const subtitle=header.nextElementSibling;
   if(subtitle && subtitle.tagName==="P" && subtitle.classList.contains("muted"))header.appendChild(subtitle);
  }else if(heading){
   header.appendChild(heading);
  }
  const content=document.createElement("div");
  content.className="service-content";
  while(header.nextSibling)content.appendChild(header.nextSibling);
  panel.appendChild(content);
  const toggle=document.createElement("button");
  toggle.type="button";
  toggle.className="service-toggle";
  toggle.textContent="+";
  toggle.setAttribute("aria-expanded","false");
  toggle.setAttribute("aria-label","Expand section");
  toggle.title="Expand / collapse";
  content.hidden=true;
  panel.classList.add("is-collapsed");
  toggle.addEventListener("click",()=>{
   const expanded=toggle.getAttribute("aria-expanded")==="true";
   toggle.setAttribute("aria-expanded",expanded?"false":"true");
   toggle.textContent=expanded?"+":"−";
   toggle.setAttribute("aria-label",expanded?"Expand section":"Collapse section");
   content.hidden=expanded;
   panel.classList.toggle("is-collapsed",expanded);
  });
  header.appendChild(toggle);
  panel.classList.add("service-panel");
 });
}

async function signInWithPasskey(){const b=$("authMessage");msg("authMessage","Waiting for your device or password manager...");try{const {data,error}=await client.auth.signInWithPasskey();if(error)throw error;if(!data?.user)throw new Error("Passkey sign-in did not return a user session.");await refreshUser();msg("authMessage","Signed in securely with your passkey.","good");}catch(e){msg("authMessage","Passkey sign-in unavailable: "+(e?.message||"Please use email and password."),"error");}}
async function registerPasskey(){if(!requireUser())return;const el=$("passkeyMessage");el.textContent="Follow your device prompt to create a passkey...";try{const {data,error}=await client.auth.registerPasskey();if(error)throw error;el.textContent="Passkey added successfully. Keep your password or account recovery method as a backup.";await listPasskeys();}catch(e){el.textContent="Could not add passkey: "+(e?.message||"Please try again or use a supported device/browser.");}}
async function listPasskeys(){if(!requireUser())return;const el=$("passkeyList");el.textContent="Loading passkeys...";try{const {data,error}=await client.auth.passkey.list();if(error)throw error;el.textContent=data?.length?data.map(p=>(p.friendly_name||"Passkey")+" — added "+new Date(p.created_at).toLocaleDateString()).join("\n"):"No passkeys registered yet.";}catch(e){el.textContent="Could not load passkeys: "+(e?.message||"Try again later.");}}
function showForgotPassword(){if($("email").value.trim())$("resetEmail").value=$("email").value.trim();$("forgotPasswordArea").classList.remove("hidden");$("newPasswordArea").classList.add("hidden");}
function hideForgotPassword(){$("forgotPasswordArea").classList.add("hidden");}
async function sendPasswordReset(){const email=$("resetEmail").value.trim();if(!email)return msg("authMessage","Enter your account email first.","error");const redirectTo=window.location.origin+window.location.pathname;const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo});if(error)return msg("authMessage","Could not send reset email: "+error.message,"error");hideForgotPassword();msg("authMessage","If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.","good");}
async function saveNewPassword(){const p=$("newPassword").value,c=$("confirmNewPassword").value;if(p.length<6)return msg("authMessage","Your new password must be at least 6 characters.","error");if(p!==c)return msg("authMessage","The two passwords do not match.","error");const {error}=await client.auth.updateUser({password:p});if(error)return msg("authMessage","Could not update password: "+error.message,"error");$("newPasswordArea").classList.add("hidden");$("newPassword").value="";$("confirmNewPassword").value="";msg("authMessage","Your password has been changed successfully.","good");}
async function signOut(){const {error}=await client.auth.signOut();if(error)return msg("authMessage",error.message,"error");currentUser=null;renderAuth();clearPrivateUI();$("results").textContent="Sign in to search global jobs.";msg("aiOutput","AI results will appear here.");}


/* Employer portal — company data only; candidate PII is not queried here. */
let employerOrganizations=[],activeEmployerOrganizationId=null;
function employerStatusLabel(status){
 return ({pending:"Pending verification",verified:"Verified",rejected:"Verification rejected",suspended:"Suspended"})[status]||"Unknown status";
}
async function loadEmployerPortal(){
 if(!currentUser)return;
 const message=$("employerPortalMessage"),onboarding=$("employerOnboarding"),workspace=$("employerWorkspace");
 message.textContent="Loading your company memberships...";
 const memberships=await client.from("employer_members").select("organization_id,member_role,member_status").eq("user_id",currentUser.id).eq("member_status","active");
 if(memberships.error){message.textContent="Could not load company memberships: "+memberships.error.message;return;}
 const ids=[...new Set((memberships.data||[]).map(m=>m.organization_id).filter(Boolean))];
 if(!ids.length){employerOrganizations=[];activeEmployerOrganizationId=null;onboarding.classList.remove("hidden");workspace.classList.add("hidden");message.textContent="You have not registered a company yet. Register your organisation to begin verification.";return;}
 const result=await client.from("employer_organizations").select("id,legal_name,display_name,country,website,industry,verification_status,verification_notes,created_at").in("id",ids).order("created_at",{ascending:false});
 if(result.error){message.textContent="Could not load company profiles: "+result.error.message;return;}
 employerOrganizations=result.data||[];
 if(!employerOrganizations.length){message.textContent="No company profile is currently accessible for this account.";return;}
 onboarding.classList.add("hidden");workspace.classList.remove("hidden");
 const select=$("employerOrganizationSelect");select.innerHTML="";
 for(const org of employerOrganizations){const option=document.createElement("option");option.value=org.id;option.textContent=org.display_name||org.legal_name;select.append(option);}
 if(!employerOrganizations.some(o=>o.id===activeEmployerOrganizationId))activeEmployerOrganizationId=employerOrganizations[0].id;
 select.value=activeEmployerOrganizationId;
 await renderEmployerOrganization();
 message.textContent="Company workspace loaded.";
}
async function createEmployerOrganization(){
 if(!requireUser())return;
 const legal_name=$("employerLegalName").value.trim(),display_name=$("employerDisplayName").value.trim(),country=$("employerCountry").value.trim(),websiteRaw=$("employerWebsite").value.trim(),industry=$("employerIndustry").value.trim();
 if(!legal_name||!display_name||!country)return msg("employerPortalMessage","Enter the legal name, public company name and registration country.","error");
 let website=null;
 if(websiteRaw){try{const u=new URL(websiteRaw);if(!["https:","http:"].includes(u.protocol)||!u.hostname.includes("."))throw new Error();website=u.href;}catch(_){return msg("employerPortalMessage","Enter a valid company website beginning with https:// or http://.","error");}}
 const button=document.querySelector('#employerOnboarding button[onclick="createEmployerOrganization()"]');if(button)button.disabled=true;
 msg("employerPortalMessage","Submitting company details...");
 try{
  if(!$("employerTermsAccepted")?.checked)throw new Error("You must accept the Company Rules and Anti-Fraud Commitments before registration.");
  const {data:organizationId,error:registrationError}=await client.rpc("register_employer_organization",{
   p_legal_name:legal_name,p_display_name:display_name,p_country:country,
   p_website:website,p_industry:industry||null,p_terms_accepted:true
  });
  if(registrationError)throw registrationError;
  if(!organizationId)throw new Error("The company registration was not completed. Please try again.");
  $("employerLegalName").value="";$("employerDisplayName").value="";$("employerCountry").value="";$("employerWebsite").value="";$("employerIndustry").value="";$("employerTermsAccepted").checked=false;
  activeEmployerOrganizationId=organizationId;
  await loadEmployerPortal();
  msg("employerPortalMessage","Company submitted. Verification is pending; job posting will unlock after approval.","good");
 }catch(error){msg("employerPortalMessage",error.message||"Could not register the company.","error");}
 finally{if(button)button.disabled=false;}
}
async function selectEmployerOrganization(id){
 if(!employerOrganizations.some(o=>o.id===id))return;
 activeEmployerOrganizationId=id;await renderEmployerOrganization();
}
async function renderEmployerOrganization(){
 const org=employerOrganizations.find(o=>o.id===activeEmployerOrganizationId);if(!org)return;
 const verified=org.verification_status==="verified";
 const badge=$("employerVerificationStatus");badge.textContent=employerStatusLabel(org.verification_status);badge.className="employer-status "+(verified?"verified":"pending");
 const acceptance=await client.from("employer_terms_acceptances").select("id").eq("organization_id",org.id).eq("user_id",currentUser.id).eq("terms_version","2026-12-03-v1").maybeSingle();
 if(acceptance.error){msg("employerPortalMessage","Could not check company declaration status: "+acceptance.error.message,"error");return;}
 const termsAccepted=!!acceptance.data;
 $("employerTermsReaccept").classList.toggle("hidden",termsAccepted);
 $("employerTermsReacceptCheck").checked=false;
 $("employerVerificationNote").textContent=!termsAccepted?"Please accept the current company declaration before using company job tools.":(verified?"Your company is verified. You can create job drafts and submit them for review.":"Your company is not verified yet. Our team must review the company identity before job posting is enabled.")+(org.verification_notes?" Review note: "+org.verification_notes:"");
 $("employerJobComposer").classList.toggle("hidden",!verified||!termsAccepted);
 $("employerBillingPanel").classList.toggle("hidden",!verified||!termsAccepted);
 await loadEmployerJobs();
}
async function openEmployerBillingPortal(){
 if(!requireUser())return;
 const org=employerOrganizations.find(o=>o.id===activeEmployerOrganizationId);
 if(!org||org.verification_status!=="verified")return msg("employerBillingMessage","Company verification is required before opening billing settings.","error");
 const button=[...$("employerBillingPanel").querySelectorAll("button")].find(b=>b.textContent.includes("Manage existing subscription"));
 if(button)button.disabled=true;
 msg("employerBillingMessage","Opening secure billing portal…","info");
 try{
  const result=await client.functions.invoke("create-employer-billing-portal",{body:{organization_id:org.id}});
  if(result.error)throw result.error;
  const portalUrl=result.data?.portal_url;
  if(typeof portalUrl!=="string"||!portalUrl.startsWith("https://billing.stripe.com/"))throw new Error(result.data?.error||"The billing portal is not available for this company yet.");
  window.location.assign(portalUrl);
 }catch(error){
  msg("employerBillingMessage",error.message||"Could not open company billing settings.","error");
  if(button)button.disabled=false;
 }
}
async function startEmployerCheckout(plan){
 if(!requireUser())return;
 const org=employerOrganizations.find(o=>o.id===activeEmployerOrganizationId);
 if(!org||org.verification_status!=="verified")return msg("employerBillingMessage","Company verification is required before checkout.","error");
 const buttons=$("employerBillingPanel").querySelectorAll("button");buttons.forEach(b=>b.disabled=true);
 msg("employerBillingMessage","Preparing secure checkout…","info");
 try{
  const result=await client.functions.invoke("create-employer-checkout-session",{body:{organization_id:org.id,plan}});
  if(result.error)throw result.error;
  const checkoutUrl=result.data?.checkout_url;
  if(typeof checkoutUrl!=="string"||!checkoutUrl.startsWith("https://checkout.stripe.com/"))throw new Error(result.data?.error||"Secure checkout could not be created.");
  window.location.assign(checkoutUrl);
 }catch(error){
  msg("employerBillingMessage",error.message||"Could not start company checkout.","error");
  buttons.forEach(b=>b.disabled=false);
 }
}
async function acceptExistingEmployerTerms(){
 if(!requireUser())return;
 const org=employerOrganizations.find(o=>o.id===activeEmployerOrganizationId);if(!org)return;
 if(!$("employerTermsReacceptCheck")?.checked)return msg("employerPortalMessage","Please read and accept the company declaration before continuing.","error");
 const button=$("employerTermsReaccept").querySelector("button");if(button)button.disabled=true;
 try{
  const {data,error}=await client.rpc("accept_employer_terms",{p_organization_id:org.id,p_terms_accepted:true});
  if(error)throw error;
  if(!data)throw new Error("The declaration acceptance could not be recorded.");
  msg("employerPortalMessage","Company declaration accepted and recorded. / تم تسجيل الموافقة على تعهد الشركة.","good");
  await renderEmployerOrganization();
 }catch(error){msg("employerPortalMessage",error.message||"Could not record company declaration acceptance.","error");}
 finally{if(button)button.disabled=false;}
}
async function loadEmployerJobs(){
 const box=$("employerJobsList"),orgId=activeEmployerOrganizationId;
 if(!orgId){box.textContent="Select a company first.";return;}
 box.textContent="Loading company job listings...";
 const result=await client.from("employer_jobs").select("id,title,country,city,work_mode,employment_type,status,created_at,published_at").eq("organization_id",orgId).order("created_at",{ascending:false}).limit(100);
 if(result.error){box.textContent="Could not load company jobs: "+result.error.message;return;}
 box.innerHTML="";
 $("employerApplicantsPanel").classList.add("hidden");
 if(!result.data?.length){box.textContent="No jobs have been created for this company yet.";return;}
 const ids=result.data.map(j=>j.id);
 const apps=await client.from("employer_job_applications").select("id,employer_job_id,status").in("employer_job_id",ids);
 if(apps.error){box.textContent="Jobs loaded, but applicant counts could not be loaded: "+apps.error.message;return;}
 const counts={};for(const a of apps.data||[])counts[a.employer_job_id]=(counts[a.employer_job_id]||0)+1;
 for(const job of result.data){
  const card=document.createElement("article");card.className="employer-job-card";
  const title=document.createElement("h3");title.textContent=job.title;
  const meta=document.createElement("p");meta.className="small";meta.textContent=[job.city,job.country,job.work_mode,job.employment_type?.replaceAll("_"," "),job.status?.replaceAll("_"," "),new Date(job.created_at).toLocaleDateString()].filter(Boolean).join(" · ");
  const actions=document.createElement("div");actions.className="actions";
  const view=document.createElement("button");view.type="button";view.className="secondary";view.textContent="View applications ("+(counts[job.id]||0)+")";view.onclick=()=>viewEmployerJobApplicants(job.id,job.title);
  actions.append(view);card.append(title,meta,actions);box.append(card);
 }
}
async function viewEmployerJobApplicants(jobId,jobTitle){
 if(!requireUser())return;
 const panel=$("employerApplicantsPanel");panel.classList.remove("hidden");panel.textContent="Loading applications for "+jobTitle+"…";
 const result=await client.from("employer_job_applications").select("id,candidate_user_id,status,cover_letter,profile_shared,profile_snapshot,created_at").eq("employer_job_id",jobId).order("created_at",{ascending:false}).limit(100);
 if(result.error){panel.textContent="Could not load applications: "+result.error.message;return;}
 panel.innerHTML="";
 const heading=document.createElement("h3");heading.textContent="Applications · "+jobTitle;panel.append(heading);
 if(!result.data?.length){const empty=document.createElement("p");empty.textContent="No applications have been received for this vacancy yet.";panel.append(empty);return;}
 for(const app of result.data){
  const card=document.createElement("article");card.className="employer-job-card";
  const h=document.createElement("strong");h.textContent="Candidate "+String(app.candidate_user_id).slice(0,8);
  const meta=document.createElement("p");meta.className="small";meta.textContent=(app.status||"submitted")+" · "+new Date(app.created_at).toLocaleString();
  card.append(h,meta);
  if(app.cover_letter){const letter=document.createElement("p");letter.textContent=app.cover_letter;card.append(letter);}
  if(app.profile_shared&&app.profile_snapshot){
   const p=app.profile_snapshot;
   const profile=document.createElement("div");profile.className="notice";
   const headline=document.createElement("strong");headline.textContent=p.headline||"Shared professional profile";profile.append(headline);
   if(p.summary){const summary=document.createElement("p");summary.textContent=p.summary;profile.append(summary);}
   if(Array.isArray(p.skills)&&p.skills.length){const skills=document.createElement("p");skills.className="small";skills.textContent="Skills: "+p.skills.join(", ");profile.append(skills);}
   card.append(profile);
  }else{const privacy=document.createElement("p");privacy.className="small";privacy.textContent="Candidate chose not to share their full professional profile with this application.";card.append(privacy);}
  const controls=document.createElement("div");controls.className="actions";
  const select=document.createElement("select");
  for(const [v,label] of [["submitted","Submitted"],["reviewing","Under review"],["shortlisted","Shortlisted"],["interview","Interview"],["rejected","Rejected"],["hired","Hired"]]){const o=document.createElement("option");o.value=v;o.textContent=label;select.append(o);}
  select.value=app.status;
  const save=document.createElement("button");save.type="button";save.className="secondary";save.textContent="Update status";
  save.onclick=async()=>{save.disabled=true;const update=await client.from("employer_job_applications").update({status:select.value,updated_at:new Date().toISOString()}).eq("id",app.id);save.disabled=false;if(update.error){msg("employerPortalMessage","Could not update applicant status: "+update.error.message,"error");return;}msg("employerPortalMessage","Applicant status updated.","good");await viewEmployerJobApplicants(jobId,jobTitle);await loadEmployerJobs();};
  controls.append(select,save);card.append(controls);panel.append(card);
 }
}
async function searchEmployerCandidates(){
 if(!requireUser())return;
 const org=employerOrganizations.find(o=>o.id===activeEmployerOrganizationId);
 const box=$("employerCandidateResults");if(!org)return msg("employerPortalMessage","Select a company first.","error");
 const keyword=$("employerCandidateKeyword").value.trim();
 if(keyword.length<2)return msg("employerPortalMessage","Enter at least two characters for candidate search.","error");
 box.textContent="Searching anonymized, opt-in professional profiles…";
 const experienceRaw=$("employerCandidateExperience").value;
 const result=await client.rpc("search_employer_candidates",{p_organization_id:org.id,p_keyword:keyword,p_country:$("employerCandidateCountry").value.trim()||null,p_industry:$("employerCandidateIndustry").value.trim()||null,p_min_experience:experienceRaw===""?null:Number(experienceRaw),p_page:1,p_page_size:20});
 if(result.error){box.textContent=/subscription/i.test(result.error.message)?"Candidate search requires an active employer subscription. Use the company subscription panel above to activate the 30-day trial or a paid plan.":"Candidate search is unavailable: "+result.error.message;return;}
 box.innerHTML="";
 if(!result.data?.length){box.textContent="No matching candidates have opted in yet. Search by a broader role, skill, industry or country.";return;}
 for(const person of result.data){
  const card=document.createElement("article");card.className="employer-job-card";
  const title=document.createElement("h3");title.textContent=person.headline||person.target_role||"Professional";
  const meta=document.createElement("p");meta.className="small";meta.textContent=[person.country,person.industry,person.specialty,person.experience_years!=null?person.experience_years+" years experience":""].filter(Boolean).join(" · ");
  const skills=document.createElement("p");skills.textContent=(person.skills||[]).join(", ");
  const summary=document.createElement("p");summary.textContent=person.summary||"";
  const score=document.createElement("span");score.className="tag";score.textContent="Match score "+person.match_score;
  const request=document.createElement("button");request.type="button";request.className="secondary";request.textContent="Request candidate contact";
  request.onclick=async()=>{request.disabled=true;const inserted=await client.from("candidate_contact_requests").insert({organization_id:org.id,candidate_user_id:person.candidate_ref,requested_by:currentUser.id,requested_fields:["email","phone"],message:"We found your anonymized professional profile relevant to a role. Please review this request and decide whether to share contact details."});request.disabled=false;if(inserted.error){msg("employerPortalMessage","Could not send consent request: "+inserted.error.message,"error");return;}request.textContent="Consent request sent";request.disabled=true;};
  card.append(title,meta,skills,summary,score,request);box.append(card);
 }
}
function clearEmployerCandidateSearch(){["employerCandidateKeyword","employerCandidateCountry","employerCandidateIndustry","employerCandidateExperience"].forEach(id=>$(id).value="");$("employerCandidateResults").textContent="Enter a role or skill to discover opted-in candidates.";}
window.viewEmployerJobApplicants=viewEmployerJobApplicants;
window.searchEmployerCandidates=searchEmployerCandidates;
async function saveEmployerJob(submitForReview){
 const statusId="employerPortalMessage";
 const composer=$("employerJobComposer");
 if(!requireUser())return;
 const org=employerOrganizations.find(o=>o.id===activeEmployerOrganizationId);
 if(!org){msg(statusId,"Select or reload your company before creating a job.","error");return;}
 if(org.verification_status!=="verified"){msg(statusId,"Only verified companies can create job listings.","error");return;}
 const title=$("employerJobTitle")?.value.trim()||"";
 const country=$("employerJobCountry")?.value.trim()||"";
 const description=$("employerJobDescription")?.value.trim()||"";
 if(!title||!country||description.length<80){
  msg(statusId,"Complete the job title and country, and enter a description of at least 80 characters.","error");
  return;
 }
 const skills=[...new Set(($("employerJobSkills")?.value||"").split(/[,;\\n]/).map(v=>v.trim()).filter(Boolean))].slice(0,50);
 const payload={
  organization_id:org.id,created_by:currentUser.id,title,description,country,
  city:$("employerJobCity")?.value.trim()||null,
  work_mode:$("employerJobWorkMode")?.value||"onsite",
  employment_type:$("employerJobType")?.value||"full_time",
  experience_level:$("employerJobExperience")?.value.trim()||null,
  skills,status:"draft"
 };
 const buttons=composer?composer.querySelectorAll("button"):[];
 buttons.forEach(b=>b.disabled=true);
 msg(statusId,submitForReview?"Saving the job draft before submission…":"Saving job draft…");
 try{
  const created=await client.from("employer_jobs").insert(payload).select("id").single();
  if(created.error)throw new Error("Draft save failed: "+created.error.message);
  if(submitForReview){
   const submitted=await client.functions.invoke("employer-job-submit",{body:{job_id:created.data.id}});
   if(submitted.error){
    const detail=submitted.error.message||"Submission request failed.";
    if(/403|subscription|required|employer_subscription_required/i.test(detail)){
     msg(statusId,"Your job was saved as a draft, but submission for review requires an active employer subscription or the 30-day trial. Configure/activate the company trial to continue. Draft ID: "+created.data.id,"error");
     await loadEmployerJobs();
     return;
    }
    throw new Error("Draft saved, but submission failed: "+detail+" (Draft ID: "+created.data.id+")");
   }
   if(submitted.data?.ok!==true||submitted.data?.status!=="pending_review"){
    const reason=submitted.data?.error||"The review request was not accepted.";
    if(reason==="employer_subscription_required"){
     msg(statusId,"Your job was saved as a draft. An active employer subscription or trial is required to submit it for review. Draft ID: "+created.data.id,"error");
     await loadEmployerJobs();
     return;
    }
    throw new Error("Draft saved, but submission failed: "+reason+" (Draft ID: "+created.data.id+")");
   }
   msg(statusId,"Job submitted for review. It will remain private until approved.","good");
  }else{
   msg(statusId,"Job saved successfully as a private draft.","good");
  }
  ["employerJobTitle","employerJobCountry","employerJobCity","employerJobExperience","employerJobDescription","employerJobSkills"].forEach(id=>{if($(id))$(id).value="";});
  await loadEmployerJobs();
 }catch(error){
  console.error("Employer job save failed:",error);
  msg(statusId,error.message||"Could not save this job. Check your connection and try again.","error");
  try{await loadEmployerJobs();}catch(refreshError){console.error("Employer jobs refresh failed:",refreshError);}
 }finally{
  buttons.forEach(b=>b.disabled=false);
 }
}
window.saveEmployerJob=saveEmployerJob;

function parseParagraphs(text){return String(text||"").split(/\n\s*\n|\n/).map(s=>s.trim()).filter(Boolean);}
function parseExperience(text){
 return parseParagraphs(text).map((block,i)=>{const lines=block.split("\n").map(x=>x.trim()).filter(Boolean);const head=(lines.shift()||"").split("|").map(x=>x.trim());return {title:head[0]||"",employer:head[1]||"",dates:head[2]||"",description:[head.slice(3).join(" | "),...lines].filter(Boolean).join("\n")};}).filter(x=>Object.values(x).some(v=>String(v).trim()));
}
function parseEducation(text){
 return parseParagraphs(text).map(block=>{const p=block.split("|").map(x=>x.trim());return {qualification:p[0]||"",institution:p[1]||"",year:p[2]||"",details:p.slice(3).join(" | ")};}).filter(x=>Object.values(x).some(v=>String(v).trim()));
}
function splitSkills(text){return [...new Set(String(text||"").split(/[,\n;]/).map(s=>s.trim()).filter(Boolean))];}
function profileHasData(p){
 if(!p)return false;
 const skills=Array.isArray(p.skills)?p.skills.filter(x=>String(x||"").trim()):[];
 const exp=Array.isArray(p.experience)?p.experience.filter(x=>x&&Object.values(x).some(v=>String(v||"").trim())):[];
 const edu=Array.isArray(p.education)?p.education.filter(x=>x&&Object.values(x).some(v=>String(v||"").trim())):[];
 return !!(String(p.summary||"").trim()||skills.length||exp.length||edu.length);
}
function profileSufficientForAI(p){
 if(!p||!p.data_confirmed_at)return false;
 const skills=Array.isArray(p.skills)?p.skills.filter(x=>typeof x==="string"&&x.trim().length>1):[];
 const exp=Array.isArray(p.experience)?p.experience.filter(x=>x&&[x.title,x.employer,x.dates,x.description].some(v=>String(v||"").trim())):[];
 const edu=Array.isArray(p.education)?p.education.filter(x=>x&&[x.qualification,x.degree,x.institution,x.school,x.year,x.details].some(v=>String(v||"").trim())):[];
 const hasWork=exp.some(x=>String(x.title||"").trim()&&String(x.employer||"").trim());
 return hasWork || (String(p.summary||"").trim().length>=80&&skills.length>=2) || (edu.length>0&&skills.length>=2);
}
function invalidateConfirmation(){$("confirmationBadge").textContent="Changes not confirmed";$("confirmCareerData").checked=false;confirmedCareerProfile=null;}
async function loadProfile(){
 if(!currentUser)return;
 const [pRes,cRes]=await Promise.all([
  client.from("profiles").select("full_name,country,preferred_language,industry,specialty,target_role").eq("id",currentUser.id).maybeSingle(),
  client.from("career_profiles").select("headline,summary,skills,experience,education,links,data_confirmed_at").eq("user_id",currentUser.id).maybeSingle()
 ]);
 if(pRes.error){$("profileMessage").textContent="Could not load basic profile: "+pRes.error.message;return;}
 if(pRes.data){const d=pRes.data;$("fullName").value=d.full_name||"";$("profileCountry").value=d.country||"";$("preferredLanguage").value=d.preferred_language||"en";$("industry").value=d.industry||"";$("specialty").value=d.specialty||"";$("targetRole").value=d.target_role||"";}
 if(cRes.error){invalidateConfirmation();$("profileMessage").textContent="Basic profile loaded; career details could not be loaded: "+cRes.error.message;return;}
 const c=cRes.data,links=c?.links&&typeof c.links==="object"?c.links:{};
 $("careerHeadline").value=c?.headline||"";$("careerSummary").value=c?.summary||"";
 $("careerSkills").value=Array.isArray(c?.skills)?c.skills.join("\n"):"";
 $("careerExperience").value=Array.isArray(c?.experience)?c.experience.map(x=>[x.title||"",x.employer||"",x.dates||"",x.description||""].filter(Boolean).join(" | ")).join("\n\n"):"";
 $("careerEducation").value=Array.isArray(c?.education)?c.education.map(x=>[x.qualification||x.degree||"",x.institution||x.school||"",x.year||"",x.details||""].filter(Boolean).join(" | ")).join("\n"):"";
 $("careerEmail").value=links.email||"";$("careerPhone").value=links.phone||"";$("careerLocation").value=links.location||"";
 $("careerLinkedin").value=links.linkedin||"";$("careerPortfolio").value=links.portfolio||"";$("careerGithub").value=links.github||"";$("careerBehance").value=links.behance||"";$("careerOrcid").value=links.orcid||"";$("careerResearchgate").value=links.researchgate||"";
 $("careerCertifications").value=Array.isArray(links.certifications)?links.certifications.join("\n"):"";
 $("careerLanguages").value=Array.isArray(links.languages)?links.languages.join("\n"):"";
 if(c?.data_confirmed_at&&profileSufficientForAI(c)){confirmedCareerProfile=c;$("confirmationBadge").textContent="Confirmed profile";$("confirmCareerData").checked=true;$("profileMessage").textContent="Confirmed career data loaded. Any edits require a new confirmation.";}
 else{invalidateConfirmation();$("confirmationBadge").textContent="Not confirmed";$("profileMessage").textContent=c?.data_confirmed_at?"Saved data needs more evidence. Add documented work experience or education and skills, then confirm again.":"Profile loaded. Review your career details and confirm them before using AI.";}
}
async function loadCandidateMarketplace(){
 if(!currentUser)return;
 const visibility=await client.from("candidate_visibility_settings").select("user_id,searchable_by_verified_employers,updated_at").eq("user_id",currentUser.id).maybeSingle();
 if(visibility.error){$("candidateVisibilityStatus").textContent="Could not load privacy settings: "+visibility.error.message;return;}
 $("candidateVisibilityToggle").checked=!!visibility.data?.searchable_by_verified_employers;
 $("candidateVisibilityStatus").textContent=visibility.data?.searchable_by_verified_employers
  ?"Your anonymized profile is marked as discoverable. Employer discovery is still locked until paid employer access and privacy safeguards are enabled."
  :"Your profile is currently hidden from employer discovery. Nothing is shared with employers.";
 const result=await client.from("candidate_contact_requests").select("id,status,created_at,expires_at").order("created_at",{ascending:false}).limit(50);
 const box=$("candidateInterviewRequests");
 if(result.error){box.textContent="Could not load interview invitations: "+result.error.message;return;}
 const rows=result.data||[];
 if(!rows.length){box.textContent="No interview invitations yet. Your identity and contact details remain private.";return;}
 const labels={pending:"Awaiting your review",accepted:"Accepted by you",rejected:"Declined by you",withdrawn:"Withdrawn",expired:"Expired"};
 box.innerHTML=rows.map(r=>{
  const date=r.created_at?new Date(r.created_at).toLocaleString():"Date unavailable";
  const expiry=r.expires_at?("<p class=\"small\">Invitation expires: "+escapeHTML(new Date(r.expires_at).toLocaleString())+"</p>"):"";
  const actions=r.status==="pending" && (!r.expires_at || new Date(r.expires_at).getTime()>Date.now()) ? "<div class=\\\"actions\\\"><button type=\\\"button\\\" onclick=\\\"respondCandidateRequest('"+escapeHTML(r.id)+"','accepted')\\\">Accept interview</button><button type=\\\"button\\\" class=\\\"secondary\\\" onclick=\\\"respondCandidateRequest('"+escapeHTML(r.id)+"','rejected')\\\">Decline</button></div>" : "";
  return "<article class=\\\"admin-report-card\\\"><strong>Interview invitation from a verified employer</strong><p class=\\\"admin-report-meta\\\">"+escapeHTML(date)+" · "+escapeHTML(labels[r.status]||"Status unavailable")+"</p><p>Company identity is hidden until paid candidate access is active. Your contact details and full CV have not been shared.</p>"+expiry+actions+"</article>";
 }).join("");
}
async function respondCandidateRequest(requestId,decision){
 if(!requireUser())return;
 if(!["accepted","rejected"].includes(decision))return;
 const result=await client.from("candidate_contact_requests").update({status:decision}).eq("id",requestId).eq("status","pending").select("id,status").maybeSingle();
 if(result.error)return msg("candidateVisibilityStatus","Could not update invitation: "+result.error.message,"error");
 if(!result.data)return msg("candidateVisibilityStatus","This invitation is no longer available or has expired. Refresh your invitations.","error");
 msg("candidateVisibilityStatus",decision==="accepted"?"You accepted the interview invitation. No personal details or CV have been shared. A separate approval will be required before any disclosure.":"You declined the interview invitation.","good");
 await loadCandidateMarketplace();
}
async function saveCandidateVisibility(){
 if(!requireUser())return;
 const enabled=$("candidateVisibilityToggle").checked;
 if(enabled){
  const profile=await client.from("career_profiles").select("data_confirmed_at").eq("user_id",currentUser.id).maybeSingle();
  if(profile.error||!profile.data?.data_confirmed_at){
   $("candidateVisibilityToggle").checked=false;
   return msg("candidateVisibilityStatus","Review and confirm your career profile before making an anonymized profile discoverable.","error");
  }
 }
 const saved=await client.from("candidate_visibility_settings").upsert({user_id:currentUser.id,searchable_by_verified_employers:enabled,updated_at:new Date().toISOString()},{onConflict:"user_id"});
 if(saved.error){$("candidateVisibilityToggle").checked=!enabled;return msg("candidateVisibilityStatus","Could not save your privacy setting: "+saved.error.message,"error");}
 await loadCandidateMarketplace();
 msg("candidateVisibilityStatus",enabled?"Your opt-in is saved. Your identity remains hidden; employer discovery is not active until the paid employer and privacy checks are implemented.":"Your profile is hidden from employer discovery.","good");
}
function normalizeOptionalProfileUrl(id){
 const raw=$(id).value.trim();if(!raw)return null;
 let url;try{url=new URL(raw);}catch(_){throw new Error("Please enter a complete professional link beginning with https://");}
 if(!["https:","http:"].includes(url.protocol)||!url.hostname.includes("."))throw new Error("Please enter a valid professional website URL.");
 return url.href;
}
async function confirmAndSaveCareerProfile(){
 if(!requireUser())return;
 if(!$("confirmCareerData").checked)return $("profileMessage").textContent="Please tick the confirmation checkbox after reviewing your details.";
 const experience=parseExperience($("careerExperience").value),education=parseEducation($("careerEducation").value),skills=splitSkills($("careerSkills").value);
 const headline=$("careerHeadline").value.trim(),summary=$("careerSummary").value.trim();
 let links;try{links={email:$("careerEmail").value.trim()||null,phone:$("careerPhone").value.trim()||null,location:$("careerLocation").value.trim()||null,linkedin:normalizeOptionalProfileUrl("careerLinkedin"),portfolio:normalizeOptionalProfileUrl("careerPortfolio"),github:normalizeOptionalProfileUrl("careerGithub"),behance:normalizeOptionalProfileUrl("careerBehance"),orcid:normalizeOptionalProfileUrl("careerOrcid"),researchgate:normalizeOptionalProfileUrl("careerResearchgate"),certifications:parseParagraphs($("careerCertifications").value),languages:parseParagraphs($("careerLanguages").value)};}catch(e){return $("profileMessage").textContent=e.message;}

 const career={user_id:currentUser.id,headline:headline||null,summary:summary||null,skills,experience,education,links,data_confirmed_at:new Date().toISOString(),updated_at:new Date().toISOString()};
 if(!profileSufficientForAI(career)){invalidateConfirmation();return $("profileMessage").textContent="Cannot confirm an AI-ready profile yet. Add a documented job title and employer, or a detailed summary with at least two skills, or education plus at least two skills.";}
 const basic={id:currentUser.id,full_name:$("fullName").value.trim()||null,country:$("profileCountry").value.trim()||null,preferred_language:$("preferredLanguage").value||"en",industry:$("industry").value.trim()||null,specialty:$("specialty").value.trim()||null,target_role:$("targetRole").value.trim()||null};
 const a=await client.from("profiles").upsert(basic,{onConflict:"id"});if(a.error){invalidateConfirmation();return $("profileMessage").textContent="Could not save basic profile: "+a.error.message;}
 const b=await client.from("career_profiles").upsert(career,{onConflict:"user_id"});if(b.error){invalidateConfirmation();return $("profileMessage").textContent="Could not save career data: "+b.error.message;}
 const verify=await client.from("career_profiles").select("headline,summary,skills,experience,education,links,data_confirmed_at").eq("user_id",currentUser.id).single();
 if(verify.error||!verify.data?.data_confirmed_at||!profileSufficientForAI(verify.data)){invalidateConfirmation();return $("profileMessage").textContent="Save could not be verified. "+(verify.error?.message||"");}
 confirmedCareerProfile=verify.data;$("confirmationBadge").textContent="Confirmed profile";$("profileMessage").textContent="Your reviewed career information, contact details, certifications and languages were saved and verified. AI tools can now check evidence for each task.";
}
async function extractCV(){
 if(!requireUser())return;
 const file=$("cvUpload").files?.[0];if(!file)return $("cvExtractMessage").textContent="Choose a CV file first.";
 const name=file.name.toLowerCase();$("cvExtractMessage").textContent="Extracting text locally in your browser...";
 try{
  let text="";
  if(name.endsWith(".pdf")){
   if(!window.pdfjsLib)throw new Error("PDF parser did not load. Refresh the page and try again.");
   const bytes=await file.arrayBuffer(),pdf=await pdfjsLib.getDocument({data:bytes}).promise;let pages=[];
   for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i),content=await page.getTextContent();const rows=new Map();
   for(const item of content.items){
    const y=Math.round(item.transform?.[5]||0);const x=item.transform?.[4]||0;
    if(!rows.has(y))rows.set(y,[]);rows.get(y).push({x,text:item.str||""});
   }
   const pageLines=[...rows.entries()].sort((a,b)=>b[0]-a[0]).map(([,parts])=>parts.sort((a,b)=>a.x-b.x).map(v=>v.text).join(" ").replace(/\s+/g," ").trim()).filter(Boolean);
   pages.push(pageLines.join("\n"));}
   text=pages.join("\n");
  }else if(name.endsWith(".docx")){
   if(!window.mammoth)throw new Error("DOCX parser did not load. Refresh the page and try again.");
   const result=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});text=result.value||"";
  }else if(name.endsWith(".doc")){
   throw new Error("Legacy .doc format is not supported reliably in-browser. Please save it as .docx or PDF, then upload the converted copy.");
  }else throw new Error("Please select a PDF or DOCX file.");
  if(!text.trim())throw new Error("No selectable text was found. This may be a scanned image PDF; use a text-based PDF or enter the details manually.");
  const sections=splitCVSections(text);
  // CV import intentionally replaces existing values when the CV contains a value.
  // Empty/unrecognised CV sections leave the current field untouched.
  const imported=[];
  const applyCVValue=(id,value,label)=>{
   if(value&&String(value).trim()){$(id).value=String(value).trim();imported.push(label);}
  };
  applyCVValue("fullName",sections.name,"Full name");
  applyCVValue("careerEmail",sections.email,"Email");
  applyCVValue("careerPhone",sections.phone,"Phone");
  applyCVValue("careerLinkedin",sections.linkedin,"LinkedIn");
  applyCVValue("careerLocation",sections.location,"Location");
  applyCVValue("careerSummary",sections.summary,"Summary");
  applyCVValue("careerHeadline",sections.headline,"Headline");
  applyCVValue("careerSkills",sections.skills,"Skills");
  applyCVValue("careerExperience",sections.experience,"Work experience");
  applyCVValue("careerEducation",sections.education,"Education");
  applyCVValue("careerCertifications",sections.certifications,"Certifications");
  applyCVValue("careerLanguages",sections.languages,"Languages");
  // Also prefill the free manual CV builder from the same locally extracted data.
  applyCVValue("cvName",sections.name,"Manual CV name");
  applyCVValue("cvEmail",sections.email,"Manual CV email");
  applyCVValue("cvLocation",sections.location,"Manual CV location");
  applyCVValue("cvRole",sections.headline,"Manual CV target role");
  applyCVValue("cvSummary",sections.summary,"Manual CV summary");
  applyCVValue("cvExperience",sections.experience,"Manual CV experience");
  applyCVValue("cvEducation",sections.education,"Manual CV education");
  applyCVValue("cvSkills",[sections.skills,sections.languages,sections.certifications].filter(Boolean).join("\\n"),"Manual CV skills, languages and certifications");
  if(typeof buildCV==="function")buildCV();
  $("cvExtractMessage").textContent=imported.length
   ? "CV data extracted and applied to these fields (replacing previous values where the CV contained data): "+imported.join(", ")+". Review every field carefully, correct any extraction errors, then tick the confirmation box and choose Confirm and Save Career Data. Nothing has been saved or sent yet."
   : "Text was extracted, but recognised profile sections were not found. Your existing fields were left unchanged. You can enter the details manually.";
  invalidateConfirmation();
 }catch(e){$("cvExtractMessage").textContent="CV extraction failed: "+e.message;}
 finally{$("cvUpload").value="";}
}
function splitCVSections(raw){
 const lines=String(raw||"").replace(/\r/g,"").replace(/[\u00a0\t]+/g," ").split("\n").map(x=>x.replace(/\s+/g," ").trim()).filter(Boolean);
 const norm=x=>x.toLowerCase().replace(/[&]/g,"and").replace(/[:：]/g,"").replace(/\s+/g," ").trim();
 const heads={summary:["personal profile","professional profile","professional summary","summary","profile"],skills:["key skills","skills","core skills","technical skills"],experience:["professional experience","work experience","employment history","experience"],education:["education","academic background","qualifications"],certifications:["certifications and training","certifications","training and certificates"],languages:["languages","language skills"],additional:["additional strengths","additional skills"]};
 const data={summary:[],skills:[],experience:[],education:[],certifications:[],languages:[],additional:[]};let section=null;
 for(const line of lines){const found=Object.entries(heads).find(([,names])=>names.includes(norm(line)));if(found){section=found[0];continue;}if(section)data[section].push(line);}
 const header=lines.slice(0,8);const email=(lines.join(" ").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)||[])[0]||"";
 const phone=(lines.join(" ").match(/\+?\d[\d ()-]{7,}\d/)||[])[0]||"";
 const linkedin=(lines.join(" ").match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s|]+/i)||[])[0]||"";
 const nameCandidates=lines.slice(0,12).filter(l=>
  l.length>=7&&l.length<=90&&!/@/.test(l)&&!/https?:|linkedin|\b(?:phone|email|mobile|address|curriculum vitae|resume|cv)\b/i.test(l)&&
  !/\d{3,}/.test(l)&&!/^\+?[\d ()-]+$/.test(l)
 );
 const name=nameCandidates.find(l=>/^[A-Z][A-Z .'-]{5,}$/.test(l))||
  nameCandidates.find(l=>/^[A-Z][a-z]+(?:[ '-][A-Z][a-z.'-]+){1,5}$/.test(l))||"";
 const contactLine=header.find(l=>/\b(Egypt|UAE|United Kingdom|USA|Canada|Saudi Arabia)\b/i.test(l)&&!/^linkedin/i.test(l))||"";
 const location=contactLine.split(/[|•]/)[0]?.trim()||"";
 const summary=data.summary.join(" ").trim();
 const expBlocks=[];let current=null;
 for(const line of data.experience){const startsDate=/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+20\d{2}|\b20\d{2}\s*[–—-]|\bPresent\b/i.test(line);
  if(startsDate||(!current&&/\s[–—-]\s/.test(line))){if(current)expBlocks.push(current);current=[line];}else if(current)current.push(line);else current=[line];}
 if(current)expBlocks.push(current);
 const experience=expBlocks.map(b=>{const first=b[0];const m=first.match(/^(.*?)\s*[|]\s*(.*?)\s*[|]\s*(.+)$/);let title="",employer="",dates="";
  if(m){title=m[1].trim();employer=m[2].trim();dates=m[3].trim();}else{const parts=first.split(/\s*[–—]\s*/);title=(parts.shift()||first).trim();const rest=parts.join(" — ");const dm=rest.match(/(.+?)\s*[|,]?\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)?\s*20\d{2}\s*[–—-]\s*(?:Present|Current|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)?\s*20\d{2}))/i);if(dm){employer=dm[1].trim();dates=dm[2].trim();}else employer=rest.trim();}
  return {title,employer,dates,description:b.slice(1).join(" ").trim()};}).filter(x=>x.title||x.employer||x.description);
 const education=data.education.map(l=>l.replace(/^Field:\s*/i,"Field: "));
 return {name,email,phone,linkedin,location,summary,headline:summary.split(/[.\n]/)[0]||"",skills:data.skills.join("\n"),experience:experience.map(x=>[x.title,x.employer,x.dates,x.description].join(" | ")).join("\n\n"),education:education.join("\n"),certifications:data.certifications.join("\n"),languages:data.languages.join("\n")};
}
function clearCVFile(){$("cvUpload").value="";$("cvExtractMessage").textContent="Selected file cleared. No CV file is stored.";}

const CAREER_TAXONOMY={
engineering:{
 "Civil & Structural Engineering":["Civil Engineer","Structural Engineer","Site Engineer","Geotechnical Engineer","Transportation Engineer","Quantity Surveyor","Construction Manager"],
 "Mechanical & Industrial Engineering":["Mechanical Engineer","HVAC Engineer","Maintenance Engineer","Industrial Engineer","Production Engineer","Mechatronics Engineer"],
 "Electrical & Electronics":["Electrical Engineer","Electronics Engineer","Power Systems Engineer","Instrumentation Engineer","Automation Engineer"],
 "Architecture & Building Services":["Architect","Architectural Designer","BIM Engineer","Interior Architect","Building Services Engineer"],
 "Project, Quality & Safety":["Project Engineer","Project Manager","QA QC Engineer","HSE Engineer","Planning Engineer"]
},
healthcare:{
 "Medicine & Clinical Care":["Physician","General Practitioner","Specialist Doctor","Surgeon","Emergency Medicine Doctor","Intensive Care Physician"],
 "Nursing & Patient Care":["Registered Nurse","Nurse","Nursing Assistant","Midwife","Patient Care Assistant"],
 "Laboratory, Diagnostics & Imaging":["Medical Laboratory Scientist","Medical Laboratory Technician","Pathologist","Radiographer","Medical Imaging Technologist","Sonographer"],
 "Physical, Sports & Rehabilitation Therapy":["Physical Therapist","Physiotherapist","Physiotherapy Assistant","Sports Therapist","Rehabilitation Therapist","Occupational Therapist","Speech Therapist"],
 "Massage, Spa & Wellness Therapy":["Massage Therapist","Massage Practitioner","Spa Therapist","Spa Practitioner","Hydrotherapist","Wellness Therapist","Beauty Therapist","Spa Manager"],
 "Mental & Behavioral Health":["Psychologist","Clinical Psychologist","Psychiatrist","Psychotherapist","Mental Health Counselor"],
 "Pharmacy & Clinical Support":["Pharmacist","Clinical Pharmacist","Pharmacy Technician","Medical Assistant","Dental Assistant"],
 "Hospital & Healthcare Management":["Hospital Manager","Healthcare Administrator","Clinical Operations Manager","Medical Receptionist","Patient Services Manager"],
 "Recreation & Therapeutic Activities":["Recreational Therapist","Therapeutic Recreation Specialist","Activities Therapist","Recreation Coordinator","Child Life Specialist"],
 "Nutrition & Public Health":["Dietitian","Nutritionist","Public Health Specialist","Epidemiologist"]
},
hospitality:{
 "Hotel & Resort Operations":["Hotel Manager","Resort Manager","Front Office Manager","Guest Relations Manager","Rooms Division Manager"],
 "Food & Beverage":["Restaurant Manager","Food and Beverage Manager","Chef","Sous Chef","Barista","Waiter"],
 "Spa, Wellness & Fitness":["Spa Manager","Spa Director","Spa Therapist","Massage Therapist","Fitness Manager","Personal Trainer"],
 "Recreation, Sports & Entertainment":["Recreation Manager","Recreation Therapist","Activities Manager","Sports Manager","Entertainment Manager","Kids Club Manager"],
 "Travel & Events":["Travel Consultant","Tour Guide","Event Manager","Tourism Manager","Reservations Agent"]
},
technology:{
 "Software & Web Development":["Software Engineer","Software Developer","Frontend Developer","Backend Developer","Full Stack Developer"],
 "Data, AI & Analytics":["Data Analyst","Data Scientist","Machine Learning Engineer","AI Engineer","BI Analyst"],
 "Cloud, Networks & Cybersecurity":["Cloud Engineer","DevOps Engineer","Network Engineer","Cybersecurity Analyst","System Administrator"],
 "Product, UX & IT Management":["Product Manager","UX Designer","IT Manager","Technical Support Engineer"]
},
business:{
 "Accounting & Finance":["Accountant","Financial Analyst","Finance Manager","Auditor","Payroll Specialist"],
 "Human Resources & Recruitment":["HR Manager","HR Specialist","Recruiter","Talent Acquisition Specialist","Training Manager"],
 "Administration & Operations":["Administrative Assistant","Operations Manager","Office Manager","Business Analyst","Procurement Specialist"],
 "Banking & Insurance":["Banker","Risk Analyst","Insurance Specialist","Compliance Officer"]
},
sales:{
 "Sales & Business Development":["Sales Manager","Sales Representative","Business Development Manager","Account Manager"],
 "Marketing & Communications":["Marketing Manager","Digital Marketing Specialist","SEO Specialist","Content Marketing Manager","Public Relations Specialist"]
},
education:{
 "Teaching & Academic":["Teacher","Lecturer","Professor","Academic Coordinator","School Principal"],
 "Training & Learning":["Corporate Trainer","Learning and Development Specialist","Instructional Designer"]
},
science:{
 "Laboratory & Research":["Research Scientist","Laboratory Technician","Research Assistant","Microbiologist","Biochemist"],
 "Environmental & Applied Science":["Environmental Scientist","Environmental Engineer","Food Scientist","Quality Control Analyst"]
},
transport:{
 "Logistics & Supply Chain":["Logistics Manager","Supply Chain Specialist","Warehouse Manager","Inventory Controller"],
 "Transport & Fleet":["Fleet Manager","Transport Manager","Driver","Shipping Coordinator"]
},
manufacturing:{
 "Production & Maintenance":["Production Supervisor","Maintenance Technician","Plant Manager","CNC Operator"],
 "Skilled Trades":["Electrician","Plumber","Welder","Carpenter","Automotive Technician"]
},
legal:{"Legal & Compliance":["Lawyer","Legal Counsel","Paralegal","Compliance Specialist"],"Public & Community Services":["Public Administrator","Social Worker","Community Officer"]},
creative:{"Design & Content":["Graphic Designer","UX Designer","Photographer","Video Editor"],"Media & Communications":["Journalist","Content Writer","Editor","Presenter"]},
agriculture:{"Agriculture & Animal Care":["Agronomist","Farm Manager","Veterinarian","Animal Care Technician"],"Environment & Sustainability":["Environmental Specialist","Sustainability Manager","Conservation Officer"]},
customer:{"Customer & Technical Support":["Customer Service Representative","Customer Support Specialist","Technical Support Specialist","Call Center Agent"]},
other:{"General & Cross-industry":["General Manager","Coordinator","Specialist","Consultant","Supervisor"]}
};
let careerSpecialtyOptions=[];
function updateCareerDepartments(){
 const field=$("careerField").value,dept=$("careerDepartment"),spec=$("careerSpecialty"),filter=$("careerSpecialtyFilter");
 dept.innerHTML='<option value="">Choose department</option>';spec.innerHTML='<option value="">Choose specialty</option>';
 spec.disabled=true;dept.disabled=!field;filter.value="";filter.disabled=true;careerSpecialtyOptions=[];
 $("careerSpecialtyCount").textContent="Choose a department to browse specialties";
 Object.keys(CAREER_TAXONOMY[field]||{}).forEach(name=>{const o=document.createElement("option");o.value=name;o.textContent=name;dept.append(o);});
}
function updateCareerSpecialties(){
 const field=$("careerField").value,department=$("careerDepartment").value,spec=$("careerSpecialty"),filter=$("careerSpecialtyFilter");
 careerSpecialtyOptions=CAREER_TAXONOMY[field]?.[department]||[];
 filter.value="";filter.disabled=!careerSpecialtyOptions.length;
 spec.disabled=!careerSpecialtyOptions.length;
 filterCareerSpecialties();
}
function filterCareerSpecialties(){
 const spec=$("careerSpecialty"),filter=$("careerSpecialtyFilter"),raw=(filter.value||"").trim(),q=raw.toLocaleLowerCase();
 const previous=spec.value;
 const matches=careerSpecialtyOptions.filter(name=>name.toLocaleLowerCase().includes(q));
 spec.innerHTML='<option value="">'+(matches.length?'Choose specialty':'No matching specialty')+'</option>';
 matches.forEach(name=>{const o=document.createElement("option");o.value=name;o.textContent=name;spec.append(o);});
 spec.disabled=!careerSpecialtyOptions.length;
 if(matches.includes(previous)&&!q)spec.value=previous;
 $("careerSpecialtyCount").textContent=q?matches.length+" matching specialties — search keyword: "+raw:"Showing "+careerSpecialtyOptions.length+" specialties";
 // This field only filters the specialty dropdown. It must never
 // overwrite the actual job-search keyword with a partial fragment.
}
function applyCareerSpecialty(){const v=$("careerSpecialty").value;if(v){$("keyword").value=v;$("careerSpecialtyFilter").value=v;}}
window.updateCareerDepartments=updateCareerDepartments;window.updateCareerSpecialties=updateCareerSpecialties;window.filterCareerSpecialties=filterCareerSpecialties;window.applyCareerSpecialty=applyCareerSpecialty;

let jobsCurrentPage=1,jobsTotalPages=1,jobsPageSize=20,jobsSearchParams=null,lastSearchDiagnostics=[],lastSearchWarnings=[];
function renderJobsPage(page=1){
 jobsTotalPages=Math.max(1,Math.ceil(allSearchJobs.length/Math.max(1,jobsPageSize)));
 jobsCurrentPage=Math.min(jobsTotalPages,Math.max(1,Number(page)||1));
 const from=(jobsCurrentPage-1)*jobsPageSize;
 lastJobs=allSearchJobs.slice(from,from+jobsPageSize);
 renderJobs(lastJobs);fillAIJobOptions();
 $("resultsSummary").textContent=allSearchJobs.length
  ? `Showing ${from+1}–${from+lastJobs.length} of ${allSearchJobs.length} matching opportunities`
  : "No matching opportunities found.";
 renderJobsPagination();
}
async function searchJobs(page=1){
 const typedKeyword=$("keyword").value.trim(),selectedSpecialty=$("careerSpecialty")?.value||"",selectedDepartment=$("careerDepartment")?.value||"",selectedField=$("careerField")?.value||"",keyword=typedKeyword||selectedSpecialty||selectedDepartment||selectedField,country=$("country").value.trim(),work_mode=$("workMode")?.value||"Any Work Mode",experience=$("experience").value,date_range_days=Number($("jobDateRange")?.value||28);
 if(!keyword)return msg("searchMessage","Choose a career field and specialty, or type a job title in the open field.","error");
 jobsCurrentPage=1;jobsPageSize=Number($("jobsPageSize")?.value||20);
 jobsSearchParams={keyword,country,work_mode,experience,date_range_days,career_field:selectedField,department:selectedDepartment,specialty:selectedSpecialty};
 const b=$("searchButton");b.disabled=true;
 const searchController=new AbortController();
 const searchTimeout=setTimeout(()=>searchController.abort(),30000);
 allSearchJobs=[];lastJobs=[];
 msg("searchMessage","Searching all available matching jobs...");
 $("results").innerHTML="";$("jobsPagination").classList.add("hidden");
 try{
  // Fetch one bounded, unified result set; pagination happens only after all sources
  // (including verified employer vacancies) have been merged and sorted.
  const selectedCountries=country.split(/[;|]/).map(value=>value.trim()).filter(Boolean);
  if(selectedCountries.length>5)throw new Error("Search up to five countries at a time. Use Worldwide for a broader global search.");
  const searchPayloads=selectedCountries.length>1
   ? selectedCountries.map(selectedCountry=>({...jobsSearchParams,country:selectedCountry,page:1,page_size:200}))
   : [{...jobsSearchParams,page:1,page_size:200}];
  const searchResponses=await Promise.all(searchPayloads.map(async payload=>{
   const {data,error}=await client.functions.invoke(FUNCTION_NAME,{body:payload,signal:searchController.signal});
   if(error)throw error;
   if(!data?.success)throw new Error(data?.message||"Search failed.");
   return data;
  }));
  const data=searchResponses[0];
  lastSearchDiagnostics=searchResponses.flatMap(response=>response.source_diagnostics||[]);
  lastSearchWarnings=[...new Set(searchResponses.flatMap(response=>response.warnings||[]))];
  const publicJobs=searchResponses.flatMap(response=>response.jobs||[])
   .filter(job=>searchResponses.some(response=>response.work_mode===work_mode)||jobMatchesWorkMode(job,work_mode));
  const employerFeed=await client.from("employer_jobs")
   .select("id,title,description,country,city,work_mode,employment_type,experience_level,skills,created_at,published_at,employer_organizations(display_name)")
   .eq("status","published").order("published_at",{ascending:false}).limit(250);
  let internal=[];
  if(!employerFeed.error){
   const normalizeTerm=value=>String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
   const query=normalizeTerm(keyword),terms=query.split(/\s+/).filter(x=>x.length>1);
   const roleAliasGroups=[
    {test:/^(therapist|therapy|therapists|therapies)$/,values:["therapist","therapy","physical therapist","physiotherapist","massage therapist","spa therapist","occupational therapist","recreational therapist","speech therapist","psychotherapist","sports therapist","rehabilitation therapist","hydrotherapist","beauty therapist","wellness therapist"]},
    {test:/^(physio|physiotherapist|physiotherapy|physical therapist|physical therapy)$/,values:["physiotherapist","physiotherapy","physical therapist","physical therapy","sports therapist","rehabilitation therapist"]},
    {test:/^(nurse|nursing)$/,values:["nurse","nursing","registered nurse","staff nurse","nursing assistant"]},
    {test:/^(engineer|engineering)$/,values:["engineer","engineering"]},
    {test:/^(accountant|accounting)$/,values:["accountant","accounting","financial accountant"]},
    {test:/^(product manager|product management|product owner)$/,values:["product manager","product management","product owner"]},
    {test:/^(hotel manager|hospitality)$/,values:["hotel manager","hospitality manager","hotel operations manager","resort manager","guest services manager"]}
   ];
   const roleAliases=roleAliasGroups.find(group=>group.test.test(query))?.values||[];
   const requestedCountries=country.split(/[;|]/).map(value=>normalizeTerm(value)).filter(Boolean);
   const countryAliases={"usa":"united states","us":"united states","uk":"united kingdom","uae":"united arab emirates"};
   const canonicalCountry=value=>countryAliases[normalizeTerm(value)]||normalizeTerm(value);
   internal=(employerFeed.data||[]).filter(j=>{
    const publishedAt=j.published_at||j.created_at;
    const publishedMs=publishedAt?new Date(publishedAt).getTime():NaN;
    if(!Number.isFinite(publishedMs)||publishedMs<Date.now()-date_range_days*86400000||publishedMs>Date.now()+86400000)return false;
    const title=normalizeTerm(j.title),skills=normalizeTerm((j.skills||[]).join(" ")),description=normalizeTerm(j.description||"");
    const titleTokens=title.split(" "),skillTokens=skills.split(" "),descriptionTokens=description.split(" ");
    const roleMatch=roleAliases.length
     ? roleAliases.some(alias=>title.includes(normalizeTerm(alias))||skills.includes(normalizeTerm(alias))||description.includes(normalizeTerm(alias)))
     : (terms.length>0&&(
        terms.every(term=>titleTokens.includes(term))||
        terms.every(term=>skillTokens.includes(term))||
        terms.every(term=>titleTokens.includes(term)||skillTokens.includes(term)||descriptionTokens.includes(term))
       ));
    const mode=normalizeTerm(j.work_mode);
     const countryParts=[j.country,j.city].filter(Boolean).map(canonicalCountry);
     const countryMatch=!requestedCountries.length||requestedCountries.some(requested=>countryParts.includes(canonicalCountry(requested)));
     const workModeMatch=work_mode==="Any Work Mode"||
      (work_mode==="Remote"?mode.includes("remote"):
       work_mode==="Hybrid"?mode.includes("hybrid"):
       work_mode==="On-site"?["on site","onsite","office"].includes(mode):true);
     const titleScore=roleAliases.some(alias=>title.includes(normalizeTerm(alias)))?180:(title.includes(query)?150:0);
     const skillScore=roleAliases.some(alias=>skills.includes(normalizeTerm(alias)))?95:(terms.filter(term=>skillTokens.includes(term)).length*12);
     const descriptionScore=roleAliases.some(alias=>description.includes(normalizeTerm(alias)))?35:(terms.filter(term=>descriptionTokens.includes(term)).length*3);
     j.__searchScore=titleScore||skillScore||descriptionScore;
     return roleMatch&&countryMatch&&workModeMatch;
   }).map(j=>({
    ...j,company:j.employer_organizations?.display_name||"Verified employer",
    source:"Global Career AI · Verified Employer",
    location:[j.city,j.country].filter(Boolean).join(", "),
    is_remote:normalizeTerm(j.work_mode)==="remote",
    posted_at:j.published_at||j.created_at||null,
    apply_url:j.application_url||j.apply_url||null,
    url:j.application_url||j.apply_url||null,
    type:j.employment_type?[j.employment_type]:[]
   }));
  }else console.warn("Employer vacancy feed unavailable:",employerFeed.error.message);
  const combined=[...publicJobs,...internal];
  const seen=new Set();
  allSearchJobs=combined.filter(j=>{
   const identity=j.id?String(j.id):[normalizeTerm(j.title),normalizeTerm(j.company),canonicalSafeCountry(j.country),normalizeTerm(j.location)].join("|");
   if(seen.has(identity))return false;seen.add(identity);return true;
  });
  function canonicalSafeCountry(value){
   return String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
  }
  allSearchJobs.sort((a,b)=>{
    const scoreDiff=Number(b.relevance_score??b.__searchScore??0)-Number(a.relevance_score??a.__searchScore??0);
    if(scoreDiff)return scoreDiff;
    const ad=new Date(a.posted_at||a.published_at||a.created_at||0).getTime()||0;
    const bd=new Date(b.posted_at||b.published_at||b.created_at||0).getTime()||0;
    return bd-ad;
   });
   renderJobsPage(1);
  const remaining=data.remaining_free===-1?"Unlimited (subscription)":data.remaining_free;
  const visitorNotice=data.access==="guest_preview"?" Visitor mode does not limit job discovery; registration is only needed to unlock full details and original application links.":"";
  if(allSearchJobs.length){
   msg("searchMessage",`Found ${allSearchJobs.length} matching opportunities.${visitorNotice}${data.access==="guest_preview"?"":` Free opportunities remaining: ${remaining}.`}`,"good");
  }else{
   const activeSources=lastSearchDiagnostics.filter(item=>item.status==="jobs_found").length;
   const warningText=lastSearchWarnings.length?" Source notes: "+lastSearchWarnings.slice(0,2).join("; "):"";
   msg("searchMessage",`No matching opportunities were returned for this search. Searching is free; sign-in does not unlock additional search results. Try a related job title or broaden the selected date/location filters.${visitorNotice} ${activeSources} source(s) returned usable listings before relevance and filter checks.${warningText}`,"");
  }
 }catch(e){
  const reason=searchController.signal.aborted?"Search timed out after 30 seconds. Please try again; a source may be responding slowly.":(e.message||"Please try again.");
  if(e?.context&&typeof e.context.json==="function"){try{const detail=await e.context.json();if(detail?.code==="search_rate_limited")msg("searchMessage",detail.message||"Too many searches. Please wait before trying again.","error");else msg("searchMessage","Search error: "+reason,"error");}catch{msg("searchMessage","Search error: "+reason,"error");}}
  else msg("searchMessage","Search error: "+reason,"error");
 }finally{clearTimeout(searchTimeout);b.disabled=false;}
}
function renderJobsPagination(){
 const box=$("jobsPagination");box.innerHTML="";
 if(jobsTotalPages<=1){box.classList.add("hidden");return;}
 box.classList.remove("hidden");
 const add=(label,page,disabled=false,active=false)=>{const b=document.createElement("button");b.type="button";b.textContent=label;b.disabled=disabled;if(active)b.classList.add("active");b.onclick=()=>renderJobsPage(page);box.append(b);};
 add("« Previous",jobsCurrentPage-1,jobsCurrentPage<=1);
 const first=Math.max(1,jobsCurrentPage-2),last=Math.min(jobsTotalPages,jobsCurrentPage+2);
 if(first>1){add("1",1,false,jobsCurrentPage===1);if(first>2){const dots=document.createElement("span");dots.textContent="…";box.append(dots);}}
 for(let p=first;p<=last;p++)add(String(p),p,false,p===jobsCurrentPage);
 if(last<jobsTotalPages){if(last<jobsTotalPages-1){const dots=document.createElement("span");dots.textContent="…";box.append(dots);}add(String(jobsTotalPages),jobsTotalPages,false,jobsCurrentPage===jobsTotalPages);}
 add("Next »",jobsCurrentPage+1,jobsCurrentPage>=jobsTotalPages);
 const info=document.createElement("span");info.className="page-info";info.textContent=`Page ${jobsCurrentPage} of ${jobsTotalPages}`;box.append(info);
}
function changeJobsPageSize(){jobsPageSize=Number($("jobsPageSize").value||20);if(jobsSearchParams)renderJobsPage(1);}
function searchJobsInMarket(market){
 if(market==="Remote"){
  $("country").value="";$("workMode").value="Remote";
 }else if(market==="Worldwide"){
  $("country").value="";$("workMode").value="Any Work Mode";
 }else{
  $("country").value=market;$("workMode").value="Any Work Mode";
 }
 if(!$("keyword").value.trim()){
  msg("searchMessage","Choose a job title or keyword, then select a market to search.","error");
  $("keyword").focus();return;
 }
 searchJobs(1);
}
function fillAIJobOptions(){
 const select=$("aiSelectedJob");if(!select)return;const previous=select.value;select.innerHTML="";
 if(!currentUser){const o=document.createElement("option");o.value="";o.textContent="Sign in to select a job for AI tools";select.append(o);return;}
 const validJobs=lastJobs.filter(j=>uuidOK(j.id));
 if(!validJobs.length){const o=document.createElement("option");o.value="";o.textContent="No selectable jobs. Search again.";select.append(o);return;}
 const first=document.createElement("option");first.value="";first.textContent="Choose a job";select.append(first);
 for(const j of validJobs){const o=document.createElement("option");o.value=j.id;o.textContent=[j.title||"Untitled job",j.company||"Company not specified",j.location||"Location not specified"].join(" — ");select.append(o);}
 if(validJobs.some(j=>j.id===previous))select.value=previous;
}
async function generateStandaloneJobAI(action){
 if(!["cover_letter","interview_prep"].includes(action))return;
 if(!requireUser())return;
 const jobId=$("aiSelectedJob")?.value;if(!uuidOK(jobId))return msg("jobAIOutput","Please search for jobs and select a current job first.","error");
 if(!hasAIConsent(action))return msg("jobAIOutput","Please give consent for this specific AI service before continuing.","error");
 const button=$(action==="cover_letter"?"standaloneCoverButton":"standaloneInterviewButton");if(button?.disabled)return;
 const originalText=button?.textContent||"";
 if(button){button.disabled=true;button.setAttribute("aria-busy","true");button.textContent=action==="cover_letter"?"Generating...":"Preparing...";}
 msg("jobAIOutput",action==="cover_letter"?"Generating your tailored cover letter...":"Preparing interview questions and answer frameworks...");
 try{const result=await callAITool(action,jobId,{output_language:$("jobAIOutputLanguage")?.value||"auto"});msg("jobAIOutput",result+"\n\nPlease verify every detail before using this result.","good");await loadAIHistory();}
 catch(error){msg("jobAIOutput","AI generation failed: "+(error?.message||"Please try again."),"error");}
 finally{if(button){button.disabled=false;button.textContent=originalText;button.removeAttribute("aria-busy");}}
}
async function applyToEmployerJob(jobId){
 if(!requireUser())return;
 const cover=window.prompt("Add a short cover letter (optional):","")||"";
 const profileResult=await client.from("career_profiles").select("headline,summary,skills,experience,education,data_confirmed_at").eq("user_id",currentUser.id).maybeSingle();
 if(profileResult.error)return msg("searchMessage","Could not load your profile: "+profileResult.error.message,"error");
 const profile=profileResult.data;
 const share=!!profile?.data_confirmed_at&&window.confirm("Would you like to share your confirmed professional profile (headline, summary, skills and experience) with this employer as part of your application? Your contact details will not be shared.");
 const snapshot=share?{headline:profile.headline||"",summary:profile.summary||"",skills:profile.skills||[],experience:profile.experience||[],education:profile.education||[]}:null;
 const inserted=await client.from("employer_job_applications").insert({employer_job_id:jobId,candidate_user_id:currentUser.id,status:"submitted",cover_letter:cover.trim()||null,profile_shared:share,profile_snapshot:snapshot});
 if(inserted.error){
  msg("searchMessage",inserted.error.code==="23505"?"You have already applied for this vacancy.":"Could not submit your application: "+inserted.error.message,"error");
  return;
 }
 msg("searchMessage","Your application was submitted to the verified employer. You can manage your application status in your account.","good");
}
window.applyToEmployerJob=applyToEmployerJob;

function renderJobs(jobs){
 const box=$("results");box.innerHTML="";if(!jobs.length){
  const note=document.createElement("p");note.textContent=currentUser?"No matching listings were found in the connected feeds. You can also search these platforms directly; their results open on the original platform.":"No matching listings were found in the connected feeds for this search.";
  const links=document.createElement("div");links.className="actions";
  const keyword=jobsSearchParams?.keyword||$("keyword").value.trim();
  const country=jobsSearchParams?.country||$("country").value.trim();
  const li=new URL("https://www.linkedin.com/jobs/search/");li.searchParams.set("keywords",keyword);if(country&&!/^(remote|worldwide|anywhere|global)$/i.test(country))li.searchParams.set("location",country);
  const indeed=new URL("https://www.indeed.com/jobs");indeed.searchParams.set("q",keyword);if(country&&!/^(remote|worldwide|anywhere|global)$/i.test(country))indeed.searchParams.set("l",country);
  for(const [label,url] of [["Search LinkedIn Jobs",li.toString()],["Search Indeed Jobs",indeed.toString()]]){
   const a=document.createElement("a");a.href=url;a.target="_blank";a.rel="noopener noreferrer";a.className="button secondary";a.textContent=label;links.append(a);
  }
  if(currentUser)box.append(note,links);else box.append(note);
  if(lastSearchDiagnostics.length){
   const diag=document.createElement("p");diag.className="small muted";
   const failed=lastSearchDiagnostics.filter(item=>["request_failed","invalid_response","approval_required"].includes(item.status));
   const usable=lastSearchDiagnostics.filter(item=>item.status==="jobs_found");
   diag.textContent=`Search diagnostics: ${usable.length} sources returned listings; ${failed.length} sources were unavailable or restricted. Registration does not change these search results.`;
   box.append(diag);
  }
  return;
}
 for(const j of jobs){
  if(j.is_employer_job){
   const card=document.createElement("article");card.className="job";
   const title=document.createElement("h3");title.textContent=j.title||"Employer vacancy";
   const meta=document.createElement("p");meta.className="job-company";meta.textContent=[j.company,j.city,j.country,j.work_mode,j.employment_type?.replaceAll("_"," ")].filter(Boolean).join(" · ");
   const desc=document.createElement("p");desc.textContent=String(j.description||"").replace(/<[^>]*>/g," ").replace(/\\s+/g," ").slice(0,320);
   const badge=document.createElement("span");badge.className="trust-label official";badge.textContent="Verified employer · Posted on Global Career AI";
   const actions=document.createElement("div");actions.className="actions";
   const apply=document.createElement("button");apply.type="button";apply.textContent=currentUser?"Apply to this job":"Sign in to apply";apply.onclick=()=>currentUser?applyToEmployerJob(j.id):toggleAccountDrawer();
   actions.append(apply);card.append(title,meta,badge,desc,actions);box.append(card);continue;
  }
  if(!currentUser){
   const card=document.createElement("article");card.className="job preview-job";
   const title=document.createElement("h3");title.textContent=j.title||"Untitled opportunity";
   const meta=document.createElement("p");meta.textContent=[j.company||"Employer not specified",j.location||j.country||"Location not specified",j.is_remote?"Remote":"",j.date_status==="recently_verified_date_unknown"?"Publication date not provided · recently verified":""].filter(Boolean).join(" · ");
   const desc=document.createElement("p");desc.textContent=(j.description||"").replace(/<[^>]*>/g," ").slice(0,220);
   const source=document.createElement("p");source.className="small";const sourceLabels={"Germany Karriere.NRW Open Data":"Karriere.NRW / Land NRW (2026)","Spain ECYL Open Vacancies":"Junta de Castilla y León / ECYL"};source.textContent="Source: "+(sourceLabels[j.source]||j.source||"Connected job source");
   const cta=document.createElement("button");cta.type="button";cta.className="secondary";cta.textContent="Register to view details and apply";
   cta.onclick=()=>{msg("authMessage","Create an account or sign in to unlock full job details and original application links.");$("account").scrollIntoView({behavior:"smooth",block:"start"});};
   card.append(title,meta,desc,source,cta);box.append(card);continue;
  }
  const originalApplyUrl=j.apply_url||j.url||j.source_url;
  if(!originalApplyUrl||safeUrl(originalApplyUrl)==="#")continue;
  const card=document.createElement("article");card.className="job";
  const heading=document.createElement("div");heading.className="job-card-heading";
  const title=document.createElement("h3");title.textContent=j.title||j.job_title||"Untitled job";
  const postedRaw=j.source_published_at||j.published_at||j.created_at;
  const posted=document.createElement("span");posted.className="job-posted";
  if(postedRaw&&!Number.isNaN(Date.parse(postedRaw)))posted.textContent="Posted "+new Date(postedRaw).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"});
  else if(j.date_status==="recently_verified_date_unknown")posted.textContent="Publication date not provided · recently verified";
  heading.append(title);if(posted.textContent)heading.append(posted);
  const companyName=j.company||j.company_name||j.employer||"Company not specified";
  const meta=document.createElement("p");meta.className="job-company";
  const metaParts=[companyName,j.city||j.location||"Location not specified"];
  if(j.country&&!metaParts.some(v=>String(v).toLowerCase().includes(String(j.country).toLowerCase())))metaParts.push(j.country);
  if(j.is_remote)metaParts.push("Remote");meta.textContent=metaParts.join(" · ");
  const desc=document.createElement("p");desc.textContent=(j.description||"").replace(/<[^>]*>/g," ").replace(/\\s+/g," ").slice(0,300);
  const displayValue=(value)=>{if(value==null)return "";if(typeof value==="string"||typeof value==="number")return String(value);if(Array.isArray(value))return value.map(displayValue).filter(Boolean).join(", ");if(typeof value==="object")return displayValue(value.label??value.name??value.value??value.title??value.text??"");return "";};
  const facts=document.createElement("div");facts.className="job-facts";
  const addFact=(label,value,kind="")=>{const textValue=displayValue(value).trim();if(!textValue)return;const fact=document.createElement("span");fact.className="job-fact"+(kind?" "+kind:"");fact.textContent=label+": "+textValue;facts.append(fact);};
  const salaryMin=j.salary_min, salaryMax=j.salary_max, currency=j.salary_currency||j.currency||"";
  if(currency&&(salaryMin!=null||salaryMax!=null)){
   const fmt=v=>typeof v==="number"?new Intl.NumberFormat(undefined,{maximumFractionDigits:0}).format(v):displayValue(v);
   const range=salaryMin!=null&&salaryMax!=null?fmt(salaryMin)+" – "+fmt(salaryMax):fmt(salaryMin??salaryMax);
   addFact("Salary",range+" "+currency,"salary");
  }
  addFact("Employment",j.employment_type||j.type);
  addFact("Experience",j.experience_level);
  if(j.is_remote)addFact("Work mode","Remote");
  addFact("Skills",j.skills);
  const sourceName=displayValue(j.source||j.source_name).trim();
  const typeValues=(Array.isArray(j.type)?j.type:[j.type]).map(displayValue).filter(Boolean);
  const tagValues=[...new Set([sourceName,...typeValues].filter(Boolean))];
  const tags=document.createElement("div");for(const t of tagValues){const s=document.createElement("span");s.className="tag";s.textContent=t;tags.append(s);}
  const sourceKey=sourceName.toLowerCase().replace(/[^a-z0-9]/g,"");
  const isOfficialEmploymentPortal=["swedenplatsbanken","usajobs"].includes(sourceKey);
  const trust=document.createElement("div");trust.className="job-trust";
  const trustBadge=document.createElement("span");trustBadge.className="trust-label"+(isOfficialEmploymentPortal?" official":"");trustBadge.textContent=isOfficialEmploymentPortal?"Official employment portal source":"External job source";
  const employerBadge=document.createElement("span");employerBadge.className="trust-label warning";employerBadge.textContent=j.company?"Employer named in listing · not independently verified":"Employer not independently verified";
  const urlIsHttps=/^https:\/\//i.test(originalApplyUrl);
  const linkBadge=document.createElement("span");linkBadge.className="trust-label"+(urlIsHttps?"":" warning");linkBadge.textContent=urlIsHttps?"HTTPS connection":"Non-HTTPS link · use caution";
  const linkCheckLabels={reachable:"Application link checked · reachable",redirected:"Application link checked · redirected",not_found:"Application link check · page not found",access_blocked:"Application link check · access blocked",server_error:"Application link check · server error",invalid_url:"Application link check · invalid URL",check_error:"Application link check · inconclusive"};
  const linkCheckBadge=j.apply_link_status&&j.apply_link_status!=="not_checked"?document.createElement("span"):null;
  if(linkCheckBadge){linkCheckBadge.className="trust-label"+(["not_found","invalid_url"].includes(j.apply_link_status)?" warning":"");linkCheckBadge.textContent=linkCheckLabels[j.apply_link_status]||"Application link check · status unknown";if(j.apply_link_checked_at)linkCheckBadge.title="Last checked: "+new Date(j.apply_link_checked_at).toLocaleString();}
  const trustText=document.createElement("p");trustText.textContent=(isOfficialEmploymentPortal?"This vacancy was retrieved from an official public employment portal. The employer may be a private company; portal publication does not mean the employer is government-owned or independently verified by Global Career AI. ":"This listing was retrieved from an external job source and has not been independently verified by Global Career AI. ")+"The application button opens the supplied application URL, which may be hosted by the employer or a recruitment platform. Visa sponsorship and work-permit eligibility are not confirmed unless explicitly stated in the original listing. Verify details before paying fees or sharing sensitive documents.";
  trust.append(trustBadge,employerBadge,linkBadge);if(linkCheckBadge)trust.append(linkCheckBadge);trust.append(trustText);
  const actions=document.createElement("div");actions.className="actions";const apply=document.createElement("a");apply.href=safeUrl(originalApplyUrl);apply.target="_blank";apply.rel="noopener noreferrer";apply.className="button";apply.textContent="Apply at original source";
  const save=document.createElement("button");save.className="green";save.textContent="Save Job";save.onclick=()=>saveJob(j);
  const track=document.createElement("button");track.className="secondary";track.textContent="Track Job";track.onclick=()=>trackJob(j);
  const valid=uuidOK(j.id);const aiStatus=document.createElement("div");aiStatus.className="notice small";aiStatus.setAttribute("aria-live","polite");aiStatus.hidden=true;
  const cover=document.createElement("button");cover.type="button";cover.className="ai-button";cover.textContent="AI Cover Letter";cover.disabled=!valid;cover.dataset.jobId=valid?j.id:"";cover.onclick=()=>generateAITool("cover_letter",j.id,cover,aiStatus);
  const interview=document.createElement("button");interview.type="button";interview.className="ai-button secondary";interview.textContent="Interview Prep";interview.disabled=!valid;interview.dataset.jobId=valid?j.id:"";interview.onclick=()=>generateAITool("interview_prep",j.id,interview,aiStatus);
  actions.append(apply,save,track,cover,interview);
  const report=document.createElement("details");report.className="report-box";
  const reportTitle=document.createElement("summary");reportTitle.textContent="Report this listing";
  const reportForm=document.createElement("form");
  const reasonLabel=document.createElement("label");reasonLabel.textContent="Why are you reporting this job?";
  const reason=document.createElement("select");reason.required=true;
  for(const [value,label] of [["","Choose a reason"],["fake_or_scam","Possible scam or fake job"],["broken_or_wrong_link","Broken or incorrect application link"],["expired_or_filled","Expired or already filled"],["misleading_details","Misleading job details"],["duplicate_listing","Duplicate listing"],["other","Other concern"]]){const option=document.createElement("option");option.value=value;option.textContent=label;reason.append(option);}
  const detailsLabel=document.createElement("label");detailsLabel.textContent="Additional details (optional)";
  const details=document.createElement("textarea");details.maxLength=2000;details.placeholder="Describe what looks incorrect or suspicious.";
  const reportStatus=document.createElement("p");reportStatus.className="report-status";reportStatus.textContent="Reports are reviewed by the Global Career AI team. Please sign in to submit.";
  const submit=document.createElement("button");submit.type="submit";submit.className="danger";submit.textContent="Submit report";
  reportForm.append(reasonLabel,reason,detailsLabel,details,submit,reportStatus);
  reportForm.onsubmit=async ev=>{ev.preventDefault();if(!requireUser())return;if(!reason.value)return;submit.disabled=true;reportStatus.textContent="Submitting your report...";
   const payload={job_id:uuidOK(j.id)?j.id:null,reporter_user_id:currentUser.id,reason:reason.value,details:details.value.trim()||null,reported_job_title:String(j.title||"Untitled job").slice(0,300),reported_company:String(j.company||j.employer||"").slice(0,300)||null,reported_url:safeUrl(originalApplyUrl)==="#"?null:safeUrl(originalApplyUrl)};
   const {error}=await client.from("job_listing_reports").insert(payload);
   if(error){reportStatus.textContent="Could not submit report: "+error.message;submit.disabled=false;return;}
   reportStatus.textContent="Thank you. Your report was submitted for review.";submit.disabled=true;reason.disabled=true;details.disabled=true;
  };
  report.append(reportTitle,reportForm);
  card.append(heading,meta,desc,facts,tags,trust,actions,aiStatus,report);box.append(card);
 }
}

async function submitEmployerComplaint(payload){
 if(!requireUser())throw new Error("Sign in is required to submit a confidential complaint.");
 const {data,error}=await client.functions.invoke("job-report-review",{body:{action:"submit_employer_complaint",...payload}});
 if(error){let message=error.message||"Complaint submission failed.";try{const body=await error.context?.json?.();if(body?.error)message=body.error;}catch(_){}throw new Error(message);}
 if(data?.error)throw new Error(data.error);
 return data;
}
function initEmployerComplaintForm(){
 const form=$("employerComplaintForm");if(!form||form.dataset.bound==="true")return;
 form.dataset.bound="true";
 form.onsubmit=async ev=>{
  ev.preventDefault();
  if(!requireUser())return;
  const button=form.querySelector('button[type="submit"]'),status=$("employerComplaintSubmitMessage");
  const payload={
   company_name:$("complaintCompanyName").value.trim(),complaint_type:$("complaintType").value,
   job_title:$("complaintJobTitle").value.trim()||null,job_url:$("complaintJobUrl").value.trim()||null,
   details:$("complaintDetails").value.trim(),requested_amount:$("complaintRequestedAmount").value||null,
   requested_currency:$("complaintCurrency").value.trim()||null,evidence_url:$("complaintEvidenceUrl").value.trim()||null
  };
  if(!$("complaintTruthConfirm").checked){status.textContent="Please confirm that the report is truthful and submitted in good faith.";return;}
  button.disabled=true;status.textContent="Submitting confidential report...";
  try{
   const result=await submitEmployerComplaint(payload);
   status.textContent="Report submitted. Reference: "+result.complaint.id+". Our team will review it.";
   form.reset();
  }catch(error){status.textContent=error.message||"Could not submit report."; }
  finally{button.disabled=false;}
 };
}
function isSiteAdmin(){return !!currentUser && currentUser.app_metadata?.role==="admin";}
function isSuperAdmin(){return isSiteAdmin() && currentUser.app_metadata?.admin_level==="super_admin";}
function syncAdminUI(){
 const allowed=isSiteAdmin(),superAllowed=isSuperAdmin();
 $("adminNavLink")?.classList.toggle("hidden",!allowed);
 $("adminReports")?.classList.toggle("hidden",!allowed);
 $("adminManagement")?.classList.toggle("hidden",!superAllowed);
 if(!allowed && $("adminReportList")){$("adminReportList").textContent="";}
 if(!superAllowed && $("adminAccountsList")){$("adminAccountsList").textContent="";}
}
async function callAdminManagement(action,email){
 if(!isSuperAdmin())throw new Error("Only a Super Admin can manage administrator accounts.");
 const {data,error}=await client.functions.invoke("admin-management",{body:{action,email}});
 if(error){
  let message=error.message||"Admin management request failed.";
  try{const payload=await error.context?.json?.();if(payload?.error)message=payload.error;}catch(_){}
  throw new Error(message);
 }
 if(data?.error)throw new Error(data.error);
 return data;
}
async function loadAdminAccounts(){
 if(!isSuperAdmin())return;
 const box=$("adminAccountsList");
 msg("adminManagementMessage","Loading administrator accounts...");
 box.textContent="";
 try{
  const data=await callAdminManagement("list");
  const admins=data.admins||[];
  if(!admins.length){box.textContent="No administrator accounts found.";return msg("adminManagementMessage","No administrators are currently listed.","good");}
  for(const account of admins){
   const card=document.createElement("article");card.className="admin-report-card";
   const heading=document.createElement("h3");heading.textContent=account.email||"Account email unavailable";
   const meta=document.createElement("p");meta.className="admin-report-meta";
   meta.textContent=account.admin_level==="super_admin"?"Super Admin":"Admin";
   const controls=document.createElement("div");controls.className="actions";
   if(account.id!==currentUser.id && account.admin_level!=="super_admin"){
    const revoke=document.createElement("button");revoke.type="button";revoke.className="secondary";revoke.textContent="Revoke Admin";
    revoke.onclick=()=>revokeAdminAccess(account.email,revoke);controls.append(revoke);
   }else if(account.id===currentUser.id){
    const self=document.createElement("span");self.className="pill";self.textContent="Your account";controls.append(self);
   }else{
    const protectedLabel=document.createElement("span");protectedLabel.className="pill";protectedLabel.textContent="Protected Super Admin";controls.append(protectedLabel);
   }
   card.append(heading,meta,controls);box.append(card);
  }
  msg("adminManagementMessage","Loaded "+admins.length+" administrator account(s).","good");
 }catch(error){msg("adminManagementMessage",error.message||"Could not load administrator accounts.","error");}
}
async function grantAdminAccess(){
 if(!isSuperAdmin())return msg("adminManagementMessage","Only a Super Admin can manage administrator accounts.","error");
 const input=$("newAdminEmail"),email=input.value.trim();
 if(!email)return msg("adminManagementMessage","Enter the email address of an existing account.","error");
 const button=document.querySelector('#adminManagement button[onclick="grantAdminAccess()"]');
 if(button)button.disabled=true;
 try{
  const result=await callAdminManagement("grant",email);
  input.value="";
  msg("adminManagementMessage",result.message||"Administrator access granted.","good");
  await loadAdminAccounts();
 }catch(error){msg("adminManagementMessage",error.message||"Could not grant administrator access.","error");}
 finally{if(button)button.disabled=false;}
}
async function revokeAdminAccess(email,button){
 if(!isSuperAdmin())return msg("adminManagementMessage","Only a Super Admin can manage administrator accounts.","error");
 if(!confirm("Revoke administrator access for "+email+"? This will not delete the account."))return;
 button.disabled=true;
 try{
  const result=await callAdminManagement("revoke",email);
  msg("adminManagementMessage",result.message||"Administrator access revoked.","good");
  await loadAdminAccounts();
 }catch(error){msg("adminManagementMessage",error.message||"Could not revoke administrator access.","error");button.disabled=false;}
}
async function callJobReportReview(action,payload={}){
 if(!isSiteAdmin())throw new Error("Administrator access is required.");
 const {data,error}=await client.functions.invoke("job-report-review",{body:{action,...payload}});
 if(error){let message=error.message||"Report review request failed.";try{const body=await error.context?.json?.();if(body?.error)message=body.error;}catch(_){}throw new Error(message);}
 if(data?.error)throw new Error(data.error);
 return data;
}
let adminReportCache=[];
async function loadAdminSourceQuality(){
 if(!isSiteAdmin())return msg("sourceQualityMessage","Administrator access is required.","error");
 msg("sourceQualityMessage","Loading source registry and link-check statistics...");
 try{
  const data=await callJobReportReview("source_quality");
  const box=$("sourceQualityList");box.innerHTML="";
  const p=data.progress||{eligible:0,checked:0,pending:0,reachable:0,redirected:0,not_found:0,access_blocked:0,server_error:0,invalid_url:0,check_error:0,last_checked_at:null};
  const pct=p.eligible?Math.round((p.checked/p.eligible)*100):0;
  const summary=document.createElement("div");summary.className="admin-report-grid";
  const enabledCount=(data.sources||[]).filter(s=>s.is_enabled===true).length;
  const cards=[["Registered sources",(data.sources||[]).length],["Enabled integrations",enabledCount],["Eligible active jobs",p.eligible],["Links checked",p.checked],["Waiting",p.pending],["Completion",pct+"%"],["Reachable",p.reachable],["Redirected",p.redirected],["Not found",p.not_found],["Blocked",p.access_blocked],["Invalid URL",p.invalid_url],["Check errors",p.check_error]];
  cards.forEach(([label,value])=>{const card=document.createElement("div");card.className="admin-report-stat";const small=document.createElement("div");small.className="small";small.textContent=label;const strong=document.createElement("strong");strong.textContent=String(value);card.append(small,strong);summary.append(card);});
  box.append(summary);
  const progressWrap=document.createElement("div");progressWrap.style.cssText="margin:14px 0 20px";
  const progressLabel=document.createElement("div");progressLabel.className="small";progressLabel.style.marginBottom="6px";progressLabel.textContent="Overall link-check completion: "+p.checked+" of "+p.eligible+" eligible active jobs ("+pct+"%)";
  const progress=document.createElement("progress");progress.max=100;progress.value=pct;progress.style.cssText="width:100%;height:14px";
  const last=document.createElement("div");last.className="small";last.style.marginTop="6px";last.textContent="Latest link check: "+(p.last_checked_at?new Date(p.last_checked_at).toLocaleString():"Not checked yet");
  progressWrap.append(progressLabel,progress,last);box.append(progressWrap);
  const tableWrap=document.createElement("div");tableWrap.style.overflowX="auto";
  const table=document.createElement("table");table.className="admin-source-table";table.style.minWidth="1260px";
  const thead=document.createElement("thead");const tr=document.createElement("tr");
  for(const label of ["Source","Connection","Origin type","Identity review","Eligible jobs","Checked","Progress","Reachable","Redirected","Not found","Blocked","Invalid / errors","Waiting","Last checked"]){const th=document.createElement("th");th.textContent=label;tr.append(th);}
  thead.append(tr);table.append(thead);
  const tbody=document.createElement("tbody");
  const labels={official_government_portal:"Government employment portal",public_job_api:"Public job API/feed",third_party_aggregator:"Third-party aggregator",employer_career_site:"Employer careers site",unknown:"Unclassified source"};
  const identity={not_reviewed:"Not independently reviewed",source_identity_confirmed:"Source identity reviewed",access_terms_reviewed:"Access and reuse terms reviewed"};
  const sorted=[...(data.sources||[])].sort((a,b)=>(b.link_progress?.eligible||0)-(a.link_progress?.eligible||0)||a.name.localeCompare(b.name));
  for(const source of sorted){
   const s=source.link_progress||{};const row=document.createElement("tr");const percent=s.eligible?Math.round((s.checked/s.eligible)*100):0;
   const values=[source.name,source.is_enabled?"Enabled · live search":"Disabled · connector pending",labels[source.source_class]||labels.unknown,identity[source.source_identity_status]||identity.not_reviewed,s.eligible||0,s.checked||0,percent+"%",s.reachable||0,s.redirected||0,s.not_found||0,s.access_blocked||0,(s.invalid_url||0)+" / "+(s.check_error||0),s.pending||0,s.last_checked_at?new Date(s.last_checked_at).toLocaleString():"—"];
   values.forEach(value=>{const td=document.createElement("td");td.textContent=String(value);row.append(td);});
   tbody.append(row);
  }
  table.append(tbody);tableWrap.append(table);box.append(tableWrap);
  msg("sourceQualityMessage","Loaded "+(data.sources||[]).length+" registered sources; "+enabledCount+" are enabled for live search. Disabled entries are not active feeds. Progress is calculated from active, non-suspended jobs; link reachability does not verify vacancy authenticity or employer identity.","good");
 }catch(error){msg("sourceQualityMessage",error.message||"Could not load source quality.","error");}
}
async function checkNextJobLinks(){
 if(!isSiteAdmin())return alert("Administrator access is required.");
 const button=document.querySelector('#sourceQualityPanel button[onclick="checkNextJobLinks()"]');
 if(button){button.disabled=true;button.textContent="Checking links...";}
 msg("sourceQualityMessage","Checking up to 10 original application links. This may take a short time...");
 try{
  const result=await callJobReportReview("check_links",{batch_size:10});
  const summary=Object.entries(result.summary||{}).map(([k,v])=>k+": "+v).join(" · ")||"No eligible jobs in the queue";
  msg("sourceQualityMessage","Checked "+result.checked+" link(s): "+summary+". "+result.note,"good");
  await loadAdminSourceQuality();
 }catch(error){msg("sourceQualityMessage",error.message||"Link check failed.","error");}
 finally{if(button){button.disabled=false;button.textContent="Check next 10 application links";}}
}

async function callEmployerAdminReview(payload){
 if(!isSiteAdmin())throw new Error("Administrator access is required.");
 const {data,error}=await client.functions.invoke("employer-admin-review",{body:payload});
 if(error){let message=error.message||"Employer review request failed.";try{const body=await error.context?.json?.();if(body?.error)message=body.error;}catch(_){}throw new Error(message);}
 if(data?.error)throw new Error(data.error);
 return data;
}
function employerAdminStat(label,value){
 const card=document.createElement("div");card.className="admin-report-stat";
 const small=document.createElement("div");small.className="small";small.textContent=label;
 const strong=document.createElement("strong");strong.textContent=String(value??0);
 card.append(small,strong);return card;
}
function employerAdminActionButton(label,decision,type,id,noteEl,style=""){
 const button=document.createElement("button");button.type="button";button.textContent=label;if(style)button.className=style;
 button.onclick=async()=>{
  button.disabled=true;
  const note=noteEl?.value?.trim()||"";
  if(["verify","reject","suspend"].includes(decision)&&note.length<8){msg("employerAdminReviewMessage",decision==="verify"?"Add the official source or public registry used to verify this company (at least 8 characters).":"Add a clear review reason of at least 8 characters before continuing.","error");note.focus();button.disabled=false;return;}
  try{
   msg("employerAdminReviewMessage","Saving administrative decision...");
   await callEmployerAdminReview({action:"review",entity_type:type,entity_id:id,decision,note});
   msg("employerAdminReviewMessage","Decision saved and recorded in the review audit log.","good");
   await loadEmployerAdminReview();
  }catch(error){msg("employerAdminReviewMessage",error.message||"Review action failed.","error");button.disabled=false;}
 };
 return button;
}
async function loadEmployerAdminReview(){
 if(!isSiteAdmin())return;
 msg("employerAdminReviewMessage","Loading company applications, job submissions and review history...");
 const companiesBox=$("employerAdminCompanies"),jobsBox=$("employerAdminJobs"),auditBox=$("employerAdminAudit"),statsBox=$("employerAdminReviewStats");
 companiesBox.textContent="";jobsBox.textContent="";auditBox.textContent="";statsBox.textContent="";
 try{
  const data=await callEmployerAdminReview({action:"list"}),counts=data.counts||{};
  [["Pending companies",counts.pending_companies],["Verified companies",counts.verified_companies],["Rejected companies",counts.rejected_companies],["Jobs awaiting review",counts.pending_jobs],["Published employer jobs",counts.published_jobs]].forEach(([label,value])=>statsBox.append(employerAdminStat(label,value)));
  const orgs=data.organizations||[];
  const termsByOrganization=new Map();
  for(const acceptance of (data.terms_acceptances||[])){
   if(!termsByOrganization.has(acceptance.organization_id))termsByOrganization.set(acceptance.organization_id,[]);
   termsByOrganization.get(acceptance.organization_id).push(acceptance);
  }
  if(!orgs.length)companiesBox.textContent="No company applications yet.";
  for(const org of orgs){
   const card=document.createElement("article");card.className="admin-report-card";
   const h=document.createElement("h3");h.textContent=org.display_name+" ("+org.legal_name+")";
   const meta=document.createElement("p");meta.className="admin-report-meta";meta.textContent=[org.country,org.industry||"Industry not supplied","Status: "+org.verification_status,"Submitted: "+new Date(org.created_at).toLocaleString()].join(" · ");
   const owner=document.createElement("p");owner.className="admin-report-meta";owner.textContent="Submitting account ID: "+org.created_by;
   const details=document.createElement("p");details.textContent=org.verification_notes?"Previous review note: "+org.verification_notes:"No previous review note.";
   card.append(h,meta);
   if(org.website){const link=document.createElement("a");link.href=safeUrl(org.website);link.target="_blank";link.rel="noopener noreferrer";link.textContent="Open official website";card.append(link);}
   card.append(owner,details);
   const acceptedRecords=termsByOrganization.get(org.id)||[];
   const termsPanel=document.createElement("details");termsPanel.className="notice";termsPanel.style.marginTop="10px";
   const termsHeading=document.createElement("summary");termsHeading.style.cursor="pointer";termsHeading.style.fontWeight="700";
   termsHeading.textContent=acceptedRecords.length?"Company declaration acceptance ("+acceptedRecords.length+")":"No recorded declaration acceptance";
   termsPanel.append(termsHeading);
   if(acceptedRecords.length){
    for(const acceptance of acceptedRecords){
     const record=document.createElement("section");record.style.marginTop="10px";
     const recordMeta=document.createElement("p");recordMeta.className="admin-report-meta";
     recordMeta.textContent="Accepted: "+new Date(acceptance.accepted_at).toLocaleString()+" · Version: "+acceptance.terms_version+" · Account: "+acceptance.user_id+" · Method: "+acceptance.acceptance_method;
     const exactText=document.createElement("pre");exactText.style.whiteSpace="pre-wrap";exactText.style.overflowWrap="anywhere";exactText.textContent=acceptance.terms_text;
     record.append(recordMeta,exactText);termsPanel.append(record);
    }
   }else{
    const missing=document.createElement("p");missing.className="small";
    missing.textContent="This company has no acceptance record in the mandatory declaration system. It may predate the requirement; do not treat it as having accepted the current declaration.";
    termsPanel.append(missing);
   }
   card.append(termsPanel);
   if(["pending","rejected"].includes(org.verification_status)){
    const note=document.createElement("textarea");note.rows=2;note.maxLength=2000;note.placeholder="Required: note the official source or public registry used to verify this company.";
    const controls=document.createElement("div");controls.className="actions";
    controls.append(employerAdminActionButton("Verify company","verify","organization",org.id,note),employerAdminActionButton("Reject application","reject","organization",org.id,note,"secondary"));
    card.append(note,controls);
   }else if(org.verification_status==="verified"){
    const note=document.createElement("textarea");note.rows=2;note.maxLength=2000;note.placeholder="Reason for suspension (required).";
    const controls=document.createElement("div");controls.className="actions";controls.append(employerAdminActionButton("Suspend company","suspend","organization",org.id,note,"secondary"));card.append(note,controls);
   }
   companiesBox.append(card);
  }
  const jobs=data.jobs||[];
  const reviewJobs=jobs.filter(j=>["pending_review","published"].includes(j.status));
  if(!reviewJobs.length)jobsBox.textContent="No employer job submissions awaiting review.";
  for(const job of reviewJobs){
   const card=document.createElement("article");card.className="admin-report-card";
   const h=document.createElement("h3");h.textContent=job.title;
   const org=job.organization;
   const meta=document.createElement("p");meta.className="admin-report-meta";meta.textContent=[org?.display_name||"Company unavailable",job.city,job.country,job.work_mode,job.employment_type?.replaceAll("_"," "),"Status: "+job.status,new Date(job.created_at).toLocaleString()].filter(Boolean).join(" · ");
   const desc=document.createElement("p");desc.textContent=job.description||"No description supplied.";
   const skills=document.createElement("p");skills.className="admin-report-meta";skills.textContent="Required skills: "+((job.skills||[]).join(", ")||"Not supplied");
   card.append(h,meta,desc,skills);
   if(job.status==="pending_review"){
    const note=document.createElement("textarea");note.rows=2;note.maxLength=2000;note.placeholder="Reason for rejection (required only if rejecting).";
    const controls=document.createElement("div");controls.className="actions";
    const canPublish=org?.verification_status==="verified";
    const publish=employerAdminActionButton("Approve & publish","publish","job",job.id,note);
    publish.disabled=!canPublish;
    if(!canPublish)publish.title="Verify the company before publishing this job.";
    controls.append(publish,employerAdminActionButton("Reject job","reject","job",job.id,note,"secondary"));
    card.append(note,controls);
   }
   jobsBox.append(card);
  }
  const audits=data.audit||[];
  if(!audits.length)auditBox.textContent="No administrative decisions recorded yet.";
  for(const item of audits){
   const row=document.createElement("p");row.className="admin-report-meta";
   row.textContent=[item.action.replaceAll("_"," "),item.entity_type,item.entity_id,item.previous_status+" → "+item.new_status,item.note||"",new Date(item.created_at).toLocaleString(),"Admin: "+item.actor_user_id].filter(Boolean).join(" · ");
   auditBox.append(row);
  }
  msg("employerAdminReviewMessage","Employer review queue loaded. "+orgs.length+" companies and "+jobs.length+" job records returned.","good");
 }catch(error){msg("employerAdminReviewMessage",error.message||"Could not load employer review queue.","error");}
}

async function loadAdminReports(){
 if(!isSiteAdmin())return msg("adminReportMessage","Administrator access is required.","error");
 msg("adminReportMessage","Loading reports and linked job details...");
 const box=$("adminReportList");box.textContent="";
 try{
  const data=await callJobReportReview("list");
  adminReportCache=data.reports||[];
  const counts=data.counts||{pending_review:0,under_review:0,resolved:0,dismissed:0};
  $("reportPendingCount").textContent=counts.pending_review||0;
  $("reportReviewCount").textContent=counts.under_review||0;
  $("reportResolvedCount").textContent=counts.resolved||0;
  $("reportDismissedCount").textContent=counts.dismissed||0;
  const filter=$("adminReportFilter").value;
  const rows=filter==="all"?adminReportCache:adminReportCache.filter(r=>r.status===filter);
  if(!rows.length){box.textContent="No job-listing reports in this filter.";}else{
  const labels={fake_or_scam:"Possible scam or fake job",broken_or_wrong_link:"Broken or incorrect application link",expired_or_filled:"Expired or already filled",misleading_details:"Misleading job details",duplicate_listing:"Duplicate listing",other:"Other concern"};
  for(const r of rows){
   const card=document.createElement("article");card.className="admin-report-card";
   const h=document.createElement("h3");h.textContent=r.reported_job_title||"Untitled reported job";
   const meta=document.createElement("div");meta.className="admin-report-meta";meta.textContent=[r.reported_company||"Company not provided",new Date(r.created_at).toLocaleString(),"Report ID: "+r.id].join(" · ");
   const reason=document.createElement("p");reason.textContent="Reason: "+(labels[r.reason]||r.reason);
   const details=document.createElement("p");details.textContent="Details: "+(r.details||"No additional details provided.");
   const reporter=document.createElement("p");reporter.className="admin-report-meta";reporter.textContent="Reporter user ID: "+r.reporter_user_id;
   card.append(h,meta,reason,details,reporter);
   const links=[["Reported URL",r.reported_url]];
   if(r.job){
    const jobTitle=r.job.title||r.job.job_title||r.reported_job_title;
    const jobCompany=r.job.company_name||r.job.employer||r.reported_company||"Company not provided";
    const jobInfo=document.createElement("p");jobInfo.className="admin-report-meta";
    jobInfo.textContent="Stored listing: "+jobTitle+" · "+jobCompany+" · "+(r.job.country||"Country not specified")+" · Source: "+(r.job.source_name||"Unknown")+" · Listing: "+r.job.status+" · Moderation: "+(r.job.moderation_status||"clear");
    card.append(jobInfo);
    links.push(["Source page",r.job.source_url],["Application page",r.job.apply_url||r.job.job_url]);
   }else{
    const unlinked=document.createElement("p");unlinked.className="admin-report-meta";unlinked.textContent="No linked database job record. This report can be reviewed, but it cannot change a stored listing.";card.append(unlinked);
   }
   for(const [label,url] of links){if(!url)continue;const href=safeUrl(url);if(href==="#")continue;const a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open "+label;card.append(a);card.append(document.createTextNode(" "));}
   if(r.reviewed_at){const reviewed=document.createElement("p");reviewed.className="admin-report-meta";reviewed.textContent="Last reviewed: "+new Date(r.reviewed_at).toLocaleString()+" · Reviewer ID: "+(r.reviewed_by||"Unavailable");card.append(reviewed);}
   if(r.resolution_note){const note=document.createElement("p");note.textContent="Review note: "+r.resolution_note;card.append(note);}
   if(r.audit_history?.length){
    const historyTitle=document.createElement("p");historyTitle.className="admin-report-meta";historyTitle.textContent="Moderation history";card.append(historyTitle);
    for(const item of r.audit_history){
     const entry=document.createElement("p");entry.className="admin-report-meta";
     const actionLabel={report_reviewed:"Report reviewed",job_suspended:"Listing suspended from public search",job_restored:"Listing restored to public search"}[item.action]||item.action;
     entry.textContent=[new Date(item.created_at).toLocaleString(),actionLabel,(item.previous_moderation_status||"—")+" → "+(item.new_moderation_status||"—"),item.reason||""].filter(Boolean).join(" · ");
     card.append(entry);
    }
   }
   const controls=document.createElement("div");controls.className="grid";
   const statusWrap=document.createElement("div");const statusLabel=document.createElement("label");statusLabel.textContent="Report decision";
   const status=document.createElement("select");
   for(const [value,label] of [["under_review","Under review"],["resolved","Resolved — violation confirmed"],["dismissed","Dismissed — not substantiated"]]){const o=document.createElement("option");o.value=value;o.textContent=label;o.selected=value===r.status;status.append(o);}
   statusLabel.append(status);statusWrap.append(statusLabel);
   const actionWrap=document.createElement("div");const actionLabel=document.createElement("label");actionLabel.textContent="Job listing action";
   const moderation=document.createElement("select");
   const actionOptions=[["none","No listing change"]];
   if(r.job?.moderation_status==="suspended")actionOptions.push(["restore","Restore listing"]);
   else if(r.job)actionOptions.push(["suspend","Suspend listing from public search"]);
   for(const [value,label] of actionOptions){const o=document.createElement("option");o.value=value;o.textContent=label;moderation.append(o);}
   actionLabel.append(moderation);actionWrap.append(actionLabel);
   const noteWrap=document.createElement("div");noteWrap.style.gridColumn="1 / -1";
   const noteLabel=document.createElement("label");noteLabel.textContent="Review / resolution note";
   const note=document.createElement("textarea");note.rows=2;note.maxLength=2000;note.placeholder="Document what was checked, the source evidence, and why this decision was made.";note.value=r.resolution_note||"";
   noteLabel.append(note);noteWrap.append(noteLabel);
   const save=document.createElement("button");save.type="button";save.className="green";save.textContent="Save review";
   save.onclick=()=>updateAdminReportStatus(r.id,status.value,moderation.value,note.value,save);
   controls.append(statusWrap,actionWrap,noteWrap,save);card.append(controls);box.append(card);
  }
  }
  renderEmployerComplaintAdminList(data);
  msg("adminReportMessage","Loaded "+rows.length+" job reports and "+(data.employer_complaints||[]).length+" company safety complaints.","good");
 }catch(error){msg("adminReportMessage",error.message||"Could not load reports.","error");}
}
function renderEmployerComplaintAdminList(data){
 const box=$("employerComplaintAdminList");if(!box)return;box.textContent="";
 const counts=data.employer_complaint_counts||{};
 $("employerComplaintPending").textContent=counts.pending_review||0;
 $("employerComplaintReview").textContent=counts.under_review||0;
 $("employerComplaintResolved").textContent=counts.resolved||0;
 $("employerComplaintDismissed").textContent=counts.dismissed||0;
 const complaints=data.employer_complaints||[];
 const filter=$("adminReportFilter")?.value||"pending_review";
 const rows=filter==="all"?complaints:complaints.filter(c=>c.status===filter);
 if(!rows.length){box.textContent="No company safety complaints in this filter.";return;}
 const labels={applicant_fee:"Applicant or recruitment fee requested",fake_job:"Fake job or offer",impersonation:"Company or recruiter impersonation",payment_or_bank_details:"Money transfer or bank details requested",identity_document_misuse:"Identity document misuse",misleading_offer:"Misleading offer or conditions",harassment_or_threats:"Harassment, threats or extortion",other:"Other serious concern"};
 for(const c of rows){
  const card=document.createElement("article");card.className="admin-report-card";
  const heading=document.createElement("h3");heading.textContent=c.company_name+" — "+(labels[c.complaint_type]||c.complaint_type);
  const meta=document.createElement("p");meta.className="admin-report-meta";
  meta.textContent=["Complaint "+c.id,new Date(c.created_at).toLocaleString(),"Reporter "+c.reporter_user_id,"Risk: "+c.risk_level,"Status: "+c.status].join(" · ");
  const details=document.createElement("p");details.textContent=c.details;
  card.append(heading,meta,details);
  if(c.organization){
   const org=document.createElement("p");org.className="admin-report-meta";
   org.textContent="Linked company record: "+(c.organization.display_name||c.organization.legal_name)+" · "+c.organization.country+" · Verification: "+c.organization.verification_status;
   card.append(org);
  }else{
   const noLink=document.createElement("p");noLink.className="admin-report-meta";
   noLink.textContent="No company record is linked. Link only after verifying the legal/public company name; never suspend an unrelated entity.";
   card.append(noLink);
   const exactMatches=(data.employer_organizations_for_linking||[]).filter(o=>
    String(o.legal_name||"").trim().toLowerCase()===String(c.company_name||"").trim().toLowerCase()||
    String(o.display_name||"").trim().toLowerCase()===String(c.company_name||"").trim().toLowerCase()
   );
   if(exactMatches.length){
    const linkWrap=document.createElement("div");linkWrap.className="grid";
    const linkLabel=document.createElement("label");linkLabel.textContent="Verified company record (exact name match)";
    const linkSelect=document.createElement("select");
    const empty=document.createElement("option");empty.value="";empty.textContent="Choose exact matching company";linkSelect.append(empty);
    for(const org of exactMatches){const option=document.createElement("option");option.value=org.id;option.textContent=(org.display_name||org.legal_name)+" · "+org.country+" · "+org.verification_status;linkSelect.append(option);}
    linkLabel.append(linkSelect);
    const linkButton=document.createElement("button");linkButton.type="button";linkButton.textContent="Link verified company record";linkButton.className="secondary";
    linkButton.onclick=async()=>{
     if(!linkSelect.value)return alert("Choose the company record that exactly matches the reported name.");
     const note=prompt("Record how you verified that this is the same legal/public company (minimum 8 characters):");
     if(!note||note.trim().length<8)return;
     linkButton.disabled=true;
     try{await callJobReportReview("link_employer_complaint",{complaint_id:c.id,organization_id:linkSelect.value,resolution_note:note.trim()});await loadAdminReports();}
     catch(error){alert(error.message||"Could not link company record.");linkButton.disabled=false;}
    };
    linkWrap.append(linkLabel,linkButton);card.append(linkWrap);
   }
  }
  const jobInfo=document.createElement("p");jobInfo.className="admin-report-meta";
  jobInfo.textContent=["Job: "+(c.job_title||"Not provided"),"Requested amount: "+(c.requested_amount==null?"Not stated":c.requested_amount+" "+(c.requested_currency||""))].join(" · ");
  card.append(jobInfo);
  for(const [label,url] of [["Reported job",c.job_url],["Evidence",c.evidence_url]]){
   if(!url)continue;const href=safeUrl(url);if(href==="#")continue;
   const a=document.createElement("a");a.href=href;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open "+label;card.append(a);
  }
  if(c.resolution_note){const note=document.createElement("p");note.textContent="Last review: "+c.resolution_note;card.append(note);}
  for(const item of c.audit_history||[]){
   const history=document.createElement("p");history.className="admin-report-meta";
   history.textContent=[new Date(item.created_at).toLocaleString(),item.action,item.previous_status+" → "+item.new_status,item.company_previous_status?("Company: "+item.company_previous_status+" → "+item.company_new_status):"",item.note].filter(Boolean).join(" · ");
   card.append(history);
  }
  const controls=document.createElement("div");controls.className="grid";
  const statusWrap=document.createElement("div"),statusLabel=document.createElement("label");statusLabel.textContent="Complaint decision";
  const status=document.createElement("select");
  for(const [value,label] of [["under_review","Under investigation"],["resolved","Resolved — concern substantiated"],["dismissed","Dismissed — not substantiated"]]){
   const option=document.createElement("option");option.value=value;option.textContent=label;option.selected=value===c.status;status.append(option);
  }
  statusLabel.append(status);statusWrap.append(statusLabel);
  const actionWrap=document.createElement("div"),actionLabel=document.createElement("label");actionLabel.textContent="Company action";
  const action=document.createElement("select");
  const actions=[["none","No company status change"]];
  if(c.organization){
   if(c.organization.verification_status==="suspended")actions.push(["reinstate_company","Return company to pending reverification"]);
   else actions.push(["suspend_company","Suspend company and pause published jobs"]);
  }
  for(const [value,label] of actions){const option=document.createElement("option");option.value=value;option.textContent=label;action.append(option);}
  actionLabel.append(action);actionWrap.append(actionLabel);
  const noteWrap=document.createElement("div");noteWrap.style.gridColumn="1/-1";
  const noteLabel=document.createElement("label");noteLabel.textContent="Investigation and resolution notes (required)";
  const note=document.createElement("textarea");note.rows=3;note.maxLength=2000;note.placeholder="Record evidence reviewed, company response if any, findings and reasons for the decision.";note.value=c.resolution_note||"";
  noteLabel.append(note);noteWrap.append(noteLabel);
  const save=document.createElement("button");save.type="button";save.className="danger";save.textContent="Save complaint review";
  save.onclick=async()=>{
   if(note.value.trim().length<8)return alert("Enter a review note of at least 8 characters.");
   if(action.value==="suspend_company"&&!confirm("Suspend this company and pause all its currently published employer jobs?"))return;
   if(action.value==="reinstate_company"&&!confirm("Return this company to pending reverification? Its jobs will remain paused until reviewed and republished."))return;
   save.disabled=true;
   try{
    await callJobReportReview("review_employer_complaint",{complaint_id:c.id,status:status.value,company_action:action.value,resolution_note:note.value.trim()});
    await loadAdminReports();
   }catch(error){alert(error.message||"Could not save complaint review.");save.disabled=false;}
  };
  controls.append(statusWrap,actionWrap,noteWrap,save);card.append(controls);box.append(card);
 }
}
async function updateAdminReportStatus(reportId,status,moderationAction,note,button){
 if(!isSiteAdmin())return alert("Administrator access is required.");
 if(!/^[0-9a-f-]{36}$/i.test(reportId)||!["under_review","resolved","dismissed"].includes(status)||!["none","suspend","restore"].includes(moderationAction))return alert("Invalid report update.");
 if(["resolved","dismissed"].includes(status)&&String(note||"").trim().length<8)return alert("Add a clear resolution note of at least 8 characters.");
 if(moderationAction==="suspend"&&status!=="resolved")return alert("Confirm the report as resolved before suspending the listing.");
 if(moderationAction==="restore"&&status!=="dismissed")return alert("Dismiss the report as unsubstantiated before restoring the listing.");
 if(moderationAction!=="none"&&!confirm(moderationAction==="suspend"?"Suspend this job from public search? Its record and report will be retained.":"Restore this job to public search? Confirm that the issue is no longer valid."))return;
 button.disabled=true;
 try{
  await callJobReportReview("review",{report_id:reportId,status,resolution_note:String(note||"").trim(),moderation_action:moderationAction});
  await loadAdminReports();
 }catch(error){alert("Could not save review: "+(error.message||"Unknown error."));button.disabled=false;}
}

async function hasAIConsent(action){
 const ids={career_advisor:"aiConsent",cover_letter:"aiCoverConsent",interview_prep:"aiInterviewConsent",cv_builder:"aiCvConsent"};
 const control=$(ids[action]);return !!control&&control.checked;
}
async function callAITool(action,jobId=null,extra={}){
 if(!requireUser())throw new Error("Please sign in first.");
 if(!hasAIConsent(action))throw new Error("Please give separate consent for this AI service before continuing.");
 const profileResult=await client.from("career_profiles").select("headline,summary,skills,experience,education,links,data_confirmed_at").eq("user_id",currentUser.id).maybeSingle();
 if(profileResult.error)throw new Error("Could not verify your saved career profile: "+profileResult.error.message);
 if(!profileSufficientForAI(profileResult.data))throw new Error("AI generation is blocked: your career profile is not confirmed with sufficient real information. Add verified work experience or a detailed summary with skills, then save and confirm it.");
 confirmedCareerProfile=profileResult.data;
 const body={action,consent:true,...extra};if(jobId)body.job_id=jobId;
 const {data,error}=await client.functions.invoke("ai-career-tools",{body});
 if(error){let detail=error.message||"AI request failed.";try{const b=await error.context?.json?.();if(b?.error==="subscription_required")detail="This AI feature requires an active subscription. Manual CV creation and export remain free.";else if(b?.message)detail=b.message;else if(b?.error)detail=b.error;}catch(_){}throw new Error(detail);}
 const result=typeof data?.text==="string"?data.text:(typeof data?.result==="string"?data.result:"");
 if(!result.trim())throw new Error(data?.error||"The AI service returned an empty response.");
 return result;
}
async function generateAITool(action,jobId,button,statusBox){
 const show=(message,isError=false)=>{if(statusBox){statusBox.hidden=false;statusBox.textContent=message;statusBox.className="notice small"+(isError?" error":"");}};
 if(!requireUser()){show("Please sign in before using AI.",true);return;}
 if(!uuidOK(jobId)){show("This job has no valid database ID. Refresh the job search and try again.",true);return;}
 if(!hasAIConsent(action)){
  const selected=$("aiSelectedJob");if(selected&&[...selected.options].some(o=>o.value===jobId))selected.value=jobId;
  if(window.showCareerTab)window.showCareerTab("job-ai",true);
  const prompt=action==="cover_letter"?"Please review and check the separate consent box for AI Cover Letter, then press Generate AI Cover Letter.":"Please review and check the separate consent box for Interview Preparation, then press Prepare for Interview.";
  msg("jobAIOutput",prompt,"error");show(prompt,true);return;
 }
 if(button?.disabled)return;
 const originalText=button?.textContent||"Generate";
 if(button){button.disabled=true;button.textContent=action==="cover_letter"?"Generating...":"Preparing...";button.setAttribute("aria-busy","true");}
 show(action==="cover_letter"?"Generating your tailored cover letter. Please wait...":"Preparing role-specific interview questions. Please wait...");
 try{const result=await callAITool(action,jobId,{output_language:$("jobAIOutputLanguage")?.value||"auto"});show(result+"\n\nPlease verify every detail before using this draft.");await loadAIHistory();}
 catch(error){show("AI generation failed: "+(error?.message||"Unknown error. Please try again."),true);}
 finally{if(button){button.disabled=false;button.textContent=originalText;button.removeAttribute("aria-busy");}}
}
async function generateStandaloneAI(action,buttonId){
 if(!["career_advisor","cv_builder"].includes(action))return;
 const outputId=action==="cv_builder"?"aiCvOutput":"standaloneOutput",output=$(outputId),button=buttonId?$(buttonId):null;
 const show=(message,isError=false)=>{if(output){output.textContent=message;output.className="notice"+(isError?" error":"");}};
 if(!requireUser()){show("Please sign in before using this AI tool.",true);return;}
 if(!hasAIConsent(action)){show("Please give separate consent for this AI service before continuing.",true);return;}
 if(action==="career_advisor"&&!$("advisorQuestion")?.value.trim()){show("Enter your career question first.",true);$("advisorQuestion")?.focus();return;}
 if(button?.disabled)return;
 const originalText=button?.textContent||"";
 if(button){button.disabled=true;button.setAttribute("aria-busy","true");button.textContent=action==="cv_builder"?"Generating CV...":"Generating advice...";}
 show(action==="cv_builder"?"Generating your CV from confirmed data. Please wait...":"Preparing career advice from your confirmed profile. Please wait...");
 try{
  const extra=action==="career_advisor"?{question:$("advisorQuestion").value.trim(),output_language:$("aiOutputLanguage")?.value||"auto"}:{output_language:$("cvOutputLanguage")?.value||"en"};
  const result=await callAITool(action,null,extra);
  show(result+"\n\n"+(action==="cv_builder"?"Review every detail before using this CV.":"Review the result carefully. It must reflect only your real information."));
  if(action==="cv_builder")window.lastAICVText=result;await loadAIHistory();
 }catch(error){show((action==="cv_builder"?"AI CV generation failed: ":"AI request failed: ")+(error?.message||"Unknown error. Please try again."),true);}
 finally{if(button){button.disabled=false;button.textContent=originalText;button.removeAttribute("aria-busy");}}
}
function downloadAICV(){const t=window.lastAICVText||$("aiCvOutput").textContent;if(!t||t.startsWith("Your AI-generated"))return alert("Generate your CV draft first.");const blob=new Blob([t],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Global-Career-AI-CV.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function printAICV(){const t=window.lastAICVText||$("aiCvOutput").textContent;if(!t||t.startsWith("Your AI-generated"))return alert("Generate your CV draft first.");const w=window.open("","_blank");if(!w)return alert("Allow pop-ups to print or save your CV as PDF.");const esc=t.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));w.document.write("<!doctype html><html><head><meta charset='utf-8'><title>Professional CV</title><style>body{font:11pt Arial,sans-serif;line-height:1.45;color:#111;max-width:800px;margin:35px auto;white-space:pre-wrap}h1{font-size:20pt}</style></head><body>"+esc+"</body></html>");w.document.close();w.focus();w.print();}
async function saveJob(job){
 if(!requireUser())return;
 if(!job.id)return alert("This job is missing its database ID. Refresh the search and try again.");
 const {data,error}=await client.rpc("save_job_with_quota",{p_job_id:job.id});
 if(error)return alert("Could not save job: "+error.message);
 if(!data?.success){
  if(data?.reason==="free_limit_reached")return alert("You have used your 5 free saved/tracked opportunities. Your existing saved jobs are safe.");
  return alert("Could not save this job: "+(data?.reason||"Please try again."));
 }
 await loadSaved();
 const remaining=Number(data.remaining);
 alert(data.reason==="already_saved"?"This job is already in your saved list.":remaining>=0?("Job saved. Free opportunities remaining: "+remaining):"Job saved to your account.");
}
async function trackJob(job){
 if(!requireUser())return;
 if(!job.id)return alert("This job is missing its database ID. Refresh the search and try again.");
 const {data,error}=await client.rpc("track_job_with_quota",{p_job_id:job.id});
 if(error)return alert("Could not add this job to your tracker: "+error.message);
 if(!data?.success){
  if(data?.reason==="free_limit_reached")return alert("You have used your 5 free saved/tracked opportunities. Your existing tracker entries are safe.");
  return alert("Could not add this job to your tracker: "+(data?.reason||"Please try again."));
 }
 await loadApplications();
 const remaining=Number(data.remaining);
 alert(data.reason==="already_tracked"?"This job is already in your tracker.":remaining>=0?("Job added to tracker. Free opportunities remaining: "+remaining):"Job added to your application tracker.");
}
async function loadSaved(){
 if(!currentUser)return;const box=$("savedJobs");box.textContent="Loading saved jobs...";
 const {data,error}=await client.from("saved_jobs").select("created_at,job:jobs(id,title,job_title,employer,company_name,city,country,apply_url,job_url,source_url,description)").eq("user_id",currentUser.id).order("created_at",{ascending:false});
 if(error){box.textContent="Could not load saved jobs: "+error.message;return;}box.innerHTML="";if(!data?.length){box.textContent="No saved jobs yet.";return;}
 for(const row of data){const j=row.job;if(!j)continue;const card=document.createElement("div");card.className="job";const h=document.createElement("h3");h.textContent=j.title||j.job_title||"Job";const p=document.createElement("p");p.textContent=`${j.employer||j.company_name||"Company not specified"} · ${j.city||j.country||"Location not specified"}`;
 const a=document.createElement("a");a.href=safeUrl(j.apply_url||j.job_url||j.source_url);a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open original job";
 const rm=document.createElement("button");rm.className="danger";rm.textContent="Remove";rm.onclick=async()=>{const {error}=await client.from("saved_jobs").delete().eq("user_id",currentUser.id).eq("job_id",j.id);if(error)alert(error.message);else loadSaved();};
 const tr=document.createElement("button");tr.className="secondary";tr.textContent="Add to tracker";tr.onclick=()=>trackJob({id:j.id});card.append(h,p,a,rm,tr);box.append(card);}
}
async function loadApplications(){
 if(!currentUser)return;const box=$("applications");box.textContent="Loading application tracker...";
 const {data,error}=await client.from("applications").select("id,status,notes,created_at,applied_at,job:jobs(id,title,job_title,employer,company_name,city,country,apply_url,job_url,source_url)").eq("user_id",currentUser.id).order("created_at",{ascending:false});
 if(error){box.textContent="Could not load applications: "+error.message;return;}box.innerHTML="";if(!data?.length){box.textContent="No tracked applications yet. Use Track Job on a search result.";return;}
 for(const row of data){const j=row.job;if(!j)continue;const card=document.createElement("div");card.className="job";const h=document.createElement("h3");h.textContent=j.title||j.job_title||"Job";const p=document.createElement("p");p.textContent=`${j.employer||j.company_name||"Company not specified"} · ${j.city||j.country||"Location not specified"}`;
 const sel=document.createElement("select");for(const status of ["saved","ready_to_apply","applied","under_review","interview","offer","hired","rejected","withdrawn"]){const o=document.createElement("option");o.value=status;o.textContent=status.replaceAll("_"," ");o.selected=status===row.status;sel.append(o);}
 sel.onchange=async()=>{const patch={status:sel.value};if(sel.value==="applied"&&!row.applied_at)patch.applied_at=new Date().toISOString();const {error}=await client.from("applications").update(patch).eq("id",row.id).eq("user_id",currentUser.id);if(error)alert("Could not update application: "+error.message);else{row.status=sel.value;if(patch.applied_at)row.applied_at=patch.applied_at;}};
 const a=document.createElement("a");a.href=safeUrl(j.apply_url||j.job_url||j.source_url);a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open job";
 const rm=document.createElement("button");rm.className="danger";rm.textContent="Remove";rm.onclick=async()=>{const {error}=await client.from("applications").delete().eq("id",row.id).eq("user_id",currentUser.id);if(error)alert(error.message);else loadApplications();};card.append(h,p,sel,a,rm);box.append(card);}
}
async function loadAIHistory(){
 if(!currentUser)return;const box=$("aiHistoryList");box.textContent="Loading AI history...";
 const {data,error}=await client.from("ai_generation_history").select("id,action,result_text,provider,model,created_at").eq("user_id",currentUser.id).order("created_at",{ascending:false}).limit(30);
 if(error){box.textContent="Could not load AI history: "+error.message;return;}box.innerHTML="";if(!data?.length){box.textContent="No AI results saved yet.";return;}
 for(const item of data){const card=document.createElement("article");card.className="history-item";const head=document.createElement("div");head.className="section-head";const title=document.createElement("strong");title.textContent=item.action.replaceAll("_"," ").toUpperCase();const date=document.createElement("span");date.className="small";date.textContent=new Date(item.created_at).toLocaleString();head.append(title,date);
 const meta=document.createElement("div");meta.className="small";meta.textContent=[item.provider,item.model].filter(Boolean).join(" · ");
 const content=document.createElement("pre");content.style.whiteSpace="pre-wrap";content.style.font="inherit";content.textContent=item.result_text;
 const del=document.createElement("button");del.className="danger";del.textContent="Delete";del.onclick=async()=>{if(!confirm("Delete this saved AI result? This does not affect your AI usage quota."))return;const {error}=await client.from("ai_generation_history").delete().eq("id",item.id).eq("user_id",currentUser.id);if(error)alert("Could not delete history: "+error.message);else loadAIHistory();};
 card.append(head,meta,content,del);box.append(card);}
}
function fillManualCVFromConfirmed(){
 if(!confirmedCareerProfile)return alert("Load and confirm your career profile first.");
 $("cvName").value=$("fullName").value;$("cvRole").value=$("targetRole").value;$("cvLocation").value=$("profileCountry").value;
 $("cvSummary").value=confirmedCareerProfile.summary||"";
 $("cvExperience").value=(confirmedCareerProfile.experience||[]).map(x=>[x.title,x.employer,x.dates,x.description].filter(Boolean).join(" | ")).join("\n\n");
 $("cvEducation").value=(confirmedCareerProfile.education||[]).map(x=>[x.qualification||x.degree,x.institution||x.school,x.year,x.details].filter(Boolean).join(" | ")).join("\n");
 $("cvSkills").value=(confirmedCareerProfile.skills||[]).join(", ");buildCV();
}
function buildCV(){
 const parts=[$("cvName").value.trim(),[$("cvEmail").value.trim(),$("cvLocation").value.trim()].filter(Boolean).join(" | "),$("cvRole").value.trim(),"","PROFESSIONAL SUMMARY",$("cvSummary").value.trim(),"","PROFESSIONAL EXPERIENCE",$("cvExperience").value.trim(),"","EDUCATION & CERTIFICATIONS",$("cvEducation").value.trim(),"","SKILLS & LANGUAGES",$("cvSkills").value.trim()];
 cvText=parts.filter((v,i)=>v!==""||[3,6,9].includes(i)).join("\n");$("cvPreview").textContent=cvText||"Add your details to preview your CV.";
}
function downloadCV(){if(!cvText)buildCV();const blob=new Blob([cvText],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="Global-Career-AI-CV.txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function printManualCV(){if(!cvText)buildCV();if(!cvText.trim())return;const safe=s=>String(s||"").replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));const title=safe($("cvName").value.trim()||"Professional CV");const rows=[["PROFESSIONAL SUMMARY",$("cvSummary").value],["PROFESSIONAL EXPERIENCE",$("cvExperience").value],["EDUCATION & CERTIFICATIONS",$("cvEducation").value],["SKILLS & LANGUAGES",$("cvSkills").value]];const html=`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>body{font:11pt Arial,sans-serif;color:#172033;max-width:800px;margin:36px auto;line-height:1.5}h1{font-size:23pt;margin:0 0 4px}h2{font-size:12pt;border-bottom:1px solid #9aa8ba;padding-bottom:4px;margin-top:22px}p{white-space:pre-wrap;margin:6px 0}.meta{color:#475569} @page{size:A4;margin:18mm} @media print{body{margin:0}}</style></head><body><h1>${title}</h1><p class="meta">${safe([$("cvRole").value,$("cvEmail").value,$("cvLocation").value].filter(Boolean).join(" | "))}</p>${rows.filter(x=>String(x[1]||"").trim()).map(([h,v])=>`<h2>${h}</h2><p>${safe(v)}</p>`).join("")}<script>window.onload=()=>window.print()<\/script></body></html>`;const w=window.open("","_blank");if(!w){alert("Allow pop-ups to print or save your CV as PDF.");return;}w.document.open();w.document.write(html);w.document.close();}
["careerHeadline","careerSummary","careerSkills","careerExperience","careerEducation","careerEmail","careerPhone","careerLinkedin","careerLocation","careerCertifications","careerLanguages"].forEach(id=>{
 const field=$(id);if(field)field.addEventListener("input",()=>{if(confirmedCareerProfile)invalidateConfirmation();});
});
client.auth.onAuthStateChange((event,session)=>{
 currentUser=session?.user||null;renderAuth();
 if(event==="PASSWORD_RECOVERY"){$("authForms").classList.remove("hidden");$("forgotPasswordArea").classList.add("hidden");$("newPasswordArea").classList.remove("hidden");msg("authMessage","Reset link verified. Enter your new password below.","good");}
 if(currentUser){
  setTimeout(()=>{loadAuthenticatedWorkspace().catch(e=>console.error("Account workspace load failed:",e));},0);
  setTimeout(()=>{
   const billingReturn=new URLSearchParams(window.location.search).get("employer_billing");
   if(billingReturn==="success")msg("employerPortalMessage","Checkout returned successfully. We are waiting for Stripe to confirm the company subscription; refresh the company workspace shortly.","good");
   else if(billingReturn==="canceled")msg("employerPortalMessage","Company checkout was canceled. No subscription was activated.","");
  },0);
 }else{authWorkspaceLoad=null;clearPrivateUI();}
});
let adminQualityRefreshTimer=null;
function startAdminQualityAutoRefresh(){
 if(adminQualityRefreshTimer!==null)return;
 adminQualityRefreshTimer=setInterval(()=>{
  const panel=$("adminReports");
  if(document.visibilityState==="visible"&&isSiteAdmin()&&panel&&!panel.classList.contains("hidden"))loadAdminSourceQuality();
 },60000);
}
document.addEventListener("visibilitychange",()=>{
 if(document.visibilityState==="visible"&&isSiteAdmin())loadAdminSourceQuality();
});
startAdminQualityAutoRefresh();
try{setupServicePanels();}catch(e){console.error("Section controls initialization failed:",e);}
refreshUser().catch(e=>console.error("Initial session refresh failed:",e));

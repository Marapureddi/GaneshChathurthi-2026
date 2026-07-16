const portalFrame=document.getElementById("portal");
portalFrame.addEventListener("load",()=>{
  const win=portalFrame.contentWindow,doc=portalFrame.contentDocument,style=doc.createElement("style");
  style.textContent=`
  #poll .poll-options{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:16px!important;align-items:stretch!important}
  #poll .poll-option{display:block!important;position:relative!important;min-width:0!important;cursor:pointer!important}
  #poll .poll-option>input{position:absolute!important;opacity:0!important;width:1px!important;height:1px!important;margin:0!important}
  #poll .poll-card{display:grid!important;grid-template-columns:42px minmax(0,1fr)!important;grid-template-rows:auto auto auto!important;column-gap:14px!important;align-content:center!important;box-sizing:border-box!important;width:100%!important;min-height:160px!important;border:2px solid #eadaca!important;border-radius:14px!important;padding:22px!important;background:#fff!important;transition:border-color .15s,background .15s,box-shadow .15s!important}
  #poll .poll-card:before{content:""!important;display:block!important;grid-column:1!important;grid-row:1/4!important;align-self:center!important;width:24px!important;height:24px!important;border:2px solid #bca69c!important;border-radius:50%!important;background:#fff!important;box-shadow:inset 0 0 0 5px #fff!important}
  #poll .poll-card span,#poll .poll-card strong,#poll .poll-card small{display:block!important;position:static!important;width:auto!important;height:auto!important;border:0!important;margin-left:0!important}
  #poll .poll-card span{grid-column:2!important;grid-row:1!important;margin:0 0 5px!important;font-size:11px!important;letter-spacing:.12em!important}
  #poll .poll-card strong{grid-column:2!important;grid-row:2!important;margin:0 0 7px!important;font-size:22px!important;line-height:1.2!important}
  #poll .poll-card small{grid-column:2!important;grid-row:3!important;color:#74645f!important;font-size:14px!important}
  #poll .poll-option:hover .poll-card{border-color:#d59a75!important;background:#fffaf4!important}
  #poll .poll-option input:checked+.poll-card{border-color:#dd6b20!important;background:#fff7ea!important;box-shadow:0 0 0 2px rgba(221,107,32,.14)!important}
  #poll .poll-option input:checked+.poll-card:before{border-color:#dd6b20!important;background:#dd6b20!important;box-shadow:inset 0 0 0 5px #fff!important}
  #poll .poll-option input:focus-visible+.poll-card{outline:3px solid rgba(221,107,32,.3)!important;outline-offset:2px!important}
  #poll .vote-actions{display:flex!important;justify-content:flex-end!important;margin-top:20px!important;clear:both!important}
  #poll .result-top{display:flex!important;justify-content:space-between!important;align-items:flex-start!important;gap:14px!important}
  #poll .result-top>div,#poll .result-top>div>span,#poll .result-top>div>strong{display:block!important;position:static!important;width:auto!important}
  #poll .result-top>div>span{margin:0 0 6px!important}#poll .result-top>span{display:block!important;flex:0 0 auto!important}
  #poll .result-top strong{font-size:34px!important;line-height:1.1!important;margin:0!important}
  #poll .voter-row{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto!important;align-items:center!important}
  #poll .change-vote{border:1px solid #c8a7a1!important;background:transparent!important;color:#7c2d34!important;border-radius:7px!important;padding:6px 10px!important;font-weight:600!important;cursor:pointer!important}
  #poll .vote-message.editing{color:#dd6b20!important;font-weight:600!important}
  @media(max-width:650px){#poll .poll-options{grid-template-columns:1fr!important}#poll .poll-card{min-height:135px!important;padding:18px!important}#poll .voter-row{grid-template-columns:1fr auto!important}#poll .voter-row>span:nth-child(2){grid-column:1!important}}
  `;
  doc.head.appendChild(style);
  const decorateVotes=()=>doc.querySelectorAll("#voterList .voter-row").forEach(row=>{if(row.querySelector(".change-vote"))return;const name=row.children[0]?.textContent.trim(),choice=row.children[1]?.textContent.trim();if(!name)return;const button=doc.createElement("button");button.type="button";button.className="change-vote";button.textContent="Change vote";button.dataset.voter=name;button.dataset.choice=choice?.includes("14")?"sep14":"sep18";row.appendChild(button)});
  const voterList=doc.getElementById("voterList");if(voterList)new win.MutationObserver(decorateVotes).observe(voterList,{childList:true,subtree:true});
  doc.addEventListener("click",event=>{const button=event.target.closest(".change-vote");if(!button)return;const name=doc.getElementById("voterName"),radio=doc.querySelector(`input[name="choice"][value="${button.dataset.choice}"]`),message=doc.getElementById("voteMessage");name.value=button.dataset.voter;if(radio)radio.checked=true;message.textContent="Choose your preferred option and submit to update your vote.";message.classList.add("editing");doc.getElementById("pollForm").scrollIntoView({behavior:"smooth",block:"center"});name.focus()});
  doc.getElementById("pollForm")?.addEventListener("submit",()=>doc.getElementById("voteMessage")?.classList.remove("editing"));doc.querySelectorAll(".portal-nav button").forEach(button=>button.addEventListener("click",()=>win.setTimeout(decorateVotes,0)));decorateVotes();
});

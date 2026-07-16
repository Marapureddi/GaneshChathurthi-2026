(function(){
  const get=id=>document.getElementById(id);
  function showPage(name){
    document.querySelectorAll(".portal-page").forEach(page=>page.classList.toggle("active",page.id===name));
    document.querySelectorAll(".portal-nav button").forEach(button=>button.classList.toggle("active",button.dataset.page===name));
    history.replaceState(null,"",`#${name}`);scrollTo({top:0,behavior:"smooth"});
    if(name==="finance")renderFinance();
  }
  function renderFinance(){
    const data=financeStore.get();
    const contributionQuery=get("contributionSearch").value.toLowerCase(),contributionStatus=get("contributionStatus").value;
    const expenseQuery=get("expenseSearch").value.toLowerCase(),expenseCategory=get("expenseCategory").value;
    const contributions=data.contributions.filter(x=>(contributionStatus==="All"||x.status===contributionStatus)&&`${x.name} ${x.notes}`.toLowerCase().includes(contributionQuery));
    const expenses=data.expenses.filter(x=>(expenseCategory==="All"||x.category===expenseCategory)&&`${x.description} ${x.category} ${x.paidBy}`.toLowerCase().includes(expenseQuery));
    const totalContributions=data.contributions.reduce((sum,x)=>sum+Number(x.amount||0),0);
    const totalExpenses=data.expenses.reduce((sum,x)=>sum+Number(x.amount||0),0);
    get("totalContributions").textContent=financeStore.money(totalContributions);get("totalExpenses").textContent=financeStore.money(totalExpenses);get("balance").textContent=financeStore.money(totalContributions-totalExpenses);
    get("contributionRows").innerHTML=contributions.length?contributions.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<tr><td>${financeStore.esc(x.name)}</td><td>${financeStore.date(x.date)}</td><td><span class="badge ${x.status.toLowerCase()}">${financeStore.esc(x.status)}</span></td><td>${financeStore.esc(x.notes||"—")}</td><td class="amount">${financeStore.money(x.amount)}</td></tr>`).join(""):'<tr><td class="empty" colspan="5">No contributions recorded yet.</td></tr>';
    get("expenseRows").innerHTML=expenses.length?expenses.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>`<tr><td>${financeStore.esc(x.description)}</td><td>${financeStore.esc(x.category)}</td><td>${financeStore.date(x.date)}</td><td>${financeStore.esc(x.paidBy||"—")}</td><td class="amount">${financeStore.money(x.amount)}</td></tr>`).join(""):'<tr><td class="empty" colspan="5">No expenses recorded yet.</td></tr>';
  }
  document.querySelectorAll(".portal-nav button").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.page)));
  ["contributionSearch","contributionStatus","expenseSearch","expenseCategory"].forEach(id=>{get(id).addEventListener("input",renderFinance);get(id).addEventListener("change",renderFinance)});
  window.addEventListener("storage",renderFinance);renderFinance();showPage(location.hash==="#finance"?"finance":"responsibilities");
})();

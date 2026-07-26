(function () {
  const get = id => document.getElementById(id);
  const money = value => new Intl.NumberFormat("en-US", {style:"currency",currency:"USD"}).format(Number(value || 0));
  const date = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {month:"short",day:"numeric",year:"numeric"}) : "—";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, character => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character]));
  let finance = {contributions:[], expenses:[]};
  let voteData = [];

  function message(text, error=false) {
    const element = get("voteMessage");
    element.textContent = text;
    element.style.color = error ? "#a72c2c" : "";
  }
  function showPage(name) {
    document.querySelectorAll(".portal-page").forEach(page => page.classList.toggle("active", page.id === name));
    document.querySelectorAll(".portal-nav button").forEach(button => button.classList.toggle("active", button.dataset.page === name));
    history.replaceState(null, "", `#${name}`);
    scrollTo({top:0, behavior:"smooth"});
    if (name === "finance") renderFinance();
    if (name === "poll") renderPoll();
  }
  function renderFinance() {
    const contributionQuery = get("contributionSearch").value.toLowerCase();
    const contributionStatus = get("contributionStatus").value;
    const expenseQuery = get("expenseSearch").value.toLowerCase();
    const expenseCategory = get("expenseCategory").value;
    const contributions = finance.contributions.filter(item => (contributionStatus === "All" || item.status === contributionStatus) && `${item.name} ${item.notes}`.toLowerCase().includes(contributionQuery));
    const expenses = finance.expenses.filter(item => (expenseCategory === "All" || item.category === expenseCategory) && `${item.description} ${item.category} ${item.paid_by}`.toLowerCase().includes(expenseQuery));
    const totalContributions = finance.contributions.reduce((sum,item) => sum + Number(item.amount || 0), 0);
    const totalExpenses = finance.expenses.reduce((sum,item) => sum + Number(item.amount || 0), 0);
    const balance = totalContributions - totalExpenses;
    get("totalContributions").textContent = money(totalContributions);
    get("totalExpenses").textContent = money(totalExpenses);
    get("balance").textContent = money(balance);
    get("balanceCard").classList.toggle("positive", balance >= 0);
    get("balanceCard").classList.toggle("negative", balance < 0);
    get("contributionRows").innerHTML = contributions.length ? contributions.map(item => `<tr><td>${esc(item.name)}</td><td>${date(item.date)}</td><td><span class="badge ${item.status.toLowerCase()}">${esc(item.status)}</span></td><td>${esc(item.notes || "—")}</td><td class="amount">${money(item.amount)}</td></tr>`).join("") : '<tr><td class="empty" colspan="5">No contributions recorded yet.</td></tr>';
    get("expenseRows").innerHTML = expenses.length ? expenses.map(item => `<tr><td>${esc(item.description)}</td><td>${esc(item.category)}</td><td>${date(item.date)}</td><td>${esc(item.paid_by || "—")}</td><td class="amount">${money(item.amount)}</td></tr>`).join("") : '<tr><td class="empty" colspan="5">No expenses recorded yet.</td></tr>';
  }
  function renderPoll() {
    const first = voteData.filter(vote => vote.choice === "sep14").length;
    const second = voteData.filter(vote => vote.choice === "sep18").length;
    const total = first + second;
    const firstPercent = total ? Math.round(first / total * 100) : 0;
    const secondPercent = total ? 100 - firstPercent : 0;
    get("votesSep14").textContent = `${first} vote${first === 1 ? "" : "s"}`;
    get("votesSep18").textContent = `${second} vote${second === 1 ? "" : "s"}`;
    get("percentSep14").textContent = `${firstPercent}%`; get("percentSep18").textContent = `${secondPercent}%`;
    get("barSep14").style.width = `${firstPercent}%`; get("barSep18").style.width = `${secondPercent}%`;
    get("totalVotes").textContent = `${total} total vote${total === 1 ? "" : "s"}`;
    get("voterList").innerHTML = voteData.length ? voteData.map(vote => `<div class="voter-row"><span>${esc(vote.name)}</span><span class="voter-choice">${vote.choice === "sep14" ? "Sep 14–16" : "Sep 18–20"}</span><button type="button" class="vote-button" data-change-vote="${esc(vote.name)}" data-choice="${vote.choice}">Change</button><button type="button" class="remove-vote" data-remove-vote="${esc(vote.name)}">Remove</button></div>`).join("") : '<p class="empty-votes">No votes received yet.</p>';
  }
  async function loadSharedData() {
    try {
      const [contributions, expenses, votes] = await Promise.all([
        sharedDatabase.list("contributions", "date.desc"), sharedDatabase.list("expenses", "date.desc"), sharedDatabase.list("votes", "updated_at.desc")
      ]);
      finance = {contributions, expenses}; voteData = votes;
      renderFinance(); renderPoll();
    } catch (error) { message(`Could not load shared data: ${error.message}`, true); }
  }
  get("pollForm").addEventListener("submit", async event => {
    event.preventDefault();
    const form = new FormData(event.target);
    const name = get("voterName").value.trim();
    const choice = form.get("choice");
    try {
      const saved = await sharedDatabase.upsert("votes", {name, choice, updated_at:new Date().toISOString()}, "name");
      const existing = voteData.findIndex(vote => vote.name.toLowerCase() === name.toLowerCase());
      if (existing >= 0) voteData[existing] = saved[0]; else voteData.unshift(saved[0]);
      event.target.reset(); message(existing >= 0 ? "Your vote was updated." : "Thank you. Your vote was recorded."); renderPoll();
    } catch (error) { message(`Vote was not saved: ${error.message}`, true); }
  });
  document.addEventListener("click", async event => {
    const button = event.target.closest("button"); if (!button) return;
    if (button.dataset.page) showPage(button.dataset.page);
    if (button.dataset.changeVote) {
      get("voterName").value = button.dataset.changeVote;
      const radio = document.querySelector(`input[name="choice"][value="${button.dataset.choice}"]`); if (radio) radio.checked = true;
      message("Select the new option and submit to update this vote."); get("pollForm").scrollIntoView({behavior:"smooth",block:"center"});
    }
    if (button.dataset.removeVote && confirm(`Remove the vote for ${button.dataset.removeVote}?`)) {
      try {
        await sharedDatabase.remove("votes", "name", button.dataset.removeVote);
        voteData = voteData.filter(vote => vote.name.toLowerCase() !== button.dataset.removeVote.toLowerCase());
        message("Vote removed."); renderPoll();
      } catch (error) { message(`Vote was not removed: ${error.message}`, true); }
    }
  });
  ["contributionSearch","contributionStatus","expenseSearch","expenseCategory"].forEach(id => {get(id).addEventListener("input",renderFinance); get(id).addEventListener("change",renderFinance);});
  renderFinance(); renderPoll(); loadSharedData();
  showPage(["finance","poll"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "responsibilities");
})();

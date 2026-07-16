(function(){
  const key="ganeshFinance2026";
  const empty={version:1,contributions:[],expenses:[]};
  window.financeStore={
    get(){try{return {...empty,...JSON.parse(localStorage.getItem(key)||"null")}}catch{return structuredClone(empty)}},
    save(data){localStorage.setItem(key,JSON.stringify(data));window.dispatchEvent(new CustomEvent("finance-updated"))},
    money(value){return new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(Number(value)||0)},
    date(value){return value?new Date(value+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}):"—"},
    esc(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
  };
})();

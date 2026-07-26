(function () {
  const config = window.GANESH_DATABASE || {};
  const enabled = Boolean(config.url && config.anonKey);
  const baseHeaders = {apikey:config.anonKey || "", "Content-Type":"application/json"};
  const sessionKey = "ganeshTreasurerSession";
  function token() { try { return JSON.parse(localStorage.getItem(sessionKey) || "null")?.access_token || config.anonKey; } catch { return config.anonKey; } }
  async function api(table, options={}) {
    if (!enabled) throw new Error("Shared database is not configured.");
    const response = await fetch(`${config.url}/rest/v1/${table}${options.query ? `?${options.query}` : ""}`, {
      method:options.method || "GET",
      headers:{...baseHeaders,Authorization:`Bearer ${options.token || token()}`,Prefer:options.prefer || "return=representation"},
      body:options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    if (!response.ok) throw new Error((await response.text()) || `Database error ${response.status}`);
    return response.status === 204 ? null : response.json();
  }
  const database = {
    enabled,
    list:(table,order="") => api(table,{query:`select=*${order ? `&order=${order}` : ""}`}),
    upsert:(table,value,conflict="id",authToken) => api(table,{method:"POST",token:authToken,query:`on_conflict=${encodeURIComponent(conflict)}`,prefer:"resolution=merge-duplicates,return=representation",body:value}),
    remove:(table,column,value,authToken) => api(table,{method:"DELETE",token:authToken,query:`${column}=eq.${encodeURIComponent(value)}`}),
    session() { try { return JSON.parse(localStorage.getItem(sessionKey) || "null"); } catch { return null; } },
    captureSession() {
      const parameters = new URLSearchParams(location.hash.slice(1));
      if (!parameters.get("access_token")) return database.session();
      const session = {access_token:parameters.get("access_token"),refresh_token:parameters.get("refresh_token"),expires_at:Date.now() + Number(parameters.get("expires_in") || 3600) * 1000};
      localStorage.setItem(sessionKey,JSON.stringify(session)); history.replaceState(null,"",location.pathname); return session;
    },
    async sendMagicLink(email,redirectTo) {
      const response = await fetch(`${config.url}/auth/v1/otp`,{method:"POST",headers:baseHeaders,body:JSON.stringify({email,create_user:true,options:{emailRedirectTo:redirectTo}})});
      if (!response.ok) throw new Error((await response.json()).msg || "Could not send sign-in link.");
    },
    signOut() { localStorage.removeItem(sessionKey); }
  };
  window.sharedDatabase = database;
})();

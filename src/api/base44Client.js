const TOKEN_KEY = "242p_session";
const token = () => localStorage.getItem(TOKEN_KEY);
async function request(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token()) headers.Authorization = "Bearer " + token();
  const response = await fetch(path, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const error = new Error(data.error || "Une erreur est survenue."); error.status = response.status; throw error; }
  return data;
}
function setSession(data) { if (data?.token) localStorage.setItem(TOKEN_KEY, data.token); return data; }
const auth = {
  me: async () => { const r = await request("/api/auth/me"); return r.user; },
  loginViaEmailPassword: async (email, password) => setSession(await request("/api/auth/login", { method:"POST", body:JSON.stringify({email,password}) })),
  register: async ({email,password,display_name}) => setSession(await request("/api/auth/register", { method:"POST", body:JSON.stringify({email,password,display_name}) })),
  logout: (redirect) => { const t=token(); localStorage.removeItem(TOKEN_KEY); if(t) fetch("/api/auth/logout",{method:"POST",headers:{Authorization:"Bearer "+t}}).catch(()=>{}); if(redirect) window.location.href="/login"; },
  redirectToLogin: (returnTo) => { const next=returnTo && returnTo!==window.location.href ? window.location.pathname+window.location.search : window.location.pathname; window.location.href="/login?returnTo="+encodeURIComponent(next||"/"); },
  setToken: (value) => { if(value) localStorage.setItem(TOKEN_KEY,value); },
  loginWithProvider: () => { throw new Error("La connexion Google n'est pas encore configurée."); },
  resetPasswordRequest: async () => { throw new Error("La récupération par e-mail sera activée après configuration du service d'envoi."); },
  resetPassword: async () => { throw new Error("La réinitialisation du mot de passe n'est pas encore activée."); }
};
const entities = new Proxy({}, { get: (_, entity) => ({
  list: (sort="-created_at", limit=100) => request("/api/entities/"+entity+"?sort="+encodeURIComponent(sort)+"&limit="+limit),
  filter: (filter={}, sort="-created_at", limit=100) => request("/api/entities/"+entity+"?filter="+encodeURIComponent(JSON.stringify(filter))+"&sort="+encodeURIComponent(sort)+"&limit="+limit),
  get: (id) => request("/api/entities/"+entity+"/"+encodeURIComponent(id)),
  create: (data) => request("/api/entities/"+entity,{method:"POST",body:JSON.stringify(data)}),
  update: (id,data) => request("/api/entities/"+entity+"/"+encodeURIComponent(id),{method:"PATCH",body:JSON.stringify(data)}),
  delete: (id) => request("/api/entities/"+entity+"/"+encodeURIComponent(id),{method:"DELETE"})
})});
export const base44 = { auth, entities, app:{getPublicSettings:async()=>({})}, functions:{invoke:(name,payload={})=>request("/api/functions/"+name,{method:"POST",body:JSON.stringify(payload)})} };

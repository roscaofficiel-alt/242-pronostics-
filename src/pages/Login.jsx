import React,{useState} from "react";
import {Link} from "react-router-dom";
import {base44} from "@/api/base44Client";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {LogIn,Mail,Lock,Loader2} from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import {safeReturnTo} from "@/lib/authReturnTo";
export default function Login(){
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);const next=safeReturnTo();
 const submit=async e=>{e.preventDefault();setError("");setLoading(true);try{await base44.auth.loginViaEmailPassword(email,password);window.location.href=next;}catch(err){setError(err.message||"Identifiants incorrects.");}finally{setLoading(false);}};
 return <AuthLayout icon={LogIn} title="Bienvenue sur 242 Pronostics" subtitle="Connectez-vous à votre espace" footer={<>Pas encore de compte ? <Link to="/register" className="text-primary font-medium hover:underline">Créer un compte</Link></>}>
 {error&&<div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
 <form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="email">Adresse e-mail</Label><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input id="email" type="email" autoComplete="email" autoFocus value={email} onChange={e=>setEmail(e.target.value)} className="pl-10 h-12" required/></div></div>
 <div className="space-y-2"><Label htmlFor="password">Mot de passe</Label><div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input id="password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="pl-10 h-12" required/></div></div>
 <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>{loading?<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Connexion...</>:"Se connecter"}</Button></form>
 <div className="text-center mt-4"><Link to="/forgot-password" className="text-xs text-primary hover:underline">Mot de passe oublié ?</Link></div>
 </AuthLayout>;
}

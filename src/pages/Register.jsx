import React,{useState} from "react";
import {Link} from "react-router-dom";
import {base44} from "@/api/base44Client";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {UserPlus,Mail,Lock,User,Loader2} from "lucide-react";
import AuthLayout from "@/components/AuthLayout";
import {safeReturnTo} from "@/lib/authReturnTo";
export default function Register(){
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[error,setError]=useState(""),[loading,setLoading]=useState(false);
 const submit=async e=>{e.preventDefault();setError("");if(password!==confirm){setError("Les mots de passe ne correspondent pas.");return;}setLoading(true);try{await base44.auth.register({email,password,display_name:name});window.location.href=safeReturnTo();}catch(err){setError(err.message||"Création du compte impossible.");}finally{setLoading(false);}};
 return <AuthLayout icon={UserPlus} title="Créer un compte" subtitle="Rejoignez 242 Pronostics" footer={<>Déjà inscrit ? <Link to="/login" className="text-primary font-medium hover:underline">Se connecter</Link></>}>
 {error&&<div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>}
 <form onSubmit={submit} className="space-y-4"><div className="space-y-2"><Label htmlFor="name">Nom ou pseudonyme</Label><div className="relative"><User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input id="name" value={name} onChange={e=>setName(e.target.value)} className="pl-10 h-12" placeholder="Votre nom"/></div></div>
 <div className="space-y-2"><Label htmlFor="email">Adresse e-mail</Label><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="pl-10 h-12" required/></div></div>
 <div className="space-y-2"><Label htmlFor="password">Mot de passe (10 caractères minimum)</Label><div className="relative"><Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/><Input id="password" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} className="pl-10 h-12" minLength={10} required/></div></div>
 <div className="space-y-2"><Label htmlFor="confirm">Confirmer le mot de passe</Label><Input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} className="h-12" required/></div>
 <Button type="submit" className="w-full h-12 font-medium" disabled={loading}>{loading?<><Loader2 className="w-4 h-4 mr-2 animate-spin"/>Création...</>:"Créer mon compte"}</Button></form>
 <p className="text-xs text-muted-foreground mt-4">La création du compte est immédiate. Aucune confirmation par code n'est demandée.</p>
 </AuthLayout>;
}

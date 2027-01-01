import React,{createContext,useState,useContext,useEffect,useCallback} from "react";
import {base44} from "@/api/base44Client";
const AuthContext=createContext(null);
export const AuthProvider=({children})=>{
 const [user,setUser]=useState(null),[isAuthenticated,setIsAuthenticated]=useState(false),[isLoadingAuth,setIsLoadingAuth]=useState(true),[isLoadingPublicSettings,setIsLoadingPublicSettings]=useState(false),[authError,setAuthError]=useState(null),[authChecked,setAuthChecked]=useState(false);
 const checkUserAuth=useCallback(async()=>{
  setIsLoadingAuth(true);setAuthError(null);
  try{const current=await base44.auth.me();setUser(current);setIsAuthenticated(true);}
  catch(e){setUser(null);setIsAuthenticated(false);if(e.status!==401&&e.status!==403)setAuthError({type:"unknown",message:e.message});}
  finally{setIsLoadingAuth(false);setAuthChecked(true);}
 },[]);
 const checkAppState=useCallback(async()=>{setIsLoadingPublicSettings(false);await checkUserAuth();},[checkUserAuth]);
 useEffect(()=>{checkAppState();},[checkAppState]);
 const logout=useCallback((redirect=true)=>{base44.auth.logout(redirect?window.location.href:null);setUser(null);setIsAuthenticated(false);setAuthChecked(true);},[]);
 const navigateToLogin=useCallback(()=>{base44.auth.redirectToLogin(window.location.href);},[]);
 return <AuthContext.Provider value={{user,isAuthenticated,isLoadingAuth,isLoadingPublicSettings,authError,appPublicSettings:null,authChecked,logout,navigateToLogin,checkUserAuth,checkAppState}}>{children}</AuthContext.Provider>;
};
export const useAuth=()=>{const c=useContext(AuthContext);if(!c)throw new Error("useAuth must be used within an AuthProvider");return c;};

import { createContext,useContext,useEffect,useState,useCallback,useRef } from 'react'
import type { ReactNode } from 'react'
import { authApi,ApiError } from '../api/auth.api'
import type { Account,LoginInput } from '../types'
interface AuthState { account:Account|null; status:'loading'|'anonymous'|'authenticated'|'unavailable'; login:(input:LoginInput)=>Promise<Account>; logout:()=>Promise<void>; refresh:()=>Promise<void> }
const Context=createContext<AuthState|null>(null)
export function AuthProvider({children}:{children:ReactNode}){
 const [account,setAccount]=useState<Account|null>(null),[status,setStatus]=useState<AuthState['status']>('loading');const generation=useRef(0)
 const refresh=useCallback(async()=>{const id=++generation.current;try{const user=await authApi.me();if(id!==generation.current)return;if(user.status!=='active'||!['customer','provider_admin','provider_staff'].includes(user.role))throw new ApiError(401,'Authentication required');setAccount(user);setStatus('authenticated')}catch(e){if(id!==generation.current)return;setAccount(null);setStatus(e instanceof ApiError&&[401,403].includes(e.status)?'anonymous':'unavailable')}},[])
 useEffect(()=>{void refresh();return()=>{generation.current++}},[refresh])
 useEffect(()=>{const check=()=>{if(!document.hidden&&status==='authenticated')void refresh()};window.addEventListener('focus',check);return()=>window.removeEventListener('focus',check)},[refresh,status])
 const login=async(input:LoginInput)=>{const id=++generation.current;await authApi.login(input);const user=await authApi.me();if(id!==generation.current||user.status!=='active'||!['customer','provider_admin','provider_staff'].includes(user.role))throw new ApiError(403,'Authentication required');setAccount(user);setStatus('authenticated');return user}
 const logout=async()=>{++generation.current;await authApi.logout();setAccount(null);setStatus('anonymous')}
 return <Context.Provider value={{account,status,login,logout,refresh}}>{children}</Context.Provider>
}
export function useAuth(){const context=useContext(Context);if(!context)throw new Error('Missing AuthProvider');return context}

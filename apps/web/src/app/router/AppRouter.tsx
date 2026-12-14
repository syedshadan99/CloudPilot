import {BrowserRouter,Routes,Route,Navigate,Link} from 'react-router-dom'
import type {ReactNode} from 'react'
import {useState} from 'react'
import {SplashGate} from '../../features/splash/SplashGate'
import {LandingPage} from '../../pages/LandingPage'
import {AuthProvider,useAuth} from '../../features/auth/context/AuthProvider'
import {SignInPage} from '../../features/auth/pages/SignInPage'
import {SignUpPage} from '../../features/auth/pages/SignUpPage'
import {VerifyEmailPage,ForgotPasswordPage,ResetPasswordPage} from '../../features/auth/pages/RecoveryPages'
import {AuthLayout} from '../../features/auth/components/AuthLayout'
import {dashboardFor} from '../../features/auth/types'
import {errorText} from '../../features/auth/api/auth.api'
function Status({children}:{children:ReactNode}){return <AuthLayout><h1>{children}</h1></AuthLayout>}
function PublicOnly({children}:{children:ReactNode}){const {status,account}=useAuth();if(status==='loading')return <Status>Checking your session…</Status>;if(status==='authenticated'&&account)return <Navigate to={dashboardFor(account.role)} replace/>;return <>{children}</>}
function Protected({provider=false}:{provider?:boolean}){const {status,account,refresh}=useAuth();if(status==='loading')return <Status>Checking your session…</Status>;if(status==='unavailable')return <AuthLayout><h1>Cannot verify your session</h1><button className="cp-auth-primary" onClick={()=>void refresh()}>Retry</button></AuthLayout>;if(!account||status!=='authenticated')return <Navigate to="/sign-in" replace/>;if(provider===(account.role==='customer'))return <Navigate to={dashboardFor(account.role)} replace/>;return <Welcome/>}
function Welcome(){const {account,logout}=useAuth();const [error,setError]=useState(''),[busy,setBusy]=useState(false);async function signOut(){setBusy(true);setError('');try{await logout()}catch(e){setError(errorText(e))}finally{setBusy(false)}}return <AuthLayout><h1>Welcome, {account?.fullName}</h1><p>You are signed in to your {account?.role==='customer'?'customer':'provider'} workspace.</p><p>The full dashboard is the next development milestone.</p><button className="cp-auth-primary" disabled={busy} onClick={()=>void signOut()}>{busy?'Signing out…':'Sign Out'}</button>{error&&<p role="alert">{error}</p>}</AuthLayout>}
function Legal(){return <AuthLayout><h1>Legal information</h1><p>CloudPilot’s final Terms of Service and Privacy Policy have not been supplied. This is a development placeholder, not a legal agreement. Do not use public registration until approved documents are published.</p><Link to="/sign-up">Return to registration</Link></AuthLayout>}
export function AppRouter(){return <BrowserRouter><AuthProvider><Routes><Route path="/" element={<SplashGate><LandingPage/></SplashGate>}/><Route path="/sign-in" element={<PublicOnly><SignInPage/></PublicOnly>}/><Route path="/sign-up" element={<PublicOnly><SignUpPage/></PublicOnly>}/><Route path="/verify-email" element={<VerifyEmailPage/>}/><Route path="/forgot-password" element={<ForgotPasswordPage/>}/><Route path="/reset-password" element={<ResetPasswordPage/>}/><Route path="/dashboard" element={<Protected/>}/><Route path="/provider/dashboard" element={<Protected provider/>}/><Route path="/legal" element={<Legal/>}/><Route path="*" element={<AuthLayout><h1>Page not found</h1><Link to="/">Return home</Link></AuthLayout>}/></Routes></AuthProvider></BrowserRouter>}

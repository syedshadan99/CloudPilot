import { workloads,currencies } from './types'
import type { RegistrationInput } from './types'
export const validEmail=(value:string)=>value.trim().length<=320 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
export const validPassword=(value:string)=>value.length>=12&&value.length<=128
export const validToken=(value:string)=>/^[A-Za-z0-9_-]{43}$/.test(value)
export function registrationError(v:RegistrationInput,confirmation:string){if(!v.fullName.trim()||v.fullName.trim().length>200)return 'Enter your full name (1–200 characters).';if(!validEmail(v.email))return 'Enter a valid email address.';if((v.companyName?.trim().length??0)>200)return 'Company name must be at most 200 characters.';if(!workloads.includes(v.workloadType)||!currencies.includes(v.preferredCurrency))return 'Select a workload and currency.';if(!validPassword(v.password))return 'Use a password of 12–128 characters.';if(v.password!==confirmation)return 'Passwords do not match.';if(!v.termsAccepted)return 'Accept the Terms of Service to continue.';return ''}

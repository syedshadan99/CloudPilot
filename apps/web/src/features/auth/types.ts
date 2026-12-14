export type Role = 'customer' | 'provider_admin' | 'provider_staff'
export interface Account { id:string; fullName:string; email:string; role:Role; status:string; emailVerifiedAt:string|null; profile?:unknown }
export interface LoginInput { email:string; password:string }
export const workloads = ['web hosting','database server','development environment','game server','file storage','AI/ML workload','testing environment','custom'] as const
export const currencies = ['USD','EUR','GBP','PKR'] as const
export interface RegistrationInput extends LoginInput { fullName:string; companyName?:string; workloadType:typeof workloads[number]; preferredCurrency:typeof currencies[number]; termsAccepted:boolean }
export function dashboardFor(role:Role) { return role === 'customer' ? '/dashboard' : '/provider/dashboard' }

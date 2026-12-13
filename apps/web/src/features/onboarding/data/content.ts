export const modules = [
 {id:'negotiation',name:'AI Negotiation',icon:'chat',color:'#2D4B41',description:'Describe your workload, explore configurations and negotiate offers within provider-defined pricing policies.',partners:['catalog','provisioning','provider']},
 {id:'catalog',name:'Resource Catalog',icon:'layers',color:'#6B7A63',description:'Explore VM templates and customize vCPU, memory, storage, operating system and duration.',partners:['negotiation','provisioning','provider']},
 {id:'provisioning',name:'VM Provisioning',icon:'server',color:'#D97B66',description:'Turn approved offers into orders and follow simulated virtual machine provisioning.',partners:['negotiation','catalog','management']},
 {id:'management',name:'VM Management',icon:'monitor',color:'#3F5F54',description:'Manage VM lifecycle operations, configuration details and simulated console access.',partners:['provisioning','scaling','billing']},
 {id:'scaling',name:'Usage & Scaling',icon:'chart',color:'#5E7159',description:'Review resource consumption and request upgrades, downgrades or service extensions.',partners:['management','billing','negotiation']},
 {id:'billing',name:'Billing & Invoices',icon:'receipt',color:'#A66858',description:'Review usage-based charges, billing summaries, invoices and agreed commercial terms.',partners:['negotiation','scaling','provider']},
 {id:'provider',name:'Provider Control',icon:'shield',color:'#B86F60',description:'Manage templates, pricing policies, deals, customers, analytics and audit activities.',partners:['negotiation','catalog','billing']},
] as const
export type ModuleId = typeof modules[number]['id']
export const heroCards = [
 {position:'top-left',name:'AI Negotiation',icon:'chat',headline:'Offer prepared',detail:'Review available',status:'Ready'},
 {position:'top-right',name:'Provider Control',icon:'shield',headline:'Pricing policies',detail:'Configured',progress:78},
 {position:'right',name:'Usage & Billing',icon:'receipt',headline:'Usage summary',detail:'Cost breakdown',progress:95},
 {position:'left',name:'VM Configuration',icon:'layers',headline:'Resources selected',detail:'Configuration ready',progress:100},
 {position:'bottom',name:'VM Provisioning',icon:'server',headline:'Virtual machine',detail:'Ready to deploy',progress:92},
] as const
export const features = [
 {id:'configuration',eyebrow:'Configuration Core',heading:'Precision Cloud',accent:'Resource Configuration',description:'Configure virtual machines around your actual workload. Choose processing power, memory, storage, operating system and duration before negotiating your cloud agreement.',image:'cloud-resource-configuration',alt:'Exploded view of server processor, memory and storage components',chips:[{icon:'layers',label:'Flexible Resources'},{icon:'server',label:'Custom Configuration'}],reverse:false},
 {id:'negotiation',eyebrow:'Intelligent Workflow 01',heading:'AI-Powered Negotiation &',accent:'Intelligent Cloud Deals',description:'Describe your cloud requirements in natural language. CloudPilot helps you explore suitable configurations, negotiate pricing and review transparent offers before confirming your order.',image:'cloud-ai-negotiation',alt:'AI assistant presenting cloud configuration and offer panels',chips:[{icon:'chat',label:'Natural Language Negotiation'},{icon:'shield',label:'Transparent Offers'}],reverse:true},
 {id:'operations',eyebrow:'Cloud Operations Intelligence',heading:'Unified Cloud',accent:'Lifecycle Management',description:'Manage the complete cloud journey from approved orders and simulated virtual machine provisioning to resource scaling, usage monitoring, billing and provider oversight — all within one connected platform.',image:'cloud-lifecycle-management',alt:'Cloud operations center with infrastructure monitoring displays',chips:[{icon:'monitor',label:'Infrastructure Control'},{icon:'chart',label:'Usage & Billing Insights'}],reverse:false},
] as const

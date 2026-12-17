export type LegalSection = { id: string; title: string; text: string };
export const terms: LegalSection[] = [
 {id:'overview',title:'About CloudPilot',text:'CloudPilot is a cloud commerce development platform connecting customer and provider workspaces. This draft describes the demonstration experience, not an approved commercial service agreement.'},
 {id:'accounts',title:'Accounts and access',text:'Keep account credentials private and use only resources and organizations you are authorized to access. Customer and provider roles have different permissions.'},
 {id:'negotiation',title:'AI negotiation and offers',text:'AI-assisted conversations help explore resource configurations and commercial offers. Review the configuration, price, currency and conditions before confirming an offer. A conversation alone is not an order.'},
 {id:'simulation',title:'Simulated cloud services',text:'The development platform demonstrates provisioning, virtual machine operations and payment workflows. Do not rely on these demonstrations for production workloads or assume that a simulated payment transfers money.'},
 {id:'billing',title:'Pricing and billing',text:'Review the displayed offer and invoice records for the applicable currency and charges. Commercial cancellation, refund and renewal policies have not been approved for public release.'},
 {id:'responsibility',title:'Responsible use',text:'Use authorized accounts and resources only. Do not submit confidential production data into the demonstration environment or attempt to access another organization’s records.'},
 {id:'limitations',title:'Service limitations',text:'Availability commitments, liability provisions and account termination policies require owner review before commercial release. This draft does not establish a service-level agreement.'},
 {id:'contact',title:'Updates and contact',text:'The project owner must approve the final terms, effective date and official contact destination before public release. No official legal contact has been supplied.'},
];
export const privacy: LegalSection[] = [
 {id:'overview',title:'Scope of this notice',text:'This draft describes categories of information used by the CloudPilot development platform. It is not an approved privacy policy.'},
 {id:'accounts',title:'Account information',text:'Registration and sign-in involve account details such as name, email and credentials. Account records support identity and role-based access.'},
 {id:'negotiation',title:'AI and commercial records',text:'Negotiation messages, resource requirements, offers and order records may be processed to support cloud commerce workflows. Avoid entering sensitive or confidential information into demonstration conversations.'},
 {id:'resources',title:'Infrastructure and usage',text:'Resource configurations, virtual machine records, usage and operational events support the customer and provider workspaces.'},
 {id:'billing',title:'Billing information',text:'Commercial records include pricing, currencies, invoices and simulated payment status. This notice does not establish a real payment processing policy.'},
 {id:'sessions',title:'Sessions and browser storage',text:'The application uses authentication sessions and browser storage for features such as remembered email and provider workspace selection. These features do not replace server-side authorization.'},
 {id:'retention',title:'Storage and privacy requests',text:'Final retention periods, deletion procedures, third-party processing disclosures and privacy request mechanisms require verification and owner approval. No specific retention period or security certification is claimed.'},
 {id:'contact',title:'Updates and contact',text:'An approved privacy contact, effective date and final policy version must be supplied before public release.'},
];

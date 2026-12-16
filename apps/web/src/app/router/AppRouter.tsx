import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { SplashGate } from '../../features/splash/SplashGate';
import { LandingPage } from '../../pages/LandingPage';
import { AuthProvider, useAuth } from '../../features/auth/context/AuthProvider';
import { SignInPage } from '../../features/auth/pages/SignInPage';
import { SignUpPage } from '../../features/auth/pages/SignUpPage';
import { VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage } from '../../features/auth/pages/RecoveryPages';
import { AuthLayout } from '../../features/auth/components/AuthLayout';
import { dashboardFor } from '../../features/auth/types';
import { OverviewPage } from '../../features/customer-portal/pages/OverviewPage';
import { SetupPage } from '../../features/customer-portal/pages/SetupPage';
import { CatalogPage, TemplateDetailPage } from '../../features/customer-portal/pages/CatalogPages';
import { NegotiationPage, OffersPage, OfferDetailPage } from '../../features/customer-portal/pages/NegotiationPages';
import { OrdersPage, ProvisioningPage, VmsPage, UsagePage, ChangePage, ChangeStatusPage } from '../../features/customer-portal/pages/OperationsPages';
import { BillingPage, InvoicesPage } from '../../features/customer-portal/pages/FinancePages';
import { NotificationsPage, SupportPage, NewTicketPage, ProfilePage, SecurityPage, DeactivatePage, ActivityPage } from '../../features/customer-portal/pages/AccountPages';
import { ProviderLayout } from '../../features/provider-portal/ProviderShell';
import { ProviderOverviewPage } from '../../features/provider-portal/pages/OverviewPage';
import { ProviderCustomersPage } from '../../features/provider-portal/pages/CustomersPage';
import { ProviderCustomerDetailPage } from '../../features/provider-portal/pages/CustomerDetailPage';
import { ProviderTemplatesPage, ProviderTemplateEditorPage, ProviderCapacityPage, ProviderPricingPage, ProviderPoliciesPage, ProviderDealsPage, ProviderDealDetailPage } from '../../features/provider-portal/pages/CommercePages';
import { ProviderOrdersPage, ProviderVmsPage, ProviderVmDetailPage, ProviderBillingPage, ProviderInvoicesPage } from '../../features/provider-portal/pages/OperationsFinancePages';
import { ProviderRevenuePage, ProviderUsagePage } from '../../features/provider-portal/pages/AnalyticsPages';
import { ProviderSupportPage, ProviderAuditPage, ProviderSettingsPage, ProviderTeamPage, ProviderNotificationsPage } from '../../features/provider-portal/pages/GovernancePages';

function Status({ children }: { children: ReactNode }) { return <AuthLayout><h1>{children}</h1></AuthLayout>; }
function PublicOnly({ children }: { children: ReactNode }) { const { status, account } = useAuth(); if (status === 'loading') return <Status>Checking your session...</Status>; if (status === 'authenticated' && account) return <Navigate to={dashboardFor(account.role)} replace />; return <>{children}</>; }
function CustomerProtected({ children }: { children: ReactNode }) { const { status, account, refresh } = useAuth(); const location = useLocation(); if (status === 'loading') return <Status>Checking your session...</Status>; if (status === 'unavailable') return <AuthLayout><h1>Cannot verify your session</h1><button className="cp-auth-primary" onClick={() => void refresh()}>Retry</button></AuthLayout>; if (!account || status !== 'authenticated') return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />; if (account.role !== 'customer') return <Navigate to="/provider" replace />; return <>{children}</>; }
function ProviderProtected({ children }: { children: ReactNode }) { const { status, account, refresh } = useAuth(); const location = useLocation(); if (status === 'loading') return <Status>Checking your session...</Status>; if (status === 'unavailable') return <AuthLayout><h1>Cannot verify your session</h1><button className="cp-auth-primary" onClick={() => void refresh()}>Retry</button></AuthLayout>; if (!account || status !== 'authenticated') return <Navigate to="/sign-in" state={{ from: location.pathname }} replace />; if (!['provider_admin', 'provider_staff'].includes(account.role)) return <Navigate to="/app" replace />; return <ProviderLayout>{children}</ProviderLayout>; }
function Legal() { return <AuthLayout><h1>Legal information</h1><p>CloudPilot's final Terms of Service and Privacy Policy have not been supplied. This is a development placeholder, not a legal agreement.</p><Link to="/sign-up">Return to registration</Link></AuthLayout>; }

export function AppRouter() { return <BrowserRouter><AuthProvider><Routes>
  <Route path="/" element={<SplashGate><LandingPage /></SplashGate>} />
  <Route path="/sign-in" element={<PublicOnly><SignInPage /></PublicOnly>} />
  <Route path="/sign-up" element={<PublicOnly><SignUpPage /></PublicOnly>} />
  <Route path="/verify-email" element={<VerifyEmailPage />} />
  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
  <Route path="/reset-password" element={<ResetPasswordPage />} />
  <Route path="/dashboard" element={<Navigate to="/app" replace />} />
  <Route path="/provider/dashboard" element={<Navigate to="/provider" replace />} />
  <Route path="/provider" element={<ProviderProtected><ProviderOverviewPage /></ProviderProtected>} />
  <Route path="/provider/customers" element={<ProviderProtected><ProviderCustomersPage /></ProviderProtected>} />
  <Route path="/provider/customers/:id" element={<ProviderProtected><ProviderCustomerDetailPage /></ProviderProtected>} />
  <Route path="/provider/templates" element={<ProviderProtected><ProviderTemplatesPage /></ProviderProtected>} />
  <Route path="/provider/templates/new" element={<ProviderProtected><ProviderTemplateEditorPage /></ProviderProtected>} />
  <Route path="/provider/templates/:id/edit" element={<ProviderProtected><ProviderTemplateEditorPage /></ProviderProtected>} />
  <Route path="/provider/capacity" element={<ProviderProtected><ProviderCapacityPage /></ProviderProtected>} />
  <Route path="/provider/pricing" element={<ProviderProtected><ProviderPricingPage /></ProviderProtected>} />
  <Route path="/provider/policies" element={<ProviderProtected><ProviderPoliciesPage /></ProviderProtected>} />
  <Route path="/provider/deals" element={<ProviderProtected><ProviderDealsPage /></ProviderProtected>} />
  <Route path="/provider/deals/:id" element={<ProviderProtected><ProviderDealDetailPage /></ProviderProtected>} />
  <Route path="/provider/orders" element={<ProviderProtected><ProviderOrdersPage /></ProviderProtected>} />
  <Route path="/provider/vms" element={<ProviderProtected><ProviderVmsPage /></ProviderProtected>} />
  <Route path="/provider/vms/:id" element={<ProviderProtected><ProviderVmDetailPage /></ProviderProtected>} />
  <Route path="/provider/billing" element={<ProviderProtected><ProviderBillingPage /></ProviderProtected>} />
  <Route path="/provider/invoices" element={<ProviderProtected><ProviderInvoicesPage /></ProviderProtected>} />
  <Route path="/provider/revenue" element={<ProviderProtected><ProviderRevenuePage /></ProviderProtected>} />
  <Route path="/provider/usage" element={<ProviderProtected><ProviderUsagePage /></ProviderProtected>} />
  <Route path="/provider/support" element={<ProviderProtected><ProviderSupportPage /></ProviderProtected>} />
  <Route path="/provider/support/:id" element={<ProviderProtected><ProviderSupportPage /></ProviderProtected>} />
  <Route path="/provider/audit" element={<ProviderProtected><ProviderAuditPage /></ProviderProtected>} />
  <Route path="/provider/settings" element={<ProviderProtected><ProviderSettingsPage /></ProviderProtected>} />
  <Route path="/provider/team" element={<ProviderProtected><ProviderTeamPage /></ProviderProtected>} />
  <Route path="/provider/notifications" element={<ProviderProtected><ProviderNotificationsPage /></ProviderProtected>} />
  <Route path="/app" element={<CustomerProtected><OverviewPage /></CustomerProtected>} />
  <Route path="/app/setup" element={<CustomerProtected><SetupPage /></CustomerProtected>} />
  <Route path="/app/catalog" element={<CustomerProtected><CatalogPage /></CustomerProtected>} />
  <Route path="/app/catalog/custom" element={<CustomerProtected><TemplateDetailPage custom /></CustomerProtected>} />
  <Route path="/app/catalog/:templateId" element={<CustomerProtected><TemplateDetailPage /></CustomerProtected>} />
  <Route path="/app/negotiation" element={<CustomerProtected><NegotiationPage /></CustomerProtected>} />
  <Route path="/app/negotiation/:sessionId" element={<CustomerProtected><NegotiationPage /></CustomerProtected>} />
  <Route path="/app/offers" element={<CustomerProtected><OffersPage /></CustomerProtected>} />
  <Route path="/app/offers/:offerId" element={<CustomerProtected><OfferDetailPage /></CustomerProtected>} />
  <Route path="/app/offers/:offerId/confirm" element={<CustomerProtected><OfferDetailPage confirm /></CustomerProtected>} />
  <Route path="/app/orders" element={<CustomerProtected><OrdersPage /></CustomerProtected>} />
  <Route path="/app/orders/:orderId" element={<CustomerProtected><OrdersPage /></CustomerProtected>} />
  <Route path="/app/orders/:orderId/provisioning" element={<CustomerProtected><ProvisioningPage /></CustomerProtected>} />
  <Route path="/app/vms" element={<CustomerProtected><VmsPage /></CustomerProtected>} />
  <Route path="/app/vms/:vmId" element={<CustomerProtected><VmsPage /></CustomerProtected>} />
  <Route path="/app/vms/:vmId/usage" element={<CustomerProtected><VmUsageRoute /></CustomerProtected>} />
  <Route path="/app/vms/:vmId/console" element={<CustomerProtected><VmConsoleRoute /></CustomerProtected>} />
  <Route path="/app/vms/:vmId/change" element={<CustomerProtected><ChangePage /></CustomerProtected>} />
  <Route path="/app/usage" element={<CustomerProtected><UsagePage /></CustomerProtected>} />
  <Route path="/app/billing" element={<CustomerProtected><BillingPage /></CustomerProtected>} />
  <Route path="/app/invoices" element={<CustomerProtected><InvoicesPage /></CustomerProtected>} />
  <Route path="/app/invoices/:invoiceId" element={<CustomerProtected><InvoicesPage /></CustomerProtected>} />
  <Route path="/app/changes/:requestId" element={<CustomerProtected><ChangeStatusPage /></CustomerProtected>} />
  <Route path="/app/notifications" element={<CustomerProtected><NotificationsPage /></CustomerProtected>} />
  <Route path="/app/support" element={<CustomerProtected><SupportPage /></CustomerProtected>} />
  <Route path="/app/support/new" element={<CustomerProtected><NewTicketPage /></CustomerProtected>} />
  <Route path="/app/support/:ticketId" element={<CustomerProtected><SupportPage /></CustomerProtected>} />
  <Route path="/app/profile" element={<CustomerProtected><ProfilePage /></CustomerProtected>} />
  <Route path="/app/security" element={<CustomerProtected><SecurityPage /></CustomerProtected>} />
  <Route path="/app/security/deactivate" element={<CustomerProtected><DeactivatePage /></CustomerProtected>} />
  <Route path="/app/activity" element={<CustomerProtected><ActivityPage /></CustomerProtected>} />
  <Route path="/legal" element={<Legal />} />
  <Route path="*" element={<AuthLayout><h1>Page not found</h1><Link to="/">Return home</Link></AuthLayout>} />
</Routes></AuthProvider></BrowserRouter>; }
function VmUsageRoute() { return <VmsPage />; }
function VmConsoleRoute() { return <VmsPage />; }

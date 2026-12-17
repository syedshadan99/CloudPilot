import { Module } from "@nestjs/common";
import { AppConfigModule } from "./config/index.js";
import { DatabaseModule } from "./database/database.module.js";
import { HealthModule } from "./health/health.module.js";
import { ChatModule } from "./modules/chat/chat.module.js";
import { ProvisioningModule } from "./modules/provisioning/provisioning.module.js";
import { VmsModule } from "./modules/vms/vms.module.js";
import { UsageModule } from "./modules/usage/usage.module.js";
import { IdentityModule } from "./modules/identity/identity.module.js";
import { OnboardingModule } from "./modules/onboarding/onboarding.module.js";
import { AuditModule as CommonAuditModule } from "./common/audit/audit.module.js";
import { CatalogModule } from "./modules/catalog/catalog.module.js";
import { PricingModule } from "./modules/pricing/pricing.module.js";
import { UpgradesModule } from "./modules/upgrades/upgrades.module.js";
import { NotificationsModule } from "./modules/notifications/notifications.module.js";
import { SupportModule } from "./modules/support/support.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { NegotiationModule } from "./modules/negotiation/negotiation.module.js";
import { OffersModule } from "./modules/offers/offers.module.js";
import { OrdersModule } from "./modules/orders/orders.module.js";
import { BillingModule } from "./modules/billing/billing.module.js";
import { PaymentsModule } from "./modules/payments/payments.module.js";
import { ProviderModule } from "./modules/provider/provider.module.js";
import { AnalyticsModule } from "./modules/analytics/analytics.module.js";
import { RedisModule } from "./common/redis/redis.module.js";

@Module({
  imports: [
    AppConfigModule,
    RedisModule,
    DatabaseModule,
    CommonAuditModule,
    IdentityModule,
    OnboardingModule,
    CatalogModule,
    PricingModule,
    HealthModule,
    ChatModule,
    ProvisioningModule,
    VmsModule,
    UsageModule,
    UpgradesModule,
    NotificationsModule,
    SupportModule,
    AuditModule,
    NegotiationModule,
    OffersModule,
    OrdersModule,
    BillingModule,
    PaymentsModule,
    ProviderModule,
    AnalyticsModule,
  ],
})
export class AppModule {}

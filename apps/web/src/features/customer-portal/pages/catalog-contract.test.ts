import { describe, expect, it, vi } from "vitest";
import { buildQuoteRequest, filterCatalogTemplates, isTemplateId, loadCompleteCatalog } from "./catalog-contract";
import type { Template } from "../../../lib/api/portal";

const template = (overrides: Partial<Template> = {}): Template => ({
  id: "c4bd5df5-c9c3-4b3b-9295-d14d12032f00", providerOrganizationId: "44fd47e3-7dfb-49c9-8da0-3f3f0ef4ef02",
  providerName: "Example Cloud", name: "Ubuntu Starter", cpuCores: 2, ramGb: 4, storageGb: 50,
  storageType: "ssd", operatingSystem: "Ubuntu 24.04 LTS", bandwidthMbps: 1000, region: "us-east-1",
  availability: "available", eligibleForQuote: true, ...overrides,
});

describe("customer catalog and quote contracts", () => {
  it("recognizes only canonical UUID template path identifiers", () => {
    expect(isTemplateId(template().id)).toBe(true);
    expect(isTemplateId("custom")).toBe(false);
    expect(isTemplateId(undefined)).toBe(false);
    expect(isTemplateId("not-a-uuid")).toBe(false);
  });

  it("maps Linux and Windows families over complete supported OS names", () => {
    const templates = [template(), template({ id: "2", name: "Debian", operatingSystem: "Debian 12" }), template({ id: "3", name: "Windows", operatingSystem: "Windows Server 2022" })];
    expect(filterCatalogTemplates(templates, { operatingSystem: "linux" }).map((item) => item.name)).toEqual(["Ubuntu Starter", "Debian"]);
    expect(filterCatalogTemplates(templates, { operatingSystem: "windows" }).map((item) => item.name)).toEqual(["Windows"]);
  });

  it("combines availability and case-insensitive search", () => {
    const templates = [template(), template({ id: "2", name: "Windows Limited", operatingSystem: "Windows Server 2022", availability: "limited" })];
    expect(filterCatalogTemplates(templates, { availability: "limited", operatingSystem: "windows", search: "WINDOWS" }).map((item) => item.id)).toEqual(["2"]);
  });

  it("fetches every catalog page and refuses an incomplete pagination window", async () => {
    const fetchPage = vi.fn(async (page: number) => ({ data: [template({ id: String(page) })], pagination: { page, pageSize: 1, total: 3 } }));
    expect((await loadCompleteCatalog(fetchPage, 1)).map((item) => item.id)).toEqual(["1", "2", "3"]);
    await expect(loadCompleteCatalog(async () => ({ data: [], pagination: { page: 1, pageSize: 1, total: 101 } }), 1)).rejects.toThrow("supported pagination window");
  });

  it("sends only template quote fields for an unchanged authoritative template", () => {
    const source = template();
    expect(buildQuoteRequest({ cpuCores: 2, ramGb: 4, storageGb: 50, operatingSystem: source.operatingSystem, billingCycle: "monthly", rentalDurationDays: 30 }, source, source))
      .toEqual({ templateId: source.id, billingCycle: "monthly", rentalDurationDays: 30 });
  });

  it("sends an explicit custom DTO without empty template or region values", () => {
    const body = buildQuoteRequest({ cpuCores: 4, ramGb: 8, storageGb: 100, operatingSystem: "Ubuntu 24.04 LTS", billingCycle: "monthly", rentalDurationDays: 30 }, template());
    expect(body).toEqual({ organizationId: "44fd47e3-7dfb-49c9-8da0-3f3f0ef4ef02", cpuCores: 4, ramGb: 8, storageGb: 100, storageType: "ssd", operatingSystem: "Ubuntu 24.04 LTS", bandwidthMbps: 1000, region: "us-east-1", billingCycle: "monthly", rentalDurationDays: 30 });
    expect(body).not.toHaveProperty("templateId");
  });
});

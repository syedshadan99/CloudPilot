import type { Page, Template } from "../../../lib/api/portal";

export type CatalogFilters = { availability?: string; operatingSystem?: string; search?: string };
export type QuoteForm = {
  cpuCores: number;
  ramGb: number;
  storageGb: number;
  operatingSystem: string;
  billingCycle: string;
  rentalDurationDays: number;
};

/** Matches the UUID path contract used by the customer template endpoint. */
export function isTemplateId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function filterCatalogTemplates(templates: Template[], filters: CatalogFilters): Template[] {
  const search = filters.search?.trim().toLowerCase() ?? "";
  return templates.filter((template) => {
    const isLinux = template.operatingSystem.toLowerCase().includes("linux") || /ubuntu|debian/i.test(template.operatingSystem);
    const matchesOs = !filters.operatingSystem || (filters.operatingSystem === "linux" ? isLinux : template.operatingSystem.toLowerCase().startsWith("windows"));
    const matchesAvailability = !filters.availability || template.availability === filters.availability;
    const matchesSearch = !search || `${template.name} ${template.description ?? ""} ${template.operatingSystem}`.toLowerCase().includes(search);
    return matchesOs && matchesAvailability && matchesSearch;
  });
}

export async function loadCompleteCatalog(fetchPage: (page: number, pageSize: number) => Promise<Page<Template>>, pageSize = 100): Promise<Template[]> {
  const first = await fetchPage(1, pageSize);
  const pageCount = Math.ceil(first.pagination.total / pageSize);
  if (pageCount > 100) throw new Error("Catalog exceeds the supported pagination window; narrow the catalog filters and retry.");
  const pages = await Promise.all(Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) => fetchPage(index + 2, pageSize)));
  return [first, ...pages].flatMap((page) => page.data);
}

export function buildQuoteRequest(form: QuoteForm, source: Template, selectedTemplate?: Template): Record<string, unknown> {
  const cycle = form.billingCycle;
  const duration = form.rentalDurationDays;
  const isExactTemplate = selectedTemplate?.id === source.id
    && form.cpuCores === source.cpuCores
    && form.ramGb === source.ramGb
    && form.storageGb === source.storageGb
    && form.operatingSystem === source.operatingSystem;
  if (isExactTemplate) return { templateId: source.id, billingCycle: cycle, rentalDurationDays: duration };
  return {
    organizationId: source.providerOrganizationId,
    cpuCores: form.cpuCores,
    ramGb: form.ramGb,
    storageGb: form.storageGb,
    storageType: source.storageType,
    operatingSystem: form.operatingSystem,
    bandwidthMbps: source.bandwidthMbps,
    region: source.region,
    billingCycle: cycle,
    rentalDurationDays: duration,
  };
}

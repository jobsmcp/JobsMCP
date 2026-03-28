// ─────────────────────────────────────────────────────────────
// UK Jobs MCP — Job Parser
//
// Normalizes raw job data from various sources into the
// canonical Job schema. Handles field mapping, type coercion,
// and sensible defaults.
// ─────────────────────────────────────────────────────────────
// ── Normalization helpers ─────────────────────────────────────
function normalizeEmploymentType(raw) {
    if (!raw)
        return "unknown";
    const normalized = raw.toLowerCase().trim();
    if (normalized.includes("contract"))
        return "contract";
    if (normalized.includes("permanent") || normalized.includes("perm"))
        return "permanent";
    if (normalized.includes("freelance"))
        return "freelance";
    return "unknown";
}
function normalizeWorkMode(raw) {
    if (!raw)
        return "unknown";
    const normalized = raw.toLowerCase().trim();
    if (normalized.includes("remote") || normalized.includes("work from home"))
        return "remote";
    if (normalized.includes("hybrid"))
        return "hybrid";
    if (normalized.includes("onsite") || normalized.includes("on-site") || normalized.includes("office"))
        return "onsite";
    return "unknown";
}
function normalizeSeniority(raw) {
    if (!raw)
        return "unknown";
    const normalized = raw.toLowerCase().trim();
    if (normalized.includes("junior") || normalized.includes("graduate") || normalized.includes("entry"))
        return "junior";
    if (normalized.includes("mid") || normalized.includes("intermediate"))
        return "mid";
    if (normalized.includes("senior") || normalized.includes("lead"))
        return "senior";
    if (normalized.includes("principal") || normalized.includes("staff"))
        return "principal";
    if (normalized.includes("director") || normalized.includes("head of") || normalized.includes("vp"))
        return "director";
    return "unknown";
}
function normalizeIr35Status(raw) {
    if (!raw)
        return undefined;
    const normalized = raw.toLowerCase().trim();
    if (normalized.includes("outside") || normalized.includes("out of scope"))
        return "outside";
    if (normalized.includes("inside") || normalized.includes("in scope"))
        return "inside";
    return "unknown";
}
function normalizeCurrency(raw) {
    if (!raw)
        return "GBP";
    const normalized = raw.toUpperCase().trim();
    if (normalized === "EUR" || normalized === "€")
        return "EUR";
    if (normalized === "USD" || normalized === "$")
        return "USD";
    return "GBP";
}
function normalizeSkills(raw) {
    if (!raw)
        return [];
    if (Array.isArray(raw)) {
        return raw
            .map(s => s.trim().toLowerCase())
            .filter(s => s.length > 0);
    }
    return raw
        .split(/[,;|]/)
        .map(s => s.trim().toLowerCase())
        .filter(s => s.length > 0);
}
function normalizeNumber(raw) {
    if (raw === undefined || raw === null || raw === "")
        return undefined;
    const num = typeof raw === "number" ? raw : parseFloat(raw);
    return isNaN(num) ? undefined : num;
}
function normalizeDate(raw) {
    if (!raw)
        return undefined;
    try {
        const date = typeof raw === "string" ? new Date(raw) : raw;
        return date.toISOString();
    }
    catch {
        return undefined;
    }
}
function normalizeLocation(raw) {
    if (!raw)
        return "United Kingdom";
    return raw.trim();
}
// ── Main parser ───────────────────────────────────────────────
export function parseJob(raw) {
    return {
        id: raw.id,
        title: raw.title,
        company: raw.company?.trim() || undefined,
        description: raw.description?.trim() || undefined,
        location: normalizeLocation(raw.location),
        locationRegion: raw.locationRegion?.trim() || undefined,
        locationCountry: raw.locationCountry?.trim() || "GB",
        workMode: normalizeWorkMode(raw.workMode),
        maxOnsiteDaysPerWeek: normalizeNumber(raw.maxOnsiteDaysPerWeek),
        employmentType: normalizeEmploymentType(raw.employmentType),
        seniority: normalizeSeniority(raw.seniority),
        ir35Status: normalizeIr35Status(raw.ir35Status),
        contractDurationMonths: normalizeNumber(raw.contractDurationMonths),
        skillsRequired: normalizeSkills(raw.skillsRequired),
        skillsDesirable: normalizeSkills(raw.skillsDesirable),
        salaryMin: normalizeNumber(raw.salaryMin),
        salaryMax: normalizeNumber(raw.salaryMax),
        rateMin: normalizeNumber(raw.rateMin),
        rateMax: normalizeNumber(raw.rateMax),
        currency: normalizeCurrency(raw.currency),
        source: raw.source,
        sourceUrl: raw.sourceUrl?.trim() || undefined,
        postedAt: normalizeDate(raw.postedAt),
        expiresAt: normalizeDate(raw.expiresAt),
    };
}
// ── Batch parser ──────────────────────────────────────────────
export function parseJobs(rawJobs) {
    return rawJobs.map(parseJob);
}

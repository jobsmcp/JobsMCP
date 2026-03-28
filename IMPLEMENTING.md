# Implementing the UK Jobs MCP Standard

## What is this?

`uk-jobs-mcp` is a **protocol standard**, not a turnkey integration or job board connector.

It defines a common MCP interface and canonical schema for UK recruitment data exchange. Any developer can implement this standard against their own data source — whether that's a job board, an ATS, a recruitment platform, or a custom database.

This is not a scraper. This is not a pre-built integration. This is a **schema and tool interface** that you wire to your own data.

---

## How to implement it

### 1. Fork this repository

Clone or fork this repo to get the standard interface and schema definitions.

### 2. Replace the stub functions

All the MCP tools are already registered and wired up. The only thing you need to do is replace the stub functions at the bottom of each file in `src/tools/`:

- **`src/tools/public.ts`** — `searchJobs`, `getJobById`, `getMarketRates`, `getSkillsDemand`
- **`src/tools/candidate.ts`** — `getCandidateAvailability`, `updateAvailability`
- **`src/tools/recruiter.ts`** — `postJob`, `searchAvailableCandidates`

Each stub has a clear comment explaining what it should do and what type it should return.

### 3. Wire to your data source

Replace the stub logic with queries to your own data store. This could be:

- A PostgreSQL or MySQL database
- A REST API or GraphQL endpoint
- A cloud database like Supabase, Firebase, or Convex
- An in-memory data structure (for testing)
- A third-party job board API (Reed, Indeed, LinkedIn, etc.)

The only requirement is that your responses match the types defined in `src/types.ts`.

### 4. Deploy your instance

Deploy the server to your platform of choice (Vercel, Railway, Fly.io, AWS, etc.). Set the `BASE_URL` environment variable to your domain:

```bash
BASE_URL=https://your-domain.com npm start
```

The discovery endpoints (`/.well-known/mcp.json` and `/.well-known/oauth-protected-resource`) will automatically advertise your domain.

### 5. Point your MCP client at it

Add your deployed instance to your MCP client config. For Claude Desktop:

```json
{
  "mcpServers": {
    "uk-jobs": {
      "url": "https://your-domain.com/mcp"
    }
  }
}
```

---

## The canonical schema

All types are defined in **`src/types.ts`**.

### `Job`

The core job record. All fields except `id` and `title` are optional — not every data source provides full information.

**Required fields:**
- `id` (string) — unique job identifier
- `title` (string) — job title
- `location` (string) — location string (city, region, or "Remote")
- `locationCountry` (string) — ISO country code (default "GB")
- `workMode` (WorkMode) — "remote" | "hybrid" | "onsite" | "unknown"
- `employmentType` (EmploymentType) — "contract" | "permanent" | "freelance" | "unknown"
- `seniority` (Seniority) — "junior" | "mid" | "senior" | "principal" | "director" | "unknown"
- `skillsRequired` (string[]) — array of required skills (lowercase, normalized)
- `currency` (Currency) — "GBP" | "EUR" | "USD"
- `source` (string) — data source identifier (e.g., "reed", "indeed", "your-platform")

**Optional fields:**
- `company`, `description`, `locationRegion`, `maxOnsiteDaysPerWeek`, `ir35Status`, `contractDurationMonths`, `skillsDesirable`, `salaryMin`, `salaryMax`, `rateMin`, `rateMax`, `sourceUrl`, `postedAt`, `expiresAt`

### `CandidateAvailability`

A candidate's publicly sharable availability and preferences. Deliberately limited — no CV content, no personal details, no scoring.

**Required fields:**
- `availability` (Availability) — "immediate" | "two_weeks" | "one_month" | "negotiable"
- `location` (string)
- `workModes` (WorkMode[])
- `employmentTypes` (EmploymentType[])
- `currency` (Currency)
- `skills` (string[]) — normalized lowercase
- `experienceLevel` (Seniority)

**Optional fields:**
- `availableFrom`, `willingToRelocate`, `maxOnsiteDaysPerWeek`, `ir35Preference`, `minimumDayRate`, `minimumSalary`, `industries`, `noticePeriod`

### `MarketDataPoint`

Salary and day rate benchmarking data.

**Required fields:**
- `role` (string)
- `employmentType` (EmploymentType)
- `currency` (Currency)
- `sampleSize` (number)
- `periodStart` (string) — ISO 8601 date
- `periodEnd` (string)

**Optional fields:**
- `region`, `avgDayRate`, `medDayRate`, `avgSalary`, `medSalary`

### `SkillDemandPoint`

Skill demand and trend data.

**Required fields:**
- `skill` (string)
- `jobCount` (number)
- `trend` ("rising" | "stable" | "falling")
- `periodStart` (string)
- `periodEnd` (string)

**Optional fields:**
- `avgDayRate`, `avgSalary`

---

## Minimal implementation example

Here's what a simple in-memory implementation of `searchJobs` might look like:

```typescript
// In-memory job store (for demonstration only)
const jobs: Job[] = [
  {
    id: "job-001",
    title: "Senior TypeScript Developer",
    company: "TechCorp UK",
    location: "Manchester",
    locationCountry: "GB",
    workMode: "hybrid",
    employmentType: "permanent",
    seniority: "senior",
    skillsRequired: ["typescript", "node.js", "aws"],
    currency: "GBP",
    source: "my-platform",
    salaryMin: 65000,
    salaryMax: 85000,
  },
  // ... more jobs
];

async function searchJobs(args: any): Promise<{ total: number; jobs: Job[] }> {
  let filtered = jobs;

  // Filter by keywords
  if (args.keywords) {
    const keywords = args.keywords.toLowerCase();
    filtered = filtered.filter(job =>
      job.title.toLowerCase().includes(keywords) ||
      job.skillsRequired.some(skill => skill.includes(keywords))
    );
  }

  // Filter by location
  if (args.location) {
    const locationLower = args.location.toLowerCase();
    filtered = filtered.filter(job =>
      job.location.toLowerCase().includes(locationLower)
    );
  }

  // Filter by employment type
  if (args.employmentType && args.employmentType !== "any") {
    filtered = filtered.filter(job => job.employmentType === args.employmentType);
  }

  // ... apply other filters from args

  const total = filtered.length;
  const offset = args.offset ?? 0;
  const limit = args.limit ?? 10;
  const results = filtered.slice(offset, offset + limit);

  return { total, jobs: results };
}
```

This is just a demonstration. In production, you'd query a real database with proper indexing, pagination, and performance optimization.

---

## Authentication

Protected tools (candidate and recruiter tools) require OAuth 2.1 authentication.

When an unauthenticated request arrives, the server returns a 401 with a `WWW-Authenticate` header pointing to the Protected Resource Metadata document at `/.well-known/oauth-protected-resource`.

The client discovers your auth server from that document and completes a PKCE flow.

**You need to implement:**

1. **JWT verification** in `src/auth.ts` — replace the `verifyToken` stub with real JWT signature verification against your auth server's JWKS endpoint.

2. **An OAuth 2.1 authorization server** that issues access tokens with the appropriate scopes:
   - `public` — job search and market data (no login required)
   - `candidate:read` — candidate availability and preferences
   - `recruiter:read` — search available candidates
   - `recruiter:write` — post and manage jobs

The MCP server itself is stateless — it just verifies tokens and calls your data layer. All session state lives in your auth server.

---

## Discovery endpoint

Your deployed instance automatically serves a discovery document at `/.well-known/mcp.json`.

This tells MCP clients and aggregators:
- What tools are available
- What scopes are required
- Where your auth server lives
- What regions and categories you support

Update the metadata in `src/index.ts` (lines 88-124) to reflect your platform's details.

---

## Testing locally

Run the server locally:

```bash
npm install
npm run dev
```

The server starts on port 3000 by default. You can test it with:

```bash
# MCP endpoint
POST http://localhost:3000/mcp

# Discovery document
GET http://localhost:3000/.well-known/mcp.json

# OAuth metadata
GET http://localhost:3000/.well-known/oauth-protected-resource

# Health check
GET http://localhost:3000/health
```

Use the MCP Inspector to test tool calls interactively:

```bash
npm run inspector
```

---

## What NOT to build

This standard is intentionally minimal. Do not add:

- Proprietary scoring or ranking algorithms
- AI-generated candidate summaries or match explanations
- Platform-specific features that other implementers can't replicate
- Hard-coded integrations to specific job boards or APIs

The goal is a **generic, platform-neutral interface** that any UK recruitment platform can implement.

If you want to add proprietary features, do it in your own tools outside this standard, or propose an extension via pull request.

---

## Contributing

If you've implemented this standard on your platform, or you have suggestions for improving the schema or tool interface, open a PR or issue on GitHub.

The schema in `src/types.ts` is the canonical definition. Changes to the schema should be backwards-compatible where possible.

---

## Support

For questions or implementation help, open an issue on the GitHub repo.

For bugs in the standard itself (not your implementation), also open an issue.

---

## License

MIT — see LICENSE file.

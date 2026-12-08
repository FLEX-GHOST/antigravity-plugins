# Context7 Plugin for Antigravity

Context7 solves a common problem with AI coding assistants: outdated training data and hallucinated APIs. Instead of relying on stale knowledge, Context7 fetches current documentation directly from source repositories.

## What's Included

- **MCP Server** — Connects Antigravity to Context7's documentation service via local `@upstash/context7-mcp` (`v4.9.7`, API Key mode, zero browser OAuth)
- **Skills** — Official `context7-mcp` skill with instructions on resolving libraries and fetching documentation

## API Key Configuration

Use the **Accounts** tab (`API KEY`) or set `CONTEXT7_API_KEY` inside `~/.gemini/config/plugins/context7/mcp_config.json` with your Context7 API key (`ctx7sk-...`).

## Available Tools

### resolve-library-id

Searches for libraries and returns Context7-compatible identifiers.

```
Input: "next.js"
Output: { id: "/vercel/next.js", name: "Next.js", versions: ["v16.2.9", "v15.1.8", ...] }
```

### query-docs

Fetches documentation for a specific library, ranked by relevance to your question.

```
Input: { libraryId: "/vercel/next.js", query: "app router proxy", version: "16.2.9" }
Output: Relevant documentation snippets with code examples
```

## Usage Examples

The plugin works automatically when you ask about libraries:

- "How do I set up authentication in Next.js 16?"
- "Show me React Server Components examples"
- "What's the Prisma syntax for relations?"

## Version Pinning

Pass the requested or project-pinned version via the optional `version` argument of `query-docs` (do not append it as a suffix to `libraryId`):

```json
{ "libraryId": "/vercel/next.js", "query": "app router proxy", "version": "^16.2.9" }
{ "libraryId": "/supabase/supabase", "query": "row level security", "version": "2.45.0" }
```

Context7 resolves and serves that exact version or the closest indexed match.

// @vitest-environment node
//
// This hits a real database connection (see prisma.ts) — jsdom (this
// project's default test environment, see vitest.config.ts) simulates a
// browser and is the wrong environment for real Node sockets, which made
// this hang. Every other test file in the project is a component/pure-logic
// test where jsdom is the right default; this is the one exception.
import { describe, expect, it } from "vitest";
import { GET } from "./route";

// Exercises the real route handler against this project's actual dev
// database (DATABASE_URL is set in .env for local dev/test) — Stripe is
// intentionally unconfigured in this environment, which is exactly the
// "unhealthy" case this test asserts on.
describe("GET /api/health", () => {
  it("reports each dependency's status and an overall status matching the worst one", async () => {
    const response = await GET();
    const body = await response.json();

    expect(body.checks).toHaveProperty("database");
    expect(body.checks).toHaveProperty("redis");
    expect(body.checks).toHaveProperty("stripe");
    expect(body.checks).toHaveProperty("cloudinary");
    expect(["healthy", "degraded", "unhealthy"]).toContain(body.status);

    const statuses = Object.values(body.checks).map((check) => (check as { status: string }).status);
    if (statuses.includes("unhealthy")) expect(body.status).toBe("unhealthy");
    else if (statuses.includes("degraded")) expect(body.status).toBe("degraded");
    else expect(body.status).toBe("healthy");
  });

  it("returns HTTP 503 when unhealthy, 200 otherwise", async () => {
    const response = await GET();
    const body = await response.json();
    expect(response.status).toBe(body.status === "unhealthy" ? 503 : 200);
  });
});

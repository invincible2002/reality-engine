import { describe, expect, it } from "vitest";
import { GET as healthGET } from "@/app/api/health/route";
import { POST } from "@/app/api/worlds/generate/route";
import { validateWorldGraphIntegrity } from "@/core/graph";
import { DEMO_WORLD_GRAPH } from "@/core/worlds";

function makeJsonRequest(payload: unknown, signal?: AbortSignal): Request {
  return new Request("http://localhost/api/worlds/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
}

describe("POST /api/worlds/generate", () => {
  it("returns 200 with structured intent, plan, graph, and no-store header", async () => {
    const response = await POST(
      makeJsonRequest({
        prompt: "Explore the structure of a computer processor.",
        seed: 1234,
      }),
    );
    const body = (await response.json()) as {
      status: string;
      job: { status: string; resultGraphId: string };
      intent: { subjectCategory: string };
      plan: { layoutStrategy: string; disclosure: { isIllustrative: boolean } };
      graph: { id: string; worlds: unknown[]; portals: unknown[] };
      stageHistory: Array<{ stage: string }>;
    };

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body.status).toBe("ok");
    expect(body.job.status).toBe("completed");
    expect(body.job.resultGraphId).toBe(body.graph.id);
    expect(body.intent.subjectCategory).toBe("technology-computing");
    expect(body.plan.layoutStrategy).toBe("grid");
    expect(body.plan.disclosure.isIllustrative).toBe(true);
    expect(body.graph.worlds).toHaveLength(2);
    expect(body.graph.portals).toHaveLength(1);
    expect(body.stageHistory.at(-1)?.stage).toBe("completed");
  });

  it("returns 400 for malformed JSON and non-object JSON bodies", async () => {
    const badJsonReq = new Request("http://localhost/api/worlds/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not valid json",
    });
    const badJsonRes = await POST(badJsonReq);
    expect(badJsonRes.status).toBe(400);
    expect(((await badJsonRes.json()) as { error: { code: string } }).error.code).toBe(
      "INVALID_JSON",
    );

    const arrayRes = await POST(makeJsonRequest(["invalid"]));
    expect(arrayRes.status).toBe(400);
    expect(((await arrayRes.json()) as { error: { code: string } }).error.code).toBe(
      "INVALID_INPUT",
    );
  });

  it("returns 422 for empty prompts and unsupported subjects", async () => {
    const emptyRes = await POST(makeJsonRequest({ prompt: "   " }));
    expect(emptyRes.status).toBe(422);
    expect(((await emptyRes.json()) as { error: { code: string } }).error.code).toBe(
      "EMPTY_PROMPT",
    );

    const unsupportedRes = await POST(makeJsonRequest({ prompt: "Write a poem about pizza" }));
    expect(unsupportedRes.status).toBe(422);
    expect(((await unsupportedRes.json()) as { error: { code: string } }).error.code).toBe(
      "UNSUPPORTED_SUBJECT",
    );
  });

  it("returns 499 when request signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();

    const response = await POST(
      makeJsonRequest({ prompt: "What is inside an atom?" }, controller.signal),
    );
    expect(response.status).toBe(499);
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe("ABORTED");
  });

  it("preserves existing health endpoint and demo world graph integrity", async () => {
    const healthRes = healthGET();
    expect(healthRes.status).toBe(200);
    const healthBody = (await healthRes.json()) as { status: string; service: string };
    expect(healthBody.status).toBe("ok");
    expect(healthBody.service).toBe("reality-engine");

    const demoIntegrity = validateWorldGraphIntegrity(DEMO_WORLD_GRAPH, {
      treatOrphansAsErrors: true,
    });
    expect(demoIntegrity.valid).toBe(true);
    expect(DEMO_WORLD_GRAPH.worlds.length).toBeGreaterThanOrEqual(3);
  });
});

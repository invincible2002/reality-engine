import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export function GET() {
  try {
    const env = getServerEnv();

    return NextResponse.json(
      {
        status: "ok",
        service: "reality-engine",
        version: "0.1.0",
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.floor(process.uptime()),
        environment: env.NODE_ENV,
        providers: {
          generator: env.WORLD_GENERATOR_PROVIDER,
          repository: env.WORLD_REPOSITORY_PROVIDER,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Environment configuration check failed.";

    return NextResponse.json(
      {
        status: "error",
        service: "reality-engine",
        error: message,
        timestamp: new Date().toISOString(),
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  }
}

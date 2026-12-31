// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RealityErrorBoundary } from "@/engine/RealityErrorBoundary";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function CrashingChild({ state }: { readonly state: { shouldThrow: boolean } }) {
  if (state.shouldThrow) {
    throw new Error("Simulated WebGL shader failure");
  }
  return <div data-testid="recovered-child">Scene Ready</div>;
}

describe("RealityErrorBoundary & WebGL capability fallback", () => {
  it("catches render errors and recovers cleanly on retry", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const state = { shouldThrow: true };

    render(
      <RealityErrorBoundary>
        <CrashingChild state={state} />
      </RealityErrorBoundary>,
    );
    expect(screen.getByRole("alert").textContent).toContain("3D Viewport Unavailable");
    expect(screen.getByRole("alert").textContent).toContain("Simulated WebGL shader failure");
    expect(errorSpy).toHaveBeenCalled();

    state.shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry 3D View" }));
    expect(screen.getByTestId("recovered-child").textContent).toBe("Scene Ready");
  });

  it("reports unsupported when WebGL contexts cannot be created", async () => {
    vi.resetModules();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    const { useWebGLCapability } = await import("@/engine/controls/useWebGLCapability");

    function Probe() {
      const state = useWebGLCapability();
      return <span data-testid="webgl-state">{state}</span>;
    }

    render(<Probe />);
    expect(screen.getByTestId("webgl-state").textContent).toBe("unsupported");
  });
});

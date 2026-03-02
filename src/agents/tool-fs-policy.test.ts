import { describe, expect, it } from "vitest";
import type { OpenClawConfig } from "../config/config.js";
import { resolveEffectiveToolFsWorkspaceOnly, resolveToolFsConfig } from "./tool-fs-policy.js";

describe("resolveEffectiveToolFsWorkspaceOnly", () => {
  it("returns false by default when tools.fs.workspaceOnly is unset", () => {
    expect(resolveEffectiveToolFsWorkspaceOnly({ cfg: {}, agentId: "main" })).toBe(false);
  });

  it("uses global tools.fs.workspaceOnly when no agent override exists", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { workspaceOnly: true } },
    };
    expect(resolveEffectiveToolFsWorkspaceOnly({ cfg, agentId: "main" })).toBe(true);
  });

  it("prefers agent-specific tools.fs.workspaceOnly override over global setting", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { workspaceOnly: true } },
      agents: {
        list: [
          {
            id: "main",
            tools: {
              fs: { workspaceOnly: false },
            },
          },
        ],
      },
    };
    expect(resolveEffectiveToolFsWorkspaceOnly({ cfg, agentId: "main" })).toBe(false);
  });

  it("supports agent-specific enablement when global workspaceOnly is off", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { workspaceOnly: false } },
      agents: {
        list: [
          {
            id: "main",
            tools: {
              fs: { workspaceOnly: true },
            },
          },
        ],
      },
    };
    expect(resolveEffectiveToolFsWorkspaceOnly({ cfg, agentId: "main" })).toBe(true);
  });
});

describe("resolveToolFsConfig extraWriteRoots", () => {
  it("returns undefined when extraWriteRoots is not configured", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { workspaceOnly: true } },
    };
    expect(resolveToolFsConfig({ cfg, agentId: "main" }).extraWriteRoots).toBeUndefined();
  });

  it("returns global extraWriteRoots when no agent override exists", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { extraWriteRoots: ["/shared/docs"] } },
    };
    const result = resolveToolFsConfig({ cfg, agentId: "main" });
    expect(result.extraWriteRoots).toEqual(["/shared/docs"]);
  });

  it("prefers agent-specific extraWriteRoots over global setting", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { extraWriteRoots: ["/global/path"] } },
      agents: {
        list: [
          {
            id: "writer",
            tools: {
              fs: { extraWriteRoots: ["/agent/specific"] },
            },
          },
        ],
      },
    };
    const result = resolveToolFsConfig({ cfg, agentId: "writer" });
    expect(result.extraWriteRoots).toEqual(["/agent/specific"]);
  });

  it("falls back to global extraWriteRoots when agent has no override", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { extraWriteRoots: ["/global/fallback"] } },
      agents: {
        list: [
          {
            id: "writer",
            tools: {
              fs: { workspaceOnly: true },
            },
          },
        ],
      },
    };
    const result = resolveToolFsConfig({ cfg, agentId: "writer" });
    expect(result.extraWriteRoots).toEqual(["/global/fallback"]);
  });

  it("returns workspaceOnly and extraWriteRoots together", () => {
    const cfg: OpenClawConfig = {
      agents: {
        list: [
          {
            id: "ops",
            tools: {
              fs: {
                workspaceOnly: true,
                extraWriteRoots: ["/opt/data", "/home/user/vault"],
              },
            },
          },
        ],
      },
    };
    const result = resolveToolFsConfig({ cfg, agentId: "ops" });
    expect(result.workspaceOnly).toBe(true);
    expect(result.extraWriteRoots).toEqual(["/opt/data", "/home/user/vault"]);
  });

  it("returns undefined for unknown agent ids (no agent config)", () => {
    const cfg: OpenClawConfig = {
      tools: { fs: { extraWriteRoots: ["/global"] } },
      agents: {
        list: [{ id: "other" }],
      },
    };
    const result = resolveToolFsConfig({ cfg, agentId: "unknown" });
    expect(result.extraWriteRoots).toEqual(["/global"]);
  });
});

import { describe, expect, it } from "vitest";
import { requireAuthenticatedRoute } from "./route-auth";

describe("private route guard", () => {
  it("allows only authenticated loaders", () => {
    expect(() =>
      requireAuthenticatedRoute({ isAuthenticated: true }),
    ).not.toThrow();
    expect(() =>
      requireAuthenticatedRoute({ isAuthenticated: false }),
    ).toThrow();
  });
});

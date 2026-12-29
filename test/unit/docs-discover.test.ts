import { describe, expect, it } from "vite-plus/test";
import { readInt, toHttpError } from "../../docs/server/utils/query.ts";
import { HTTPError, PaymentError, RateLimitError } from "../../src/core/errors.ts";

describe("docs explorer errors", () => {
  it.each([
    new HTTPError(521, "https://index.commoncrawl.org/collinfo.json"),
    new PaymentError("urlscan"),
    new RateLimitError("alienvault"),
  ])("answers 502 with the source's message for $name", (error) => {
    expect(() => toHttpError(error, 502)).toThrow(
      expect.objectContaining({ statusCode: 502, statusMessage: error.message }),
    );
  });

  it("keeps the explorer's own status when a query fails validation", () => {
    const parse = () => {
      try {
        readInt({ limit: "0" }, "limit", 1, 100);
      } catch (error) {
        toHttpError(error, 502);
      }
    };
    expect(parse).toThrow(expect.objectContaining({ statusCode: 400 }));
  });
});

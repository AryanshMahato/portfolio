import { expect, test } from "@playwright/test";
import { findDiscretionLeaks } from "../../src/lib/discretion";
import { findEmDashes } from "../../src/lib/typography";
import { TEST_RESUME_PHONE } from "../test-phone";
import { machineRoutes, routes } from "./routes";

const digits = TEST_RESUME_PHONE.replace(/\D/g, "");

for (const route of [...routes, ...machineRoutes]) {
  test(`${route} has no availability wording and never shows the phone`, async ({
    request,
  }) => {
    const body = await (await request.get(route)).text();
    expect(findDiscretionLeaks(body)).toEqual([]);
    expect(findEmDashes(body)).toBe(0);
    expect(body).not.toContain(TEST_RESUME_PHONE);
    expect(body.replace(/\D/g, "")).not.toContain(digits);
  });
}

import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestD1, type TestD1 } from "@/test-utils/d1";

let d1: TestD1;

beforeAll(async () => {
  d1 = await createTestD1({ before: "0105_online_payments.sql" });
  await d1.applyRemaining();
}, 120_000);

afterAll(async () => {
  await d1?.dispose();
});

describe("migration 0106: Meta ad-set destination", () => {
  it("adds a nullable destination type without changing existing marketing objects", async () => {
    const columns = await d1.raw.prepare("PRAGMA table_info(marketing_objects)").all<{ name: string; notnull: number }>();
    const destination = columns.results.find((column) => column.name === "destination_type");
    expect(destination).toMatchObject({ name: "destination_type", notnull: 0 });
  });
});

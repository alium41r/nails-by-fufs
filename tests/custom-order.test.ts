import { describe, expect, it } from "vitest";

import {
  CUSTOM_DRAFT_KEY,
  INITIAL_CUSTOM_ORDER_STATE,
  customRequestWhatsAppMessage,
  fitProfileMeasurements,
  hasListItem,
  parseCustomOrderDraft,
  toggleListItem,
} from "@/data/custom-order";
import { createFitProfile } from "@/lib/fit-profile";
import {
  ALLOWED_REFERENCE_TYPES,
  earliestNeededBy,
  normaliseNeededBy,
  MAX_REFERENCE_FILES,
  MAX_REFERENCE_BYTES,
  buildReferencePath,
  isReferencePathInScope,
  isValidSubmissionToken,
  sanitizeFilename,
  validateCustomOrderInput,
  validateReferenceFiles,
} from "@/lib/custom-order-validation";

const TOKEN = "0f8fad5b-d9cb-469f-a165-70867728950e";

const validOrder = {
  name: "  Fatima Noor  ",
  email: "fatima@example.com",
  instagram: "@fufs",
  shape: "almond",
  length: "medium",
  sizingPreference: "kit_first",
  standardSize: "M",
  customMeasurements: "",
  colorPalette: "Deep cherry",
  conceptDescription: "Cherry velvet set for a wedding.",
  eventDate: "Oct 24 / Wedding weekend",
  budgetGuidance: "Standard custom tier / Open",
  additionalNotes: "Please keep the chrome subtle.",
};

/* -------------------------------------------------------------------------- */
/* Form validation (server authority)                                          */
/* -------------------------------------------------------------------------- */

describe("validateCustomOrderInput", () => {
  it("accepts the UI's happy path and trims text", () => {
    const result = validateCustomOrderInput(validOrder);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.data.name).toBe("Fatima Noor");
    expect(result.data.email).toBe("fatima@example.com");
    expect(result.data.conceptDescription).toBe("Cherry velvet set for a wedding.");
    // Empty optional strings become NULL rather than empty strings.
    expect(result.data.customMeasurements).toBeNull();
  });

  it("requires exactly the fields the form marks required", () => {
    const result = validateCustomOrderInput({ ...validOrder, name: " ", email: "", conceptDescription: "" });
    expect(result.ok).toBe(false);
    if (result.ok) return;

    expect(Object.keys(result.errors).sort()).toEqual(["conceptDescription", "email", "name"]);
  });

  it("rejects malformed email addresses", () => {
    for (const email of ["nope", "a@b", "a b@example.com", "@example.com"]) {
      const result = validateCustomOrderInput({ ...validOrder, email });
      expect(result.ok, `${email} should be rejected`).toBe(false);
    }
    expect(validateCustomOrderInput({ ...validOrder, email: "a@b.co" }).ok).toBe(true);
  });

  it("only accepts option ids the UI actually offers", () => {
    expect(validateCustomOrderInput({ ...validOrder, shape: "squoval" }).ok).toBe(false);
    expect(validateCustomOrderInput({ ...validOrder, length: "xl" }).ok).toBe(false);
    expect(validateCustomOrderInput({ ...validOrder, sizingPreference: "whatever" }).ok).toBe(false);
  });

  it("normalises the conditional sizing fields to the chosen preference", () => {
    // The form always holds a default standardSize of "M"; it must not leak into
    // a submission that asks for a sizing kit or custom measurements.
    const kit = validateCustomOrderInput({ ...validOrder, sizingPreference: "kit_first" });
    expect(kit.ok && kit.data.standardSize).toBeNull();
    expect(kit.ok && kit.data.customMeasurements).toBeNull();

    const standard = validateCustomOrderInput({
      ...validOrder,
      sizingPreference: "standard",
      standardSize: "L",
      customMeasurements: "15/11/12/11/9 mm",
    });
    expect(standard.ok && standard.data.standardSize).toBe("L");
    expect(standard.ok && standard.data.customMeasurements).toBeNull();

    const custom = validateCustomOrderInput({
      ...validOrder,
      sizingPreference: "custom_measurements",
      standardSize: "M",
      customMeasurements: " 15/11/12/11/9 mm ",
    });
    expect(custom.ok && custom.data.standardSize).toBeNull();
    expect(custom.ok && custom.data.customMeasurements).toBe("15/11/12/11/9 mm");
  });

  it("rejects a preset size that is not offered", () => {
    const result = validateCustomOrderInput({ ...validOrder, sizingPreference: "standard", standardSize: "XXL" });
    expect(result.ok).toBe(false);
  });

  it("enforces the field caps that the database also enforces", () => {
    expect(validateCustomOrderInput({ ...validOrder, name: "n".repeat(121) }).ok).toBe(false);
    expect(validateCustomOrderInput({ ...validOrder, conceptDescription: "c".repeat(4001) }).ok).toBe(false);
    expect(validateCustomOrderInput({ ...validOrder, additionalNotes: "n".repeat(2001) }).ok).toBe(false);
    expect(validateCustomOrderInput({ ...validOrder, conceptDescription: "c".repeat(4000) }).ok).toBe(true);
  });

  it("ignores unknown and non-string fields instead of trusting them", () => {
    const result = validateCustomOrderInput({
      ...validOrder,
      id: "attacker-controlled",
      created_at: "1970-01-01",
      submissionToken: "not-a-uuid",
      name: 42,
    });
    expect(result.ok).toBe(false); // name must be a string
    const ok = validateCustomOrderInput({ ...validOrder, shape_filter: "drop table" });
    expect(ok.ok).toBe(true);
  });
});

/* -------------------------------------------------------------------------- */
/* WhatsApp number and "needed by" date                                        */
/* -------------------------------------------------------------------------- */

// 10:00 on 28 Nov 2026 in Lahore (UTC+5).
const NOW = new Date("2026-11-28T05:00:00Z");

describe("WhatsApp number (no phone column — it travels in the notes)", () => {
  it("appends a valid number to the notes", () => {
    const result = validateCustomOrderInput({ ...validOrder, whatsapp: " 0300 1234567 " }, NOW);
    expect(result.ok && result.data.additionalNotes).toBe("Please keep the chrome subtle.\n\nWhatsApp: 0300 1234567");

    const alone = validateCustomOrderInput({ ...validOrder, additionalNotes: "", whatsapp: "+92 300 1234567" }, NOW);
    expect(alone.ok && alone.data.additionalNotes).toBe("WhatsApp: +92 300 1234567");
  });

  it("leaves the notes alone when no number is given", () => {
    const result = validateCustomOrderInput({ ...validOrder, whatsapp: "" }, NOW);
    expect(result.ok && result.data.additionalNotes).toBe("Please keep the chrome subtle.");
  });

  it("rejects something that is not a phone number", () => {
    for (const whatsapp of ["123", "call me", "0".repeat(31)]) {
      const result = validateCustomOrderInput({ ...validOrder, whatsapp }, NOW);
      expect(result.ok, whatsapp).toBe(false);
      if (!result.ok) expect(Object.keys(result.errors)).toEqual(["whatsapp"]);
    }
  });

  it("keeps notes plus the number within the database cap", () => {
    const result = validateCustomOrderInput(
      { ...validOrder, additionalNotes: "n".repeat(1990), whatsapp: "03001234567" },
      NOW,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.additionalNotes).toBeDefined();
  });
});

describe("needed-by date", () => {
  it("offers tomorrow in Lahore as the earliest date", () => {
    expect(earliestNeededBy(NOW)).toBe("2026-11-29");
    // 23:30 on 28 Nov in Lahore is still the 28th there.
    expect(earliestNeededBy(new Date("2026-11-28T18:30:00Z"))).toBe("2026-11-29");
    // 00:30 on 29 Nov in Lahore, though UTC is still the 28th.
    expect(earliestNeededBy(new Date("2026-11-28T19:30:00Z"))).toBe("2026-11-30");
  });

  it("stores a picked future date in words", () => {
    expect(normaliseNeededBy("2026-12-20", NOW)).toEqual({ ok: true, value: "Sunday, 20 December 2026" });
    expect(normaliseNeededBy("", NOW)).toEqual({ ok: true, value: null });
  });

  it("rejects today, past, impossible and far-future dates", () => {
    expect(normaliseNeededBy("2026-11-28", NOW).ok).toBe(false);
    expect(normaliseNeededBy("2025-01-01", NOW).ok).toBe(false);
    expect(normaliseNeededBy("2026-02-30", NOW).ok).toBe(false);
    expect(normaliseNeededBy("2030-01-01", NOW).ok).toBe(false);
    expect(normaliseNeededBy("2026-11-29", NOW).ok).toBe(true);
  });

  it("still accepts free text from older clients, within the cap", () => {
    expect(normaliseNeededBy("Wedding weekend", NOW)).toEqual({ ok: true, value: "Wedding weekend" });
    expect(normaliseNeededBy("x".repeat(201), NOW).ok).toBe(false);
  });

  it("reports a past date on the eventDate field", () => {
    const result = validateCustomOrderInput({ ...validOrder, eventDate: "2026-01-01" }, NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(["eventDate"]);
  });
});

/* -------------------------------------------------------------------------- */
/* Form helpers                                                                */
/* -------------------------------------------------------------------------- */

describe("custom form helpers", () => {
  it("toggles colour chips inside the free-text colour field", () => {
    expect(toggleListItem("", "Red")).toBe("Red");
    expect(toggleListItem("dusty rose", "Gold")).toBe("dusty rose, Gold");
    expect(toggleListItem("dusty rose, gold", "Gold")).toBe("dusty rose");
    expect(hasListItem("Nude, soft pink", "Soft pink")).toBe(true);
    expect(hasListItem("Nude, soft pink", "Pink")).toBe(false);
  });

  it("turns a saved fit profile into a measurements line", () => {
    const profile = createFitProfile([16, 12, 13, 12, 10], "tape");
    expect(fitProfileMeasurements(profile)).toBe(
      "Thumb 16 · Index 12 · Middle 13 · Ring 12 · Pinky 10 mm · Recommended size: M (from Find my size)",
    );
    const custom = createFitProfile([19, 12, 13, 12, 10], "tape");
    expect(fitProfileMeasurements(custom)).toContain("Recommended size: custom fit");
    // Always fits the measurements column (500 chars).
    expect(fitProfileMeasurements(profile).length).toBeLessThanOrEqual(500);
  });

  it("writes the WhatsApp hand-off with the reference and the start of the idea", () => {
    expect(customRequestWhatsAppMessage("ABCD1234", "Milky pink with gold stars")).toBe(
      "Hi Fufs! I just sent a custom set request (ref ABCD1234) — Milky pink with gold stars",
    );
    const long = customRequestWhatsAppMessage("ABCD1234", `${"a".repeat(100)}\n\nmore`);
    expect(long).toContain(`— ${"a".repeat(80)}…`);
    expect(customRequestWhatsAppMessage("ABCD1234", "  ")).toBe("Hi Fufs! I just sent a custom set request (ref ABCD1234)");
  });

  it("restores a saved draft safely", () => {
    expect(CUSTOM_DRAFT_KEY).toBeTruthy();
    expect(parseCustomOrderDraft(null)).toBeNull();
    expect(parseCustomOrderDraft({ step: 2 })).toBeNull();

    const draft = parseCustomOrderDraft({
      form: { ...INITIAL_CUSTOM_ORDER_STATE, conceptDescription: "Red tips", shape: "squoval", sizingPreference: "nope", name: 42 },
      step: 7,
      useSavedFit: "yes",
      photoCount: 99,
    });
    expect(draft).not.toBeNull();
    expect(draft?.form.conceptDescription).toBe("Red tips");
    expect(draft?.form.shape).toBe(INITIAL_CUSTOM_ORDER_STATE.shape);
    expect(draft?.form.sizingPreference).toBe("");
    expect(draft?.form.name).toBe("");
    expect(draft?.step).toBe(0);
    expect(draft?.useSavedFit).toBeNull();
    expect(draft?.photoCount).toBe(6);

    expect(parseCustomOrderDraft({ form: {}, step: 1, useSavedFit: false })?.useSavedFit).toBe(false);
  });
});

/* -------------------------------------------------------------------------- */
/* Reference upload validation                                                */
/* -------------------------------------------------------------------------- */

describe("validateReferenceFiles", () => {
  const png = { filename: "mood.png", contentType: "image/png", sizeBytes: 2048 };

  it("treats a missing file list as no references", () => {
    expect(validateReferenceFiles(undefined)).toEqual({ ok: true, data: [] });
    expect(validateReferenceFiles([])).toEqual({ ok: true, data: [] });
  });

  it("accepts the types the uploader advertises", () => {
    for (const contentType of ALLOWED_REFERENCE_TYPES) {
      const result = validateReferenceFiles([{ ...png, contentType }]);
      expect(result.ok, contentType).toBe(true);
    }
  });

  it("rejects unsupported types, including non-images", () => {
    for (const contentType of ["image/svg+xml", "application/pdf", "text/html", ""]) {
      expect(validateReferenceFiles([{ ...png, contentType }]).ok, contentType).toBe(false);
    }
  });

  it("enforces the 6-file and 10 MB limits the uploader advertises", () => {
    const many = Array.from({ length: MAX_REFERENCE_FILES + 1 }, (_, i) => ({ ...png, filename: `f${i}.png` }));
    expect(validateReferenceFiles(many).ok).toBe(false);
    expect(validateReferenceFiles(many.slice(0, MAX_REFERENCE_FILES)).ok).toBe(true);

    expect(validateReferenceFiles([{ ...png, sizeBytes: MAX_REFERENCE_BYTES + 1 }]).ok).toBe(false);
    expect(validateReferenceFiles([{ ...png, sizeBytes: MAX_REFERENCE_BYTES }]).ok).toBe(true);
    expect(validateReferenceFiles([{ ...png, sizeBytes: 0 }]).ok).toBe(false);
    expect(validateReferenceFiles([{ ...png, sizeBytes: Number.NaN }]).ok).toBe(false);
  });

  it("sanitises filenames so a crafted name cannot influence the object path", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("C:\\windows\\system32\\evil.png")).toBe("evil.png");
    expect(sanitizeFilename("bad\u0000name.png")).toBe("badname.png");
    expect(sanitizeFilename("")).toBe("reference");
    expect(sanitizeFilename("x".repeat(400))).toHaveLength(255);

    const result = validateReferenceFiles([{ ...png, filename: "../../escape.png" }]);
    expect(result.ok && result.data[0].filename).toBe("escape.png");
  });
});

/* -------------------------------------------------------------------------- */
/* Object path authorization                                                   */
/* -------------------------------------------------------------------------- */

describe("reference object paths", () => {
  it("builds unpredictable, submission-scoped paths", () => {
    const objectId = "3f1b2c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
    const path = buildReferencePath(TOKEN, objectId, "image/png");

    expect(path).toBe(`custom-order-references/${TOKEN}/${objectId}.png`);
    expect(path).not.toContain("..");
    expect(isReferencePathInScope(path, TOKEN)).toBe(true);
  });

  it("maps each allowed type to a safe extension", () => {
    const objectId = "3f1b2c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
    expect(buildReferencePath(TOKEN, objectId, "image/jpeg")).toMatch(/\.jpg$/);
    expect(buildReferencePath(TOKEN, objectId, "image/webp")).toMatch(/\.webp$/);
    expect(buildReferencePath(TOKEN, objectId, "image/heic")).toMatch(/\.heic$/);
    expect(buildReferencePath(TOKEN, objectId, "image/gif")).toMatch(/\.gif$/);
  });

  it("refuses to build a path from malformed identifiers", () => {
    expect(() => buildReferencePath("not-a-uuid", "3f1b2c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", "image/png")).toThrow();
    expect(() => buildReferencePath(TOKEN, "../../../etc/passwd", "image/png")).toThrow();
  });

  it("authorizes only paths inside the submission's own folder", () => {
    const other = "11111111-2222-4333-8444-555555555555";
    const objectId = "3f1b2c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d";
    const mine = `custom-order-references/${TOKEN}/${objectId}.png`;

    expect(isReferencePathInScope(mine, TOKEN)).toBe(true);
    // Another submission's folder.
    expect(isReferencePathInScope(`custom-order-references/${other}/${objectId}.png`, TOKEN)).toBe(false);
    // Traversal and absolute paths.
    expect(isReferencePathInScope(`custom-order-references/${TOKEN}/../${other}/${objectId}.png`, TOKEN)).toBe(false);
    expect(isReferencePathInScope(`/${mine}`, TOKEN)).toBe(false);
    // Wrong prefix, wrong extension, nested folders, empty.
    expect(isReferencePathInScope(`${objectId}.png`, TOKEN)).toBe(false);
    expect(isReferencePathInScope(`custom-order-references/${TOKEN}/${objectId}.svg`, TOKEN)).toBe(false);
    expect(isReferencePathInScope(`custom-order-references/${TOKEN}/nested/${objectId}.png`, TOKEN)).toBe(false);
    expect(isReferencePathInScope("", TOKEN)).toBe(false);
    expect(isReferencePathInScope(mine, "not-a-uuid")).toBe(false);
    expect(isReferencePathInScope(null, TOKEN)).toBe(false);
    expect(isReferencePathInScope(42, TOKEN)).toBe(false);
  });

  it("recognises well-formed submission tokens only", () => {
    expect(isValidSubmissionToken(TOKEN)).toBe(true);
    expect(isValidSubmissionToken("0f8fad5bd9cb469fa16570867728950e")).toBe(false);
    expect(isValidSubmissionToken("")).toBe(false);
    expect(isValidSubmissionToken(undefined)).toBe(false);
    expect(isValidSubmissionToken({ toString: () => TOKEN })).toBe(false);
  });
});

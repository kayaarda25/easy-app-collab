import { test, expect } from "bun:test";
import { companySignupInput, canManageCompany, companyDetails } from "../lib/company.ts";

test("Firmenkonto nutzt dieselben Zugangsdaten mit Firmenmetadaten und Rückkehradresse", () => {
  expect(companySignupInput("firma@example.com", "abcdefgh", "https://app.flatch.ch")).toEqual({
    email: "firma@example.com", password: "abcdefgh",
    options: { data: { account_kind: "company" }, emailRedirectTo: "https://app.flatch.ch/firmen" },
  });
});
test("Firmenpasswort muss mindestens acht Zeichen haben", () => {
  expect(() => companySignupInput("firma@example.com", "1234567", "https://app.flatch.ch")).toThrow();
});
test("Services erst nach Mitarbeiterfreigabe", () => {
  expect(canManageCompany("pending")).toBe(false);
  expect(canManageCompany("rejected")).toBe(false);
  expect(canManageCompany(undefined)).toBe(false);
  expect(canManageCompany("approved")).toBe(true);
});
test("Firmenantrag enthält Eigentümer, Registrierungsland, Adresse und erreichbaren Kontakt", () => {
  const details = { legal_name: "Test Firma", contact_name: "Test Kontakt", owner_name: "Test Eigentümer", registration_country: "Schweiz", registration_number: "", registered_address: "Teststrasse 1", postal_code: "8000", phone: "+41000000000", city: "Zürich", country: "Schweiz", description: "" };
  expect(companyDetails.parse(details).owner_name).toBe("Test Eigentümer");
  for (const field of ["owner_name", "registration_country", "registered_address", "postal_code", "phone"]) {
    expect(() => companyDetails.parse({ ...details, [field]: "" })).toThrow();
  }
});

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
  const details = { legal_name: "Test Firma", contact_name: "Test Kontakt", owner_name: "Test Eigentümer", registration_country: "Schweiz", registration_number: "", registered_address: "Teststrasse 1", postal_code: "8000", phone: "+41000000000", city: "Zürich", country: "Schweiz", service_categories: ["cleaning", "transfer"], description: "Reinigung und Transfer in Zürich." };
  expect(companyDetails.parse(details).owner_name).toBe("Test Eigentümer");
  for (const field of ["owner_name", "registration_country", "registered_address", "postal_code", "phone"]) {
    expect(() => companyDetails.parse({ ...details, [field]: "" })).toThrow();
  }
});
test("Firmenantrag erfordert mindestens eine gültige Service-Kategorie und erlaubt mehrere", () => {
  const categories = companyDetails.shape.service_categories;
  expect(categories.parse(["cleaning", "transfer"])).toEqual(["cleaning", "transfer"]);
  expect(() => categories.parse([])).toThrow();
  expect(() => categories.parse(["unknown"])).toThrow();
});
test("Dienstleistungsbeschreibung ist verpflichtend und darf nicht nur Leerzeichen enthalten", () => {
  const description = companyDetails.shape.description;
  expect(() => description.parse("")).toThrow();
  expect(() => description.parse("          ")).toThrow();
  expect(description.parse("Reinigung in Zürich")).toBe("Reinigung in Zürich");
});

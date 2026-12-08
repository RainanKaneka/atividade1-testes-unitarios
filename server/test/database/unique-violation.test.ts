import { isUniqueViolation } from "../../src/database/unique-violation";

describe("isUniqueViolation", () => {
  test('deve retornar true para erro PostgreSQL com code "23505"', () => {
    expect(isUniqueViolation({ code: "23505" })).toBe(true);
  });

  test.each([
    ["null", null],
    ["undefined", undefined],
    ['string "23505"', "23505"],
    ["número 23503", 23503],
    ["objeto vazio", {}],
    ['objeto com code "outro"', { code: "outro" }],
  ])("deve retornar false para %s", (_label, input) => {
    expect(isUniqueViolation(input)).toBe(false);
  });
});

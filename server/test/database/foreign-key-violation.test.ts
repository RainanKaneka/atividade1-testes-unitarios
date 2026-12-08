import { isForeignKeyViolation } from "../../src/database/foreign-key-violation";

describe("isForeignKeyViolation", () => {
  test('deve retornar true para erro PostgreSQL com code "23503"', () => {
    expect(isForeignKeyViolation({ code: "23503" })).toBe(true);
  });

  test.each([
    ["null", null],
    ["undefined", undefined],
    ['string "23505"', "23505"],
    ["número 23503", 23503],
    ["objeto vazio", {}],
    ['objeto com code "outro"', { code: "outro" }],
  ])("deve retornar false para %s", (_label, input) => {
    expect(isForeignKeyViolation(input)).toBe(false);
  });
});

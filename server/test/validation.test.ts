import { HttpError } from "../src/errors";
import {
  parseId,
  positiveInteger,
  validateBody,
  validateName,
} from "../src/validation";

function expectBadRequest(action: () => unknown): void {
  let caught: unknown;

  try {
    action();
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(HttpError);
  expect((caught as HttpError).statusCode).toBe(400);
}

describe("validation", () => {
  describe("positiveInteger", () => {
    test.each([1, 2147483647])(
      "deve retornar o próprio número quando recebe o inteiro positivo válido %p",
      (value) => {
        expect(positiveInteger(value, "RA")).toBe(value);
      },
    );

    test.each([
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      2147483648,
      "123",
      null,
      undefined,
    ])(
      "deve lançar HttpError 400 quando recebe o valor inválido %p",
      (value) => {
        expectBadRequest(() => positiveInteger(value, "RA"));
      },
    );
  });

  describe("parseId", () => {
    test.each([
      ["1", 1],
      ["2147483647", 2147483647],
    ])(
      "deve converter a string numérica válida %p para o inteiro %i",
      (input, expected) => {
        expect(parseId(input, "RA")).toBe(expected);
      },
    );

    test.each([
      "1abc",
      "1.2",
      "1e2",
      "",
      "-1",
      "0",
      "2147483648",
      123,
    ])(
      "deve lançar HttpError 400 quando recebe o identificador inválido %p",
      (value) => {
        expectBadRequest(() => parseId(value, "RA"));
      },
    );
  });

  describe("validateName", () => {
    test.each([
      ["nome mínimo válido", "Ana"],
      ["nome no limite de 100 caracteres", "a".repeat(100)],
    ])("deve retornar o nome recebido para %s", (_label, value) => {
      expect(validateName(value)).toBe(value);
    });

    test.each([
      ["string vazia", ""],
      ["menos de 3 caracteres", "ab"],
      ["apenas espaços", "   "],
      ["espaços nas extremidades com menos de 3 caracteres úteis", " a "],
      ["101 caracteres (acima do limite)", "a".repeat(101)],
      ["número", 123],
      ["null", null],
      ["undefined", undefined],
    ])(
      "deve lançar HttpError 400 para nome inválido (%s)",
      (_label, value) => {
        expectBadRequest(() => validateName(value));
      },
    );
  });

  describe("validateBody", () => {
    test("deve retornar a mesma referência sem modificar um objeto congelado", () => {
      const frozenBody = Object.freeze({ name: "Ana" });

      const result = validateBody(frozenBody);

      expect(result).toBe(frozenBody);
      expect(result).toEqual({ name: "Ana" });
    });

    test.each([
      ["null", null],
      ["undefined", undefined],
      ["array", []],
      ["string", "Ana"],
      ["número", 12],
    ])(
      "deve lançar HttpError 400 quando o corpo é inválido (%s)",
      (_label, value) => {
        expectBadRequest(() => validateBody(value));
      },
    );

    test("deve aceitar campos extras e retornar a mesma referência sem alterar o objeto", () => {
      const body = { name: "Ana", extra: true };

      const result = validateBody(body);

      expect(result).toBe(body);
      expect(result).toEqual({ name: "Ana", extra: true });
    });
  });
});

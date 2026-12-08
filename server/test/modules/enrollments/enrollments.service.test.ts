import { HttpError } from "../../../src/errors";
import type {
  Enrollment,
  EnrollmentRepository,
} from "../../../src/modules/enrollments/enrollments.repository";
import { EnrollmentsService } from "../../../src/modules/enrollments/enrollments.service";

async function expectHttpError(
  promise: Promise<unknown>,
  expectedStatusCode: number,
): Promise<void> {
  let caught: unknown;

  try {
    await promise;
  } catch (error) {
    caught = error;
  }

  expect(caught).toBeInstanceOf(HttpError);
  expect((caught as HttpError).statusCode).toBe(expectedStatusCode);
}

describe("EnrollmentsService", () => {
  const fixedDate = new Date("2026-11-13T10:00:00.000Z");
  let repository: jest.Mocked<EnrollmentRepository>;
  let service: EnrollmentsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new EnrollmentsService(repository);
  });

  test("deve criar uma matrícula válida encaminhando studentRa e courseId separados nessa ordem", async () => {
    const enrollment: Enrollment = {
      studentRa: 123,
      courseId: 1,
      enrolledAt: fixedDate,
    };
    repository.create.mockResolvedValueOnce(enrollment);

    const result = await service.create({ studentRa: 123, courseId: 1 });

    expect(result).toEqual(enrollment);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith(123, 1);
  });

  test.each([
    ["studentRa inválido (0)", { studentRa: 0, courseId: 1 }],
    ["courseId inválido (0)", { studentRa: 123, courseId: 0 }],
  ])(
    "deve lançar erro 400 para chave inválida (%s) sem chamar repository.create",
    async (_label, input) => {
      await expectHttpError(service.create(input), 400);
      expect(repository.create).not.toHaveBeenCalled();
    },
  );

  test("deve lançar erro 404 quando repository.create rejeita com violação de chave estrangeira (23503)", async () => {
    repository.create.mockRejectedValueOnce({ code: "23503" });

    await expectHttpError(
      service.create({ studentRa: 123, courseId: 1 }),
      404,
    );
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  test("deve lançar erro 409 quando repository.create rejeita com matrícula duplicada (23505)", async () => {
    repository.create.mockRejectedValueOnce({ code: "23505" });

    await expectHttpError(
      service.create({ studentRa: 123, courseId: 1 }),
      409,
    );
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  test("deve lançar erro 404 quando findOne(123, 1) retorna undefined encaminhando os IDs na ordem correta", async () => {
    repository.findOne.mockResolvedValueOnce(undefined);

    await expectHttpError(service.findOne(123, 1), 404);
    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123, 1);
  });

  test("deve propagar exatamente a mesma instância de erro inesperado na criação", async () => {
    const unexpectedError = new Error("Falha inesperada ao matricular");
    repository.create.mockRejectedValueOnce(unexpectedError);

    let caught: unknown;
    try {
      await service.create({ studentRa: 123, courseId: 1 });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(unexpectedError);
  });

  test("deve listar matrículas e chamar repository.findAll uma única vez sem argumentos", async () => {
    const enrollments: Enrollment[] = [
      { studentRa: 123, courseId: 1, enrolledAt: fixedDate },
      { studentRa: 123, courseId: 2, enrolledAt: fixedDate },
    ];
    repository.findAll.mockResolvedValueOnce(enrollments);

    const result = await service.findAll();

    expect(result).toEqual(enrollments);
    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(repository.findAll).toHaveBeenCalledWith();
  });

  test("deve retornar matrícula existente em findOne(123, 1) chamando repository.findOne com ambos os IDs", async () => {
    const enrollment: Enrollment = {
      studentRa: 123,
      courseId: 1,
      enrolledAt: fixedDate,
    };
    repository.findOne.mockResolvedValueOnce(enrollment);

    const result = await service.findOne(123, 1);

    expect(result).toEqual(enrollment);
    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123, 1);
  });
});

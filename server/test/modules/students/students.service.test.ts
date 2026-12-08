import { HttpError } from "../../../src/errors";
import type {
  Student,
  StudentRepository,
} from "../../../src/modules/students/students.repository";
import { StudentsService } from "../../../src/modules/students/students.service";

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

describe("StudentsService", () => {
  let repository: jest.Mocked<StudentRepository>;
  let service: StudentsService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new StudentsService(repository);
  });

  test("deve criar um aluno válido e encaminhar { ra, name } para repository.create", async () => {
    const student: Student = { ra: 123, name: "Ana" };
    repository.create.mockResolvedValueOnce(student);

    const result = await service.create({ ra: 123, name: "Ana" });

    expect(result).toEqual(student);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith({ ra: 123, name: "Ana" });
  });

  test("deve lançar erro 400 para RA inválido (0) sem chamar repository.create", async () => {
    await expectHttpError(service.create({ ra: 0, name: "Ana" }), 400);
    expect(repository.create).not.toHaveBeenCalled();
  });

  test("deve lançar erro 409 quando repository.create rejeita com RA duplicado (23505)", async () => {
    repository.create.mockRejectedValueOnce({ code: "23505" });

    await expectHttpError(service.create({ ra: 123, name: "Ana" }), 409);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  test("deve lançar erro 404 quando findOne(123) retorna undefined", async () => {
    repository.findOne.mockResolvedValueOnce(undefined);

    await expectHttpError(service.findOne(123), 404);
    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123);
  });

  test("deve propagar exatamente a mesma instância de erro inesperado na criação", async () => {
    const unexpectedError = new Error("Erro de conexão ao criar aluno");
    repository.create.mockRejectedValueOnce(unexpectedError);

    let caught: unknown;
    try {
      await service.create({ ra: 123, name: "Ana" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(unexpectedError);
  });

  test("deve listar alunos e chamar repository.findAll uma única vez sem argumentos", async () => {
    const students: Student[] = [
      { ra: 123, name: "Ana" },
      { ra: 456, name: "Bruno" },
    ];
    repository.findAll.mockResolvedValueOnce(students);

    const result = await service.findAll();

    expect(result).toEqual(students);
    expect(repository.findAll).toHaveBeenCalledTimes(1);
    expect(repository.findAll).toHaveBeenCalledWith();
  });

  test("deve retornar aluno existente em findOne(123) chamando repository.findOne uma vez com 123", async () => {
    const student: Student = { ra: 123, name: "Ana" };
    repository.findOne.mockResolvedValueOnce(student);

    const result = await service.findOne(123);

    expect(result).toEqual(student);
    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123);
  });
});

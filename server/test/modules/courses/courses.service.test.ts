import { HttpError } from "../../../src/errors";
import type {
  Course,
  CourseRepository,
} from "../../../src/modules/courses/courses.repository";
import { CoursesService } from "../../../src/modules/courses/courses.service";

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

describe("CoursesService", () => {
  let repository: jest.Mocked<CourseRepository>;
  let service: CoursesService;

  beforeEach(() => {
    repository = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
    };
    service = new CoursesService(repository);
  });

  test("deve criar uma disciplina válida e chamar repository.create uma única vez (mock)", async () => {
    const created: Course = { id: 1, name: "Qualidade" };
    repository.create.mockResolvedValueOnce(created);

    const result = await service.create({ name: "Qualidade" });

    expect(result).toEqual(created);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith({ name: "Qualidade" });
  });

  test.each([
    ["corpo nulo", null],
    ["objeto vazio", {}],
    ["nome muito curto", { name: "A" }],
  ])(
    "deve lançar erro 400 na criação inválida (%s) sem chamar repository.create",
    async (_label, invalidInput) => {
      await expectHttpError(service.create(invalidInput), 400);
      expect(repository.create).not.toHaveBeenCalled();
    },
  );

  test("deve lançar erro 409 quando repository.create rejeita com violação de unicidade (23505)", async () => {
    repository.create.mockRejectedValueOnce({ code: "23505" });

    await expectHttpError(service.create({ name: "Qualidade" }), 409);
    expect(repository.create).toHaveBeenCalledTimes(1);
  });

  test("deve listar disciplinas usando stub com resposta predefinida", async () => {
    const courses: Course[] = [
      { id: 1, name: "Qualidade" },
      { id: 2, name: "Engenharia de Software" },
    ];
    const stubRepository: CourseRepository = {
      create: jest.fn(),
      findAll: jest.fn().mockResolvedValueOnce(courses),
      findOne: jest.fn(),
    };
    const serviceWithStub = new CoursesService(stubRepository);

    const result = await serviceWithStub.findAll();

    expect(result).toEqual(courses);
    expect(stubRepository.findAll).toHaveBeenCalledTimes(1);
    expect(stubRepository.findAll).toHaveBeenCalledWith();
  });

  test("deve retornar a disciplina existente em findOne(123) encaminhando o ID ao repositório", async () => {
    const course: Course = { id: 123, name: "Banco de Dados" };
    repository.findOne.mockResolvedValueOnce(course);

    const result = await service.findOne(123);

    expect(result).toEqual(course);
    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123);
  });

  test("deve lançar erro 404 quando findOne(123) retorna undefined", async () => {
    repository.findOne.mockResolvedValueOnce(undefined);

    await expectHttpError(service.findOne(123), 404);
    expect(repository.findOne).toHaveBeenCalledTimes(1);
    expect(repository.findOne).toHaveBeenCalledWith(123);
  });

  test("deve lançar erro 400 quando findOne recebe identificador inválido (0) sem consultar o repositório", async () => {
    await expectHttpError(service.findOne(0), 400);
    expect(repository.findOne).not.toHaveBeenCalled();
  });

  test("deve propagar exatamente a mesma instância de erro inesperado em create", async () => {
    const unexpectedError = new Error("Falha inesperada em create");
    repository.create.mockRejectedValueOnce(unexpectedError);

    let caught: unknown;
    try {
      await service.create({ name: "Qualidade" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(unexpectedError);
  });

  test("deve propagar exatamente a mesma instância de erro inesperado em findAll", async () => {
    const unexpectedError = new Error("Falha inesperada em findAll");
    repository.findAll.mockRejectedValueOnce(unexpectedError);

    let caught: unknown;
    try {
      await service.findAll();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(unexpectedError);
  });

  test("deve propagar exatamente a mesma instância de erro inesperado em findOne", async () => {
    const unexpectedError = new Error("Falha inesperada em findOne");
    repository.findOne.mockRejectedValueOnce(unexpectedError);

    let caught: unknown;
    try {
      await service.findOne(123);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(unexpectedError);
  });

  test("deve observar findOne de um stub existente usando jest.spyOn (spy)", async () => {
    const stubRepository: CourseRepository = {
      async create(data) {
        return { id: 1, name: data.name };
      },
      async findAll() {
        return [];
      },
      async findOne(id) {
        return { id, name: "Qualidade" };
      },
    };
    const findOneSpy = jest.spyOn(stubRepository, "findOne");
    const serviceWithStub = new CoursesService(stubRepository);

    const result = await serviceWithStub.findOne(1);

    expect(result).toEqual({ id: 1, name: "Qualidade" });
    expect(findOneSpy).toHaveBeenCalledTimes(1);
    expect(findOneSpy).toHaveBeenCalledWith(1);
  });

  test("deve descartar campos extras e enviar somente { name } para repository.create", async () => {
    const created: Course = { id: 10, name: "Qualidade" };
    repository.create.mockResolvedValueOnce(created);

    const result = await service.create({ name: "Qualidade", extra: true });

    expect(result).toEqual(created);
    expect(repository.create).toHaveBeenCalledTimes(1);
    expect(repository.create).toHaveBeenCalledWith({ name: "Qualidade" });
  });
});

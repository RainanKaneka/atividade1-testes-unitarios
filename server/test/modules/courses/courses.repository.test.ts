import type { Database } from "../../../src/database/connection";
import {
  PgCourseRepository,
  type Course,
} from "../../../src/modules/courses/courses.repository";

function normalizeSql(sql: string): string {
  return sql.replace(/\s+/g, " ").trim();
}

describe("PgCourseRepository", () => {
  let query: jest.Mock<Promise<{ rows: Course[] }>, [string, unknown[]?]>;
  let db: Database;
  let repository: PgCourseRepository;

  beforeEach(() => {
    query = jest.fn<Promise<{ rows: Course[] }>, [string, unknown[]?]>();
    db = {
      query: query as unknown as Database["query"],
    };
    repository = new PgCourseRepository(db);
  });

  test("deve inserir uma disciplina com SQL parametrizado e retornar o registro criado", async () => {
    const created: Course = { id: 1, name: "Qualidade" };
    query.mockResolvedValueOnce({ rows: [created] });

    const result = await repository.create({ name: "Qualidade" });

    expect(result).toEqual(created);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "INSERT INTO courses (name) VALUES ($1) RETURNING id, name",
    );
    expect(params).toEqual(["Qualidade"]);
  });

  test("deve listar disciplinas ordenadas por id sem enviar array de parâmetros", async () => {
    const courses: Course[] = [
      { id: 1, name: "Qualidade" },
      { id: 2, name: "Banco de Dados" },
    ];
    query.mockResolvedValueOnce({ rows: courses });

    const result = await repository.findAll();

    expect(result).toEqual(courses);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]).toHaveLength(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe("SELECT id, name FROM courses ORDER BY id");
    expect(params).toBeUndefined();
  });

  test("deve retornar lista vazia quando findAll recebe rows vazio", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const result = await repository.findAll();

    expect(result).toEqual([]);
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("deve buscar disciplina existente por id = $1 com parâmetro [7]", async () => {
    const course: Course = { id: 7, name: "Qualidade" };
    query.mockResolvedValueOnce({ rows: [course] });

    const result = await repository.findOne(7);

    expect(result).toEqual(course);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT id, name FROM courses WHERE id = $1",
    );
    expect(params).toEqual([7]);
  });

  test("deve retornar undefined quando findOne recebe rows vazio", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const result = await repository.findOne(7);

    expect(result).toBeUndefined();
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("deve propagar a mesma instância de erro do banco em create", async () => {
    const dbError = new Error("Falha ao inserir disciplina");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.create({ name: "Qualidade" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });

  test("deve propagar a mesma instância de erro do banco em findAll", async () => {
    const dbError = new Error("Falha ao listar disciplinas");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.findAll();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });

  test("deve propagar a mesma instância de erro do banco em findOne", async () => {
    const dbError = new Error("Falha ao buscar disciplina");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.findOne(7);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });
});

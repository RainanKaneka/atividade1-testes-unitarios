import type { Database } from "../../../src/database/connection";
import {
  PgStudentRepository,
  type Student,
} from "../../../src/modules/students/students.repository";

function normalizeSql(sql: string): string {
  return sql.replace(/\s+/g, " ").trim();
}

describe("PgStudentRepository", () => {
  let query: jest.Mock<Promise<{ rows: Student[] }>, [string, unknown[]?]>;
  let db: Database;
  let repository: PgStudentRepository;

  beforeEach(() => {
    query = jest.fn<Promise<{ rows: Student[] }>, [string, unknown[]?]>();
    db = {
      query: query as unknown as Database["query"],
    };
    repository = new PgStudentRepository(db);
  });

  test("deve inserir um aluno com SQL parametrizado e retornar o registro criado", async () => {
    const created: Student = { ra: 123, name: "Ana" };
    query.mockResolvedValueOnce({ rows: [created] });

    const result = await repository.create({ ra: 123, name: "Ana" });

    expect(result).toEqual(created);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "INSERT INTO students (ra, name) VALUES ($1, $2) RETURNING ra, name",
    );
    expect(params).toEqual([123, "Ana"]);
  });

  test("deve listar alunos ordenados por name sem enviar array de parâmetros", async () => {
    const students: Student[] = [
      { ra: 123, name: "Ana" },
      { ra: 456, name: "Bruno" },
    ];
    query.mockResolvedValueOnce({ rows: students });

    const result = await repository.findAll();

    expect(result).toEqual(students);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]).toHaveLength(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT ra, name FROM students ORDER BY name",
    );
    expect(params).toBeUndefined();
  });

  test("deve retornar lista vazia quando findAll recebe rows vazio", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const result = await repository.findAll();

    expect(result).toEqual([]);
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("deve buscar aluno existente por ra = $1 com parâmetro [123]", async () => {
    const student: Student = { ra: 123, name: "Ana" };
    query.mockResolvedValueOnce({ rows: [student] });

    const result = await repository.findOne(123);

    expect(result).toEqual(student);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      "SELECT ra, name FROM students WHERE ra = $1",
    );
    expect(params).toEqual([123]);
  });

  test("deve retornar undefined quando findOne recebe rows vazio", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const result = await repository.findOne(123);

    expect(result).toBeUndefined();
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("deve propagar a mesma instância de erro do banco em create", async () => {
    const dbError = new Error("Falha ao inserir aluno");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.create({ ra: 123, name: "Ana" });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });

  test("deve propagar a mesma instância de erro do banco em findAll", async () => {
    const dbError = new Error("Falha ao listar alunos");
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
    const dbError = new Error("Falha ao buscar aluno");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.findOne(123);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });
});

import type { Database } from "../../../src/database/connection";
import {
  PgEnrollmentRepository,
  type Enrollment,
} from "../../../src/modules/enrollments/enrollments.repository";

function normalizeSql(sql: string): string {
  return sql.replace(/\s+/g, " ").trim();
}

describe("PgEnrollmentRepository", () => {
  const enrolledAt = new Date("2026-11-13T10:00:00.000Z");
  let query: jest.Mock<Promise<{ rows: Enrollment[] }>, [string, unknown[]?]>;
  let db: Database;
  let repository: PgEnrollmentRepository;

  beforeEach(() => {
    query = jest.fn<Promise<{ rows: Enrollment[] }>, [string, unknown[]?]>();
    db = {
      query: query as unknown as Database["query"],
    };
    repository = new PgEnrollmentRepository(db);
  });

  test("deve inserir matrícula com aliases em camelCase e parâmetros [123, 7]", async () => {
    const created: Enrollment = {
      studentRa: 123,
      courseId: 7,
      enrolledAt,
    };
    query.mockResolvedValueOnce({ rows: [created] });

    const result = await repository.create(123, 7);

    expect(result).toEqual({
      studentRa: 123,
      courseId: 7,
      enrolledAt,
    });
    expect(result.enrolledAt).toBe(enrolledAt);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      'INSERT INTO enrollments (student_ra, course_id) VALUES ($1, $2) RETURNING student_ra AS "studentRa", course_id AS "courseId", enrolled_at AS "enrolledAt"',
    );
    expect(params).toEqual([123, 7]);
  });

  test("deve listar matrículas com aliases em camelCase ordenadas por student_ra, course_id sem parâmetros", async () => {
    const enrollments: Enrollment[] = [
      { studentRa: 123, courseId: 7, enrolledAt },
      { studentRa: 456, courseId: 2, enrolledAt },
    ];
    query.mockResolvedValueOnce({ rows: enrollments });

    const result = await repository.findAll();

    expect(result).toEqual(enrollments);
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]).toHaveLength(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      'SELECT student_ra AS "studentRa", course_id AS "courseId", enrolled_at AS "enrolledAt" FROM enrollments ORDER BY student_ra, course_id',
    );
    expect(params).toBeUndefined();
  });

  test("deve retornar lista vazia quando findAll recebe rows vazio", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const result = await repository.findAll();

    expect(result).toEqual([]);
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("deve buscar matrícula existente com student_ra = $1 AND course_id = $2 e parâmetros [123, 7]", async () => {
    const enrollment: Enrollment = {
      studentRa: 123,
      courseId: 7,
      enrolledAt,
    };
    query.mockResolvedValueOnce({ rows: [enrollment] });

    const result = await repository.findOne(123, 7);

    expect(result).toEqual({
      studentRa: 123,
      courseId: 7,
      enrolledAt,
    });
    expect(result?.enrolledAt).toBe(enrolledAt);
    expect(query).toHaveBeenCalledTimes(1);
    const [sql, params] = query.mock.calls[0];
    expect(normalizeSql(sql)).toBe(
      'SELECT student_ra AS "studentRa", course_id AS "courseId", enrolled_at AS "enrolledAt" FROM enrollments WHERE student_ra = $1 AND course_id = $2',
    );
    expect(params).toEqual([123, 7]);
  });

  test("deve retornar undefined quando findOne recebe rows vazio", async () => {
    query.mockResolvedValueOnce({ rows: [] });

    const result = await repository.findOne(123, 7);

    expect(result).toBeUndefined();
    expect(query).toHaveBeenCalledTimes(1);
  });

  test("deve propagar a mesma instância de erro do banco em create", async () => {
    const dbError = new Error("Falha ao inserir matrícula");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.create(123, 7);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });

  test("deve propagar a mesma instância de erro do banco em findAll", async () => {
    const dbError = new Error("Falha ao listar matrículas");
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
    const dbError = new Error("Falha ao buscar matrícula");
    query.mockRejectedValueOnce(dbError);

    let caught: unknown;
    try {
      await repository.findOne(123, 7);
    } catch (error) {
      caught = error;
    }

    expect(caught).toBe(dbError);
  });
});

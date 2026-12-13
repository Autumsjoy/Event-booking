import { ConflictError } from '../errors';
import { Db, isUniqueViolation } from '../db';
import { Role, UserRow } from '../models';

const COLUMNS = 'id, name, email, password_hash AS passwordHash, role';

export class UserRepository {
  constructor(private readonly db: Db) {}

  create(input: { name: string; email: string; passwordHash: string; role: Role }): UserRow {
    try {
      const info = this.db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (@name, @email, @passwordHash, @role)')
        .run(input);
      return this.findById(Number(info.lastInsertRowid)) as UserRow;
    } catch (err) {
      if (isUniqueViolation(err)) throw new ConflictError('Email is already registered');
      throw err;
    }
  }

  findById(id: number): UserRow | undefined {
    return this.db.prepare(`SELECT ${COLUMNS} FROM users WHERE id = ?`).get(id) as UserRow | undefined;
  }

  findByEmail(email: string): UserRow | undefined {
    return this.db.prepare(`SELECT ${COLUMNS} FROM users WHERE email = ?`).get(email) as UserRow | undefined;
  }
}

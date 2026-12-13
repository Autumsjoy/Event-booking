import bcrypt from 'bcryptjs';
import { signToken } from '../auth/tokens';
import { config } from '../config';
import { UnauthorizedError } from '../errors';
import { PublicUser, UserRow } from '../models';
import { UserRepository } from '../repositories/userRepository';
import { LoginInput, RegisterInput } from '../validation/authSchemas';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const toPublicUser = (u: UserRow): PublicUser => ({ id: u.id, name: u.name, email: u.email, role: u.role });

export class AuthService {
  constructor(private readonly users: UserRepository) {}

  /** Public sign-up always creates a regular user; admins are provisioned out-of-band (see `npm run seed`). */
  async register(input: RegisterInput): Promise<AuthResult> {
    const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);
    const row = this.users.create({ name: input.name, email: input.email, passwordHash, role: 'user' });
    const user = toPublicUser(row);
    return { user, token: signToken(user) };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const row = this.users.findByEmail(input.email);
    // Same error for unknown email and wrong password so attackers cannot probe which emails exist.
    const ok = row ? await bcrypt.compare(input.password, row.passwordHash) : false;
    if (!row || !ok) throw new UnauthorizedError('Invalid email or password');
    const user = toPublicUser(row);
    return { user, token: signToken(user) };
  }
}

import type { AuthUser, LoginInput, RegisterInput } from '@sinapse/shared';
import { AppError } from '../domain/errors.js';
import {
  generateFamilyId,
  generateRefreshToken,
  hashRefreshToken,
  REFRESH_TTL_MS,
  signAccessToken,
} from '../lib/jwt.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import type { AuthRepository, StoredUserRecord } from '../repositories/contracts.js';

export interface AuthSessionTokens {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

function toAuthUser(record: StoredUserRecord): AuthUser {
  return {
    id: record.id,
    email: record.email,
    name: record.name,
    avatarUrl: record.avatarUrl,
    onboardingCompletedAt: record.onboardingCompletedAt
      ? record.onboardingCompletedAt.toISOString()
      : null,
    createdAt: record.createdAt.toISOString(),
    preferences: record.preferences,
  };
}

export class AuthService {
  constructor(private readonly authRepo: AuthRepository) {}

  async register(
    input: RegisterInput,
    meta: { userAgent: string | null; ipAddress: string | null },
  ): Promise<AuthSessionTokens> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.authRepo.findUserByEmail(normalizedEmail);
    if (existing) {
      throw new AppError('Já existe uma conta cadastrada com este e-mail.', 409, 'EMAIL_ALREADY_IN_USE');
    }

    const passwordHash = await hashPassword(input.password);
    const created = await this.authRepo.createUser({
      name: input.name,
      email: normalizedEmail,
      passwordHash,
    });

    return this.issueTokensForUser(created, meta);
  }

  async login(
    input: LoginInput,
    meta: { userAgent: string | null; ipAddress: string | null },
  ): Promise<AuthSessionTokens> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.authRepo.findUserByEmail(normalizedEmail);
    if (!user) {
      throw new AppError('E-mail ou senha inválidos.', 401, 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(user.passwordHash, input.password);
    if (!valid) {
      throw new AppError('E-mail ou senha inválidos.', 401, 'INVALID_CREDENTIALS');
    }

    return this.issueTokensForUser(user, meta);
  }

  async refresh(
    rawRefreshToken: string | undefined,
    meta: { userAgent: string | null; ipAddress: string | null },
  ): Promise<AuthSessionTokens> {
    if (!rawRefreshToken || rawRefreshToken.trim().length === 0) {
      throw new AppError('Refresh token ausente.', 401, 'INVALID_REFRESH_TOKEN');
    }

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const stored = await this.authRepo.findRefreshTokenByHash(tokenHash);
    if (!stored) {
      throw new AppError('Sessão inválida ou encerrada.', 401, 'INVALID_REFRESH_TOKEN');
    }

    if (stored.revokedAt !== null) {
      await this.authRepo.revokeTokenFamily(stored.familyId);
      throw new AppError(
        'Tentativa de reutilização de token detectada. Sessão revogada por segurança.',
        401,
        'TOKEN_REUSE_DETECTED',
      );
    }

    if (stored.expiresAt.getTime() <= Date.now()) {
      await this.authRepo.revokeRefreshTokenByHash(tokenHash);
      throw new AppError('Sessão expirada. Faça login novamente.', 401, 'REFRESH_TOKEN_EXPIRED');
    }

    const user = await this.authRepo.findUserById(stored.userId);
    if (!user) {
      await this.authRepo.revokeTokenFamily(stored.familyId);
      throw new AppError('Usuário não encontrado.', 401, 'INVALID_REFRESH_TOKEN');
    }

    const newRawRefresh = generateRefreshToken();
    const newHash = hashRefreshToken(newRawRefresh);
    const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

    await this.authRepo.rotateRefreshToken({
      oldTokenId: stored.id,
      userId: user.id,
      newTokenHash: newHash,
      familyId: stored.familyId,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    });

    const accessToken = await signAccessToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    });

    return {
      accessToken,
      refreshToken: newRawRefresh,
      user: toAuthUser(user),
    };
  }

  async logout(rawRefreshToken: string | undefined): Promise<void> {
    if (!rawRefreshToken) return;
    const tokenHash = hashRefreshToken(rawRefreshToken);
    await this.authRepo.revokeRefreshTokenByHash(tokenHash);
  }

  async getMe(userId: string): Promise<AuthUser> {
    const user = await this.authRepo.findUserById(userId);
    if (!user) {
      throw new AppError('Usuário não encontrado.', 404, 'USER_NOT_FOUND');
    }
    return toAuthUser(user);
  }

  private async issueTokensForUser(
    user: StoredUserRecord,
    meta: { userAgent: string | null; ipAddress: string | null },
  ): Promise<AuthSessionTokens> {
    const rawRefresh = generateRefreshToken();
    const tokenHash = hashRefreshToken(rawRefresh);
    const familyId = generateFamilyId();
    const expiresAt = new Date(Date.now() + REFRESH_TTL_MS);

    await this.authRepo.createRefreshToken({
      userId: user.id,
      tokenHash,
      familyId,
      userAgent: meta.userAgent,
      ipAddress: meta.ipAddress,
      expiresAt,
    });

    const accessToken = await signAccessToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    });

    return {
      accessToken,
      refreshToken: rawRefresh,
      user: toAuthUser(user),
    };
  }
}

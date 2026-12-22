import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Prisma, User } from "@prisma/client";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { InvalidRefreshToken } from "../common/problem/domain-errors";
import { env } from "../config/env";
import { PrismaService } from "../prisma/prisma.service";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

@Injectable()
export class TokensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    @InjectPinoLogger(TokensService.name) private readonly logger: PinoLogger,
  ) {}

  async issuePair(user: User, familyId: string = randomUUID(), db: Prisma.TransactionClient = this.prisma) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role },
      { secret: env.JWT_ACCESS_SECRET, expiresIn: env.JWT_ACCESS_TTL_SECONDS },
    );
    const refreshToken = randomBytes(32).toString("base64url");
    await db.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + env.REFRESH_TTL_DAYS * 86_400_000),
      },
    });
    return { accessToken, refreshToken };
  }

  async rotate(raw: string) {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(raw) },
      include: { user: true },
    });
    if (!token || token.revokedAt || token.expiresAt < new Date()) throw new InvalidRefreshToken();
    if (token.usedAt) return this.reuse(token.familyId);

    // Позначка і новий токен в одній транзакції: паралельний запит чекає на її
    // завершення, тому відкликання сімейства зачепить і щойно створений токен.
    const pair = await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.refreshToken.updateMany({
        where: { id: token.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      return count === 0 ? null : this.issuePair(token.user, token.familyId, tx);
    });
    if (!pair) return this.reuse(token.familyId);
    return { ...pair, user: token.user };
  }

  async logout(raw: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) } });
    if (token) await this.revokeFamily(token.familyId);
  }

  private async reuse(familyId: string): Promise<never> {
    await this.revokeFamily(familyId);
    this.logger.warn({ familyId }, "refresh token reuse detected");
    throw new InvalidRefreshToken();
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}

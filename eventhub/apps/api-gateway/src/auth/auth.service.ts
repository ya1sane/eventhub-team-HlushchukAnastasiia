import { Injectable } from "@nestjs/common";
import { Prisma, User } from "@prisma/client";
import * as argon2 from "argon2";
import type { LoginBody, RegisterBody, User as UserDto } from "@eventhub/contracts";
import { EmailTaken, InvalidCredentials, Unauthenticated } from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import { TokensService } from "./tokens.service";

const ARGON = { type: argon2.argon2id as 2, memoryCost: 65536, timeCost: 3 };

export const toUserDto = ({ id, email, role }: User): UserDto => ({ id, email, role });

@Injectable()
export class AuthService {
  private readonly dummyHash = argon2.hash("dummy-password", ARGON);

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
  ) {}

  async register({ email, password }: RegisterBody) {
    const passwordHash = await argon2.hash(password, ARGON);
    try {
      const user = await this.prisma.user.create({ data: { email, passwordHash } });
      return { ...(await this.tokens.issuePair(user)), user };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new EmailTaken();
      }
      throw err;
    }
  }

  async login({ email, password }: LoginBody) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Пароль перевіряється завжди, щоб час відповіді не видавав наявність пошти
    const ok = await argon2.verify(user?.passwordHash ?? (await this.dummyHash), password);
    if (!user || !ok) throw new InvalidCredentials();
    return { ...(await this.tokens.issuePair(user)), user };
  }

  async me(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new Unauthenticated();
    return user;
  }
}

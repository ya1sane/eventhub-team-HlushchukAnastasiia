import { CanActivate, createParamDecorator, ExecutionContext, Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { Role } from "@prisma/client";
import type { Request } from "express";
import { Unauthenticated } from "../common/problem/domain-errors";
import { env } from "../config/env";

export interface AuthUser {
  id: string;
  role: Role;
}
type AuthRequest = Request & { user?: AuthUser };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthRequest>();
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) throw new Unauthenticated();
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; role: Role }>(header.slice(7), {
        secret: env.JWT_ACCESS_SECRET,
      });
      req.user = { id: payload.sub, role: payload.role };
      return true;
    } catch {
      throw new Unauthenticated();
    }
  }
}

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthRequest>().user,
);

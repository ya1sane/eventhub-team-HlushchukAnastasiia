import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { CookieOptions, Request, Response } from "express";
import { loginBody, registerBody, AuthResponse, User as UserDto } from "@eventhub/contracts";
import type { User } from "@prisma/client";
import { InvalidRefreshToken } from "../common/problem/domain-errors";
import { createZodDto } from "../common/validation/zod-dto";
import { env } from "../config/env";
import { AuthService, toUserDto } from "./auth.service";
import { AuthUser, CurrentUser, JwtAuthGuard } from "./jwt-auth.guard";
import { TokensService } from "./tokens.service";

export class RegisterDto extends createZodDto(registerBody) {}
export class LoginDto extends createZodDto(loginBody) {}

const cookie: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/auth",
};

type Session = { accessToken: string; refreshToken: string; user: User };

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
  ) {}

  @Post("register")
  async register(@Body() body: RegisterDto, @Res({ passthrough: true }) res: Response) {
    return this.send(res, await this.auth.register(body));
  }

  @Post("login")
  @HttpCode(200)
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.send(res, await this.auth.login(body));
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw: unknown = req.cookies?.refreshToken;
    if (typeof raw !== "string") throw new InvalidRefreshToken();
    return this.send(res, await this.tokens.rotate(raw));
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const raw: unknown = req.cookies?.refreshToken;
    if (typeof raw === "string") await this.tokens.logout(raw);
    res.clearCookie("refreshToken", cookie);
  }

  @UseGuards(JwtAuthGuard)
  @Get("me")
  async me(@CurrentUser() current: AuthUser): Promise<UserDto> {
    return toUserDto(await this.auth.me(current.id));
  }

  // refresh-токен іде лише в cookie, у тіло відповіді він не потрапляє
  private send(res: Response, { accessToken, refreshToken, user }: Session): AuthResponse {
    res.cookie("refreshToken", refreshToken, { ...cookie, maxAge: env.REFRESH_TTL_DAYS * 86_400_000 });
    return { accessToken, user: toUserDto(user) };
  }
}

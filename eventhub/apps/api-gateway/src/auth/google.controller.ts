import { Controller, Get, Query, Req, Res } from "@nestjs/common";
import type { CookieOptions, Request, Response } from "express";
import { InjectPinoLogger, PinoLogger } from "nestjs-pino";
import { OAuthStateMismatch } from "../common/problem/domain-errors";
import { toProblem } from "../common/problem/problem";
import { env } from "../config/env";
import { AuthService } from "./auth.service";
import { GoogleService, OAuthFlow } from "./google.service";
import { TokensService } from "./tokens.service";

const secure = env.NODE_ENV === "production";
// Lax, а не Strict: повернення з Google ініційоване іншим сайтом
const flowCookie: CookieOptions = { httpOnly: true, secure, sameSite: "lax", path: "/auth" };

function readFlow(req: Request): OAuthFlow | undefined {
  const raw: unknown = req.cookies?.oauthFlow;
  if (typeof raw !== "string") return undefined;
  try {
    return JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as OAuthFlow;
  } catch {
    return undefined;
  }
}

const errorPage = (err: unknown) =>
  `/login?oauthError=${encodeURIComponent(toProblem(err).type.replace("/errors/", ""))}`;

@Controller("auth/google")
export class GoogleController {
  constructor(
    private readonly google: GoogleService,
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
    @InjectPinoLogger(GoogleController.name) private readonly logger: PinoLogger,
  ) {}

  @Get()
  start(@Res() res: Response): void {
    try {
      const { url, flow } = this.google.start();
      const encoded = Buffer.from(JSON.stringify(flow)).toString("base64url");
      res.cookie("oauthFlow", encoded, { ...flowCookie, maxAge: 10 * 60 * 1000 });
      res.redirect(url);
    } catch (err) {
      res.redirect(errorPage(err));
    }
  }

  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") error: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const flow = readFlow(req);
    res.clearCookie("oauthFlow", flowCookie); // одноразово
    try {
      if (error) throw new OAuthStateMismatch();
      if (!flow || !code || state !== flow.state) throw new OAuthStateMismatch();
      const claims = await this.google.finish(code, flow);
      const user = await this.auth.loginWithGoogle(claims);
      const { refreshToken } = await this.tokens.issuePair(user);
      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure,
        sameSite: "strict",
        path: "/auth",
        maxAge: env.REFRESH_TTL_DAYS * 86_400_000,
      });
      res.redirect("/me");
    } catch (err) {
      this.logger.warn({ err }, "google login failed");
      res.redirect(errorPage(err));
    }
  }
}

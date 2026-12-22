import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { OAuth2Client, TokenPayload } from "google-auth-library";
import { OAuthNotConfigured, OAuthStateMismatch } from "../common/problem/domain-errors";
import { env } from "../config/env";

export interface OAuthFlow {
  state: string;
  verifier: string;
  nonce: string;
}

// лише криптографічний генератор, не Math.random
const random = () => randomBytes(32).toString("base64url");

@Injectable()
export class GoogleService {
  start(): { url: string; flow: OAuthFlow } {
    this.assertConfigured();
    const flow: OAuthFlow = { state: random(), verifier: random(), nonce: random() };
    const challenge = createHash("sha256").update(flow.verifier).digest("base64url");

    const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    url.search = new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      response_type: "code",
      scope: "openid email profile",
      state: flow.state,
      nonce: flow.nonce,
      code_challenge: challenge,
      code_challenge_method: "S256",
      prompt: "select_account",
    }).toString();

    return { url: url.toString(), flow };
  }

  async finish(code: string, flow: OAuthFlow): Promise<TokenPayload> {
    this.assertConfigured();
    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_REDIRECT_URI);
    const { tokens } = await client.getToken({ code, codeVerifier: flow.verifier });
    if (!tokens.id_token) throw new OAuthStateMismatch();
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.GOOGLE_CLIENT_ID, // без audience підійшов би токен, виданий іншому сайту
    });
    const claims = ticket.getPayload();
    if (!claims || claims.nonce !== flow.nonce) throw new OAuthStateMismatch();
    return claims;
  }

  private assertConfigured(): void {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw new OAuthNotConfigured();
  }
}

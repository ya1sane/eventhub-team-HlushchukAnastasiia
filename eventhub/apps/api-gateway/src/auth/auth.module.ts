import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { GoogleController } from "./google.controller";
import { GoogleService } from "./google.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { TokensService } from "./tokens.service";

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController, GoogleController],
  providers: [AuthService, TokensService, GoogleService, JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard],
})
export class AuthModule {}

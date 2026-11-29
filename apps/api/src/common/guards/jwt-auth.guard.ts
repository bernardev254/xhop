import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { ACCESS_COOKIE, IS_PUBLIC_KEY } from "../constants";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const bearer = String(request.headers?.authorization || "").startsWith(
      "Bearer ",
    )
      ? String(request.headers.authorization).slice(7)
      : "";
    const token = request.cookies?.[ACCESS_COOKIE] || bearer;

    if (!token) {
      throw new UnauthorizedException("Authentication required.");
    }

    try {
      request.user = await this.jwt.verifyAsync(token);
      return true;
    } catch {
      throw new UnauthorizedException("Your session has expired.");
    }
  }
}

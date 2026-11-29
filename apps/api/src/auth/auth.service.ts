import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { User, UserRole, UserStatus } from "@prisma/client";
import { StrKey } from "@stellar/stellar-sdk";
import * as argon2 from "argon2";
import { createHash, randomBytes } from "crypto";
import type { Request, Response } from "express";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "../common/constants";
import { publicUser } from "../common/utils/serializers";
import { PrismaService } from "../prisma/prisma.service";
import { AttachWalletDto } from "./dto/attach-wallet.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterPersonalDto } from "./dto/register.dto";

const USER_INCLUDE = {
  ownedMerchant: { include: { wallets: true } },
  merchantMemberships: { include: { merchant: { include: { wallets: true } } } },
  wallets: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async registerPersonal(
    dto: RegisterPersonalDto,
    req: Request,
    res: Response,
  ) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }

    const passwordHash = await argon2.hash(dto.password);
    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash,
        role: UserRole.PERSONAL,
        status: UserStatus.ACTIVE,
      },
    });

    if (dto.stellarPublicKey) {
      await this.attachWallet(user.id, {
        stellarPublicKey: dto.stellarPublicKey,
      });
    }

    await this.issueSession(user, req, res);
    return { user: await this.me(user.id) };
  }

  async login(dto: LoginDto, req: Request, res: Response) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedException("Invalid email or password.");
    }
    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException("This account is not active.");
    }

    const valid = await argon2.verify(user.passwordHash, dto.password);
    if (!valid) {
      throw new UnauthorizedException("Invalid email or password.");
    }

    await this.issueSession(user, req, res);
    return { user: await this.me(user.id) };
  }

  async refresh(req: Request, res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) {
      throw new UnauthorizedException("No refresh session was found.");
    }

    const tokenHash = this.hashToken(token);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (
      !session ||
      session.revokedAt ||
      session.expiresAt.getTime() <= Date.now() ||
      session.user.status !== UserStatus.ACTIVE
    ) {
      throw new UnauthorizedException("Your session has expired.");
    }

    await this.prisma.session.update({
      where: { id: session.id },
      data: { revokedAt: new Date() },
    });

    await this.issueSession(session.user, req, res);
    return { user: await this.me(session.user.id) };
  }

  async logout(req: Request, res: Response) {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) {
      await this.prisma.session.updateMany({
        where: { tokenHash: this.hashToken(token), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    res.clearCookie(ACCESS_COOKIE, { path: "/" });
    res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
    return { ok: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: USER_INCLUDE,
    });
    if (!user) {
      throw new UnauthorizedException("Account not found.");
    }
    return publicUser(user);
  }

  async attachWallet(userId: string, dto: AttachWalletDto) {
    const publicKey = dto.stellarPublicKey.trim();
    if (!StrKey.isValidEd25519PublicKey(publicKey)) {
      throw new ConflictException("Enter a valid Stellar public key.");
    }

    const existing = await this.prisma.wallet.findUnique({
      where: { publicKey },
    });
    if (existing && existing.userId && existing.userId !== userId) {
      throw new ConflictException(
        "This wallet is already linked to another account.",
      );
    }

    const current = await this.prisma.wallet.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });

    if (current) {
      return this.prisma.wallet.update({
        where: { id: current.id },
        data: {
          publicKey,
          custody: "EXTERNAL",
          encryptedSecret: null,
          trustlineStatus: "NOT_CREATED",
          onboardingError: null,
        },
      });
    }

    return this.prisma.wallet.create({
      data: {
        publicKey,
        custody: "EXTERNAL",
        userId,
        network: this.config.get("STELLAR_NETWORK") || "testnet",
      },
    });
  }

  private async issueSession(user: User, req: Request, res: Response) {
    const merchantId = await this.resolveMerchantId(user);
    const payload = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      merchantId,
    };

    const accessToken = await this.jwt.signAsync(payload, {
      expiresIn: (this.config.get("JWT_ACCESS_TTL") || "15m") as any,
    });
    const refreshToken = randomBytes(48).toString("base64url");
    const refreshDays = Number(this.config.get("JWT_REFRESH_DAYS") || 30);
    const expiresAt = new Date(Date.now() + refreshDays * 86400000);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        userAgent: req.headers["user-agent"]?.slice(0, 240),
        ip: req.ip,
      },
    });

    const secure = this.config.get("NODE_ENV") === "production";
    res.cookie(ACCESS_COOKIE, accessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/",
      maxAge: 15 * 60 * 1000,
    });
    res.cookie(REFRESH_COOKIE, refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/api/auth",
      maxAge: refreshDays * 86400000,
    });
  }

  private async resolveMerchantId(user: User): Promise<string | undefined> {
    if (user.role === UserRole.MERCHANT_OWNER) {
      const merchant = await this.prisma.merchant.findUnique({
        where: { ownerId: user.id },
        select: { id: true },
      });
      return merchant?.id;
    }
    if (user.role === UserRole.MERCHANT_STAFF) {
      const membership = await this.prisma.merchantMember.findFirst({
        where: { userId: user.id },
        select: { merchantId: true },
      });
      return membership?.merchantId;
    }
    return undefined;
  }

  private hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }
}

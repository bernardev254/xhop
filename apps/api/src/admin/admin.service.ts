import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  MerchantStatus,
  PaymentStatus,
  UserRole,
  UserStatus,
} from "@prisma/client";
import * as argon2 from "argon2";
import { randomBytes } from "crypto";
import {
  numberValue,
  publicUser,
  publicWallet,
} from "../common/utils/serializers";
import { slugify, uniqueSuffix } from "../common/utils/slug";
import { PrismaService } from "../prisma/prisma.service";
import { StellarService } from "../stellar/stellar.service";
import { CreateMerchantDto } from "./dto/create-merchant.dto";
import { CreateStaffDto } from "./dto/create-staff.dto";
import { UpdateMerchantDto } from "./dto/update-merchant.dto";

const MERCHANT_INCLUDE = {
  owner: { select: { id: true, name: true, email: true } },
  wallets: true,
  members: {
    include: { user: { select: { id: true, name: true, email: true, role: true } } },
    orderBy: { createdAt: "asc" as const },
  },
  _count: { select: { paymentLinks: true, payments: true } },
};

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  async overview() {
    const now = new Date();
    const start30 = new Date(now.getTime() - 30 * 86400000);
    const start60 = new Date(now.getTime() - 60 * 86400000);

    const [
      totalMerchants,
      activeMerchants,
      pendingMerchants,
      personalUsers,
      settledCount,
      totals,
      current,
      previous,
      recentPayments,
      seriesPayments,
    ] = await Promise.all([
      this.prisma.merchant.count(),
      this.prisma.merchant.count({ where: { status: MerchantStatus.ACTIVE } }),
      this.prisma.merchant.count({ where: { status: MerchantStatus.PENDING } }),
      this.prisma.user.count({ where: { role: UserRole.PERSONAL } }),
      this.prisma.payment.count({ where: { status: PaymentStatus.SETTLED } }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SETTLED },
        _sum: { amountUsdc: true, feeUsdc: true, netUsdc: true },
      }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SETTLED, createdAt: { gte: start30 } },
        _sum: { amountUsdc: true, feeUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          status: PaymentStatus.SETTLED,
          createdAt: { gte: start60, lt: start30 },
        },
        _sum: { amountUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.payment.findMany({
        where: { status: PaymentStatus.SETTLED },
        include: {
          merchant: { select: { id: true, name: true } },
          link: { select: { publicId: true, title: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      this.prisma.payment.findMany({
        where: {
          status: PaymentStatus.SETTLED,
          createdAt: { gte: new Date(now.getTime() - 14 * 86400000) },
        },
        select: { amountUsdc: true, createdAt: true },
      }),
    ]);

    const currentVolume = numberValue(current._sum.amountUsdc);
    const previousVolume = numberValue(previous._sum.amountUsdc);

    return {
      totals: {
        merchants: totalMerchants,
        activeMerchants,
        pendingMerchants,
        personalUsers,
        settledPayments: settledCount,
        volumeUsdc: numberValue(totals._sum.amountUsdc),
        feesUsdc: numberValue(totals._sum.feeUsdc),
        netUsdc: numberValue(totals._sum.netUsdc),
      },
      last30Days: {
        volumeUsdc: currentVolume,
        payments: current._count._all,
        feesUsdc: numberValue(current._sum.feeUsdc),
        growth:
          previousVolume > 0
            ? ((currentVolume - previousVolume) / previousVolume) * 100
            : currentVolume > 0
              ? 100
              : 0,
      },
      series: this.dailySeries(seriesPayments, 14),
      recentPayments: recentPayments.map((payment) => ({
        id: payment.id,
        reference: payment.reference,
        amountUsdc: numberValue(payment.amountUsdc),
        feeUsdc: numberValue(payment.feeUsdc),
        status: payment.status,
        merchant: payment.merchant,
        link: payment.link,
        txHash: payment.txHash,
        createdAt: payment.createdAt,
      })),
    };
  }

  async listMerchants() {
    const [merchants, volumeRows] = await Promise.all([
      this.prisma.merchant.findMany({
        include: MERCHANT_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
      this.prisma.payment.groupBy({
        by: ["merchantId"],
        where: { status: PaymentStatus.SETTLED, merchantId: { not: null } },
        _sum: { amountUsdc: true, feeUsdc: true, netUsdc: true },
        _count: { _all: true },
      }),
    ]);

    const volumeByMerchant = new Map(
      volumeRows.map((row) => [row.merchantId, row]),
    );

    return merchants.map((merchant) =>
      this.serializeMerchant(merchant, volumeByMerchant.get(merchant.id)),
    );
  }

  async getMerchant(merchantId: string) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      include: {
        ...MERCHANT_INCLUDE,
        paymentLinks: { orderBy: { createdAt: "desc" }, take: 20 },
        payments: {
          include: { link: { select: { publicId: true, title: true } } },
          orderBy: { createdAt: "desc" },
          take: 20,
        },
      },
    });
    if (!merchant) throw new NotFoundException("Merchant not found.");

    const wallet = merchant.wallets[0];
    let balances = null;
    let balanceError = null;
    if (wallet?.publicKey) {
      try {
        balances = await this.stellar.getBalances(wallet.publicKey);
      } catch (error: any) {
        balanceError = this.stellar.stellarErrorMessage(error);
      }
    }

    const volume = await this.prisma.payment.aggregate({
      where: { merchantId, status: PaymentStatus.SETTLED },
      _sum: { amountUsdc: true, feeUsdc: true, netUsdc: true },
      _count: { _all: true },
    });

    return {
      ...this.serializeMerchant(merchant, {
        _sum: volume._sum,
        _count: { _all: volume._count._all },
      }),
      paymentLinks: merchant.paymentLinks.map((link) => ({
        ...link,
        amountUsdc: numberValue(link.amountUsdc),
        localRate: link.localRate ? numberValue(link.localRate) : null,
      })),
      payments: merchant.payments.map((payment) => ({
        ...payment,
        amountUsdc: numberValue(payment.amountUsdc),
        feeUsdc: numberValue(payment.feeUsdc),
        netUsdc: numberValue(payment.netUsdc),
      })),
      balances,
      balanceError,
    };
  }

  async createMerchant(dto: CreateMerchantDto, adminId: string) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }

    const temporaryPassword =
      dto.password || `Xhop-${randomBytes(6).toString("base64url")}`;
    const passwordHash = await argon2.hash(temporaryPassword);
    const generated = this.stellar.generateWallet();
    const slug = `${slugify(dto.businessName)}-${uniqueSuffix()}`;

    const merchant = await this.prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({
        data: {
          name: dto.ownerName.trim(),
          email,
          passwordHash,
          role: UserRole.MERCHANT_OWNER,
          status: UserStatus.ACTIVE,
        },
      });

      const created = await tx.merchant.create({
        data: {
          name: dto.businessName.trim(),
          slug,
          status: MerchantStatus.PENDING,
          ownerId: owner.id,
          createdById: adminId,
        },
      });

      await tx.merchantMember.create({
        data: {
          merchantId: created.id,
          userId: owner.id,
          role: "OWNER",
        },
      });

      await tx.wallet.create({
        data: {
          merchantId: created.id,
          publicKey: generated.publicKey,
          encryptedSecret: generated.encryptedSecret,
          custody: "CUSTODIAL",
          network: this.stellar.networkName,
          trustlineStatus: "PENDING",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "merchant.created",
          targetType: "merchant",
          targetId: created.id,
          metadata: { businessName: created.name, ownerEmail: email },
        },
      });

      return created;
    });

    let onboardingError: string | null = null;
    try {
      const wallet = await this.prisma.wallet.findFirst({
        where: { merchantId: merchant.id },
      });
      if (wallet) {
        await this.stellar.onboardWallet(wallet.id);
        await this.prisma.merchant.update({
          where: { id: merchant.id },
          data: { status: MerchantStatus.ACTIVE },
        });
      }
    } catch (error: any) {
      onboardingError = this.errorMessage(error);
    }

    return {
      merchant: await this.getMerchant(merchant.id),
      temporaryPassword,
      onboardingError,
    };
  }

  async createStaff(
    merchantId: string,
    dto: CreateStaffDto,
    adminId: string,
  ) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
    });
    if (!merchant) throw new NotFoundException("Merchant not found.");

    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }

    const temporaryPassword =
      dto.password || `Xhop-${randomBytes(6).toString("base64url")}`;
    const passwordHash = await argon2.hash(temporaryPassword);

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
          role: UserRole.MERCHANT_STAFF,
          status: UserStatus.ACTIVE,
        },
      });

      await tx.merchantMember.create({
        data: {
          merchantId,
          userId: created.id,
          role: dto.role || "STAFF",
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "merchant.staff.created",
          targetType: "merchant",
          targetId: merchantId,
          metadata: { email, role: dto.role || "STAFF" },
        },
      });

      return created;
    });

    return {
      user: publicUser({
        ...user,
        merchantMemberships: [{ merchant: { ...merchant, wallets: [] } }],
      }),
      temporaryPassword,
    };
  }

  async retryTrustline(merchantId: string) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      include: { wallets: true },
    });
    if (!merchant) throw new NotFoundException("Merchant not found.");
    const wallet = merchant.wallets[0];
    if (!wallet) throw new BadRequestException("Merchant has no wallet.");

    const result = await this.stellar.onboardWallet(wallet.id);
    await this.prisma.merchant.update({
      where: { id: merchantId },
      data: { status: MerchantStatus.ACTIVE },
    });
    return {
      wallet: publicWallet(result.wallet),
      funded: result.funded,
      trustlineAdded: result.trustlineAdded,
    };
  }

  async updateMerchant(
    merchantId: string,
    dto: UpdateMerchantDto,
    adminId: string,
  ) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
    });
    if (!merchant) throw new NotFoundException("Merchant not found.");

    await this.prisma.$transaction(async (tx) => {
      await tx.merchant.update({
        where: { id: merchantId },
        data: {
          name: dto.name?.trim() || undefined,
          status: dto.status || undefined,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: adminId,
          action: "merchant.updated",
          targetType: "merchant",
          targetId: merchantId,
          metadata: dto as any,
        },
      });
    });

    return this.getMerchant(merchantId);
  }

  async listAudit() {
    return this.prisma.auditLog.findMany({
      include: { actor: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  private serializeMerchant(merchant: any, volume?: any) {
    return {
      id: merchant.id,
      name: merchant.name,
      slug: merchant.slug,
      status: merchant.status,
      owner: merchant.owner,
      wallet: publicWallet(merchant.wallets?.[0]),
      members: (merchant.members || []).map((member: any) => ({
        id: member.id,
        role: member.role,
        user: member.user,
      })),
      counts: {
        paymentLinks: merchant._count?.paymentLinks || 0,
        payments: merchant._count?.payments || 0,
      },
      volume: {
        amountUsdc: numberValue(volume?._sum?.amountUsdc),
        feesUsdc: numberValue(volume?._sum?.feeUsdc),
        netUsdc: numberValue(volume?._sum?.netUsdc),
        payments: volume?._count?._all || 0,
      },
      createdAt: merchant.createdAt,
    };
  }

  private dailySeries(
    payments: Array<{ amountUsdc: any; createdAt: Date }>,
    days: number,
  ) {
    const buckets = new Map<string, { date: string; volumeUsdc: number; payments: number }>();
    for (let i = days - 1; i >= 0; i -= 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);
      const key = date.toISOString().slice(0, 10);
      buckets.set(key, { date: key, volumeUsdc: 0, payments: 0 });
    }
    for (const payment of payments) {
      const key = new Date(payment.createdAt).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) continue;
      bucket.volumeUsdc += numberValue(payment.amountUsdc);
      bucket.payments += 1;
    }
    return Array.from(buckets.values());
  }

  private errorMessage(error: any) {
    const response = error?.getResponse?.();
    if (typeof response === "string") return response;
    if (response?.error) return response.error;
    if (response?.message) {
      return Array.isArray(response.message)
        ? response.message.join(", ")
        : response.message;
    }
    return error?.message || "Stellar onboarding failed.";
  }
}

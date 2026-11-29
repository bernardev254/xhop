import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  PaymentLinkStatus,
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
import { AuthUser } from "../common/types/auth-user";
import { PrismaService } from "../prisma/prisma.service";
import { StellarService } from "../stellar/stellar.service";
import { CreateMerchantStaffDto } from "./dto/create-staff.dto";
import { CreatePaymentLinkDto } from "./dto/create-payment-link.dto";
import { ListPaymentsDto } from "./dto/list-payments.dto";
import { ReportQueryDto } from "./dto/report-query.dto";
import { UpdatePaymentLinkDto } from "./dto/update-payment-link.dto";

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
export class MerchantService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  async overview(user: AuthUser) {
    const merchantId = await this.resolveMerchantId(user);
    const now = new Date();
    const startToday = new Date(now);
    startToday.setHours(0, 0, 0, 0);
    const start30 = new Date(now.getTime() - 30 * 86400000);
    const start60 = new Date(now.getTime() - 60 * 86400000);

    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      include: MERCHANT_INCLUDE,
    });
    if (!merchant) throw new NotFoundException("Merchant not found.");

    const [
      today,
      last30,
      previous30,
      allTime,
      activeLinks,
      recentPayments,
      seriesPayments,
    ] = await Promise.all([
      this.prisma.payment.aggregate({
        where: {
          merchantId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: startToday },
        },
        _sum: { amountUsdc: true, netUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          merchantId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: start30 },
        },
        _sum: { amountUsdc: true, netUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          merchantId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: start60, lt: start30 },
        },
        _sum: { amountUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.payment.aggregate({
        where: { merchantId, status: PaymentStatus.SETTLED },
        _sum: { amountUsdc: true, netUsdc: true, feeUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.paymentLink.count({
        where: {
          merchantId,
          status: PaymentLinkStatus.ACTIVE,
          OR: [{ dueDate: null }, { dueDate: { gte: now } }],
        },
      }),
      this.prisma.payment.findMany({
        where: { merchantId },
        include: { link: { select: { publicId: true, title: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      this.prisma.payment.findMany({
        where: {
          merchantId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: new Date(now.getTime() - 14 * 86400000) },
        },
        select: { amountUsdc: true, createdAt: true },
      }),
    ]);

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

    const currentVolume = numberValue(last30._sum.amountUsdc);
    const previousVolume = numberValue(previous30._sum.amountUsdc);

    return {
      merchant: this.serializeMerchant(merchant),
      balances,
      balanceError,
      stats: {
        today: {
          volumeUsdc: numberValue(today._sum.amountUsdc),
          netUsdc: numberValue(today._sum.netUsdc),
          payments: today._count._all,
        },
        last30Days: {
          volumeUsdc: currentVolume,
          netUsdc: numberValue(last30._sum.netUsdc),
          payments: last30._count._all,
          growth:
            previousVolume > 0
              ? ((currentVolume - previousVolume) / previousVolume) * 100
              : currentVolume > 0
                ? 100
                : 0,
        },
        allTime: {
          volumeUsdc: numberValue(allTime._sum.amountUsdc),
          netUsdc: numberValue(allTime._sum.netUsdc),
          feesUsdc: numberValue(allTime._sum.feeUsdc),
          payments: allTime._count._all,
        },
        activeLinks,
      },
      series: this.dailySeries(seriesPayments, 14),
      recentPayments: recentPayments.map((payment) =>
        this.serializePayment(payment),
      ),
    };
  }

  async balance(user: AuthUser) {
    const merchantId = await this.resolveMerchantId(user);
    const wallet = await this.prisma.wallet.findFirst({
      where: { merchantId },
    });
    if (!wallet) throw new NotFoundException("Merchant wallet not found.");
    const balances = await this.stellar.getBalances(wallet.publicKey);
    return { wallet: publicWallet(wallet), balances };
  }

  async listLinks(user: AuthUser) {
    const merchantId = await this.resolveMerchantId(user);
    const links = await this.prisma.paymentLink.findMany({
      where: { merchantId },
      orderBy: { createdAt: "desc" },
    });
    return links.map((link) => this.serializeLink(link));
  }

  async createLink(user: AuthUser, dto: CreatePaymentLinkDto) {
    const merchantId = await this.resolveMerchantId(user);
    const amount = Number(dto.amountUsdc);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException("Enter a valid USDC amount.");
    }
    if (amount > 1000) {
      throw new BadRequestException(
        "Payment links cannot exceed the 1,000 USDC contract limit.",
      );
    }

    const publicId = randomBytes(8).toString("hex");
    const dueDate = this.parseDueDate(dto.dueDate);
    const link = await this.prisma.paymentLink.create({
      data: {
        publicId,
        merchantId,
        createdById: user.sub,
        title: dto.title?.trim() || null,
        description: dto.description?.trim() || null,
        amountUsdc: dto.amountUsdc,
        localCurrency: dto.localCurrency || "KES",
        dueDate,
        memo: dto.memo?.trim() || `Xhop-${publicId.slice(0, 8)}`,
        status: PaymentLinkStatus.ACTIVE,
      },
    });
    return this.serializeLink(link);
  }

  async updateLink(user: AuthUser, linkId: string, dto: UpdatePaymentLinkDto) {
    const merchantId = await this.resolveMerchantId(user);
    const existing = await this.prisma.paymentLink.findFirst({
      where: { id: linkId, merchantId },
    });
    if (!existing) throw new NotFoundException("Payment link not found.");

    const link = await this.prisma.paymentLink.update({
      where: { id: existing.id },
      data: {
        title: dto.title?.trim() || undefined,
        description: dto.description?.trim() || undefined,
        memo: dto.memo?.trim() || undefined,
        dueDate:
          dto.dueDate === undefined ? undefined : this.parseDueDate(dto.dueDate),
        status: dto.status || undefined,
      },
    });
    return this.serializeLink(link);
  }

  async listPayments(user: AuthUser, query: ListPaymentsDto) {
    const merchantId = await this.resolveMerchantId(user);
    const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 200);
    const where: any = { merchantId };
    if (query.status) where.status = query.status;
    if (query.from || query.to) {
      where.createdAt = {};
      if (query.from) where.createdAt.gte = new Date(`${query.from}T00:00:00`);
      if (query.to) where.createdAt.lte = new Date(`${query.to}T23:59:59`);
    }

    const payments = await this.prisma.payment.findMany({
      where,
      include: {
        link: { select: { publicId: true, title: true } },
        payer: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return payments.map((payment) => this.serializePayment(payment));
  }

  async reports(user: AuthUser, query: ReportQueryDto) {
    const merchantId = await this.resolveMerchantId(user);
    const now = new Date();
    const to = query.to ? new Date(`${query.to}T23:59:59`) : now;
    const from = query.from
      ? new Date(`${query.from}T00:00:00`)
      : new Date(to.getTime() - 30 * 86400000);
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
      throw new BadRequestException("Enter a valid report date range.");
    }
    if (from.getTime() > to.getTime()) {
      throw new BadRequestException("The report start date must be before the end date.");
    }

    const span = to.getTime() - from.getTime();
    const previousFrom = new Date(from.getTime() - span);
    const previousTo = new Date(from.getTime() - 1);

    const [payments, previous] = await Promise.all([
      this.prisma.payment.findMany({
        where: {
          merchantId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: from, lte: to },
        },
        include: { link: { select: { publicId: true, title: true } } },
        orderBy: { createdAt: "asc" },
      }),
      this.prisma.payment.aggregate({
        where: {
          merchantId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: previousFrom, lte: previousTo },
        },
        _sum: { amountUsdc: true },
        _count: { _all: true },
      }),
    ]);

    const totalVolume = payments.reduce(
      (sum, payment) => sum + numberValue(payment.amountUsdc),
      0,
    );
    const previousVolume = numberValue(previous._sum.amountUsdc);
    const groupBy = query.groupBy || "day";
    const buckets = new Map<
      string,
      { period: string; volumeUsdc: number; payments: number }
    >();

    for (const payment of payments) {
      const key = this.periodKey(payment.createdAt, groupBy);
      const bucket =
        buckets.get(key) ||
        { period: key, volumeUsdc: 0, payments: 0 };
      bucket.volumeUsdc += numberValue(payment.amountUsdc);
      bucket.payments += 1;
      buckets.set(key, bucket);
    }

    const linkTotals = new Map<
      string,
      { id: string; title: string; publicId: string; volumeUsdc: number; payments: number }
    >();
    const methodTotals = new Map<string, { method: string; count: number; volumeUsdc: number }>();

    for (const payment of payments) {
      if (payment.link) {
        const current = linkTotals.get(payment.link.publicId) || {
          id: payment.link.publicId,
          title: payment.link.title || "Payment link",
          publicId: payment.link.publicId,
          volumeUsdc: 0,
          payments: 0,
        };
        current.volumeUsdc += numberValue(payment.amountUsdc);
        current.payments += 1;
        linkTotals.set(payment.link.publicId, current);
      }
      const method = methodTotals.get(payment.method) || {
        method: payment.method,
        count: 0,
        volumeUsdc: 0,
      };
      method.count += 1;
      method.volumeUsdc += numberValue(payment.amountUsdc);
      methodTotals.set(payment.method, method);
    }

    return {
      range: { from, to, groupBy },
      totals: {
        volumeUsdc: totalVolume,
        netUsdc: payments.reduce(
          (sum, payment) => sum + numberValue(payment.netUsdc),
          0,
        ),
        feesUsdc: payments.reduce(
          (sum, payment) => sum + numberValue(payment.feeUsdc),
          0,
        ),
        payments: payments.length,
        averageUsdc: payments.length ? totalVolume / payments.length : 0,
        growth:
          previousVolume > 0
            ? ((totalVolume - previousVolume) / previousVolume) * 100
            : totalVolume > 0
              ? 100
              : 0,
      },
      previous: {
        volumeUsdc: previousVolume,
        payments: previous._count._all,
      },
      series: Array.from(buckets.values()),
      topLinks: Array.from(linkTotals.values())
        .sort((a, b) => b.volumeUsdc - a.volumeUsdc)
        .slice(0, 5),
      methods: Array.from(methodTotals.values()),
    };
  }

  async team(user: AuthUser) {
    const merchantId = await this.resolveMerchantId(user);
    const merchant = await this.prisma.merchant.findUnique({
      where: { id: merchantId },
      include: {
        owner: { select: { id: true, name: true, email: true, createdAt: true } },
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
                status: true,
                createdAt: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!merchant) throw new NotFoundException("Merchant not found.");
    return {
      owner: merchant.owner,
      members: merchant.members.map((member) => ({
        id: member.id,
        role: member.role,
        user: member.user,
        createdAt: member.createdAt,
      })),
    };
  }

  async createStaff(user: AuthUser, dto: CreateMerchantStaffDto) {
    if (user.role !== UserRole.MERCHANT_OWNER) {
      throw new ForbiddenException("Only the merchant owner can add staff.");
    }
    const merchantId = await this.resolveMerchantId(user);
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException("An account with this email already exists.");
    }

    const temporaryPassword =
      dto.password || `Xhop-${randomBytes(6).toString("base64url")}`;
    const passwordHash = await argon2.hash(temporaryPassword);

    const created = await this.prisma.$transaction(async (tx) => {
      const staff = await tx.user.create({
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
          userId: staff.id,
          role: dto.role || "STAFF",
        },
      });
      return staff;
    });

    return {
      user: publicUser({
        ...created,
        merchantMemberships: [{ merchant: { id: merchantId, wallets: [] } }],
      }),
      temporaryPassword,
    };
  }

  private async resolveMerchantId(user: AuthUser) {
    if (user.merchantId) {
      const membership = await this.prisma.merchant.findUnique({
        where: { id: user.merchantId },
        select: { id: true },
      });
      if (membership) return membership.id;
    }

    if (user.role === UserRole.MERCHANT_OWNER) {
      const merchant = await this.prisma.merchant.findUnique({
        where: { ownerId: user.sub },
        select: { id: true },
      });
      if (merchant) return merchant.id;
    }

    const membership = await this.prisma.merchantMember.findFirst({
      where: { userId: user.sub },
      select: { merchantId: true },
    });
    if (membership) return membership.merchantId;

    throw new ForbiddenException("No merchant account is linked to this user.");
  }

  private serializeMerchant(merchant: any) {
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
      createdAt: merchant.createdAt,
    };
  }

  private serializeLink(link: any) {
    const expired =
      link.status === PaymentLinkStatus.ACTIVE &&
      link.dueDate &&
      new Date(link.dueDate).getTime() < Date.now();
    return {
      id: link.id,
      publicId: link.publicId,
      title: link.title,
      description: link.description,
      amountUsdc: numberValue(link.amountUsdc),
      localCurrency: link.localCurrency,
      localRate: link.localRate ? numberValue(link.localRate) : null,
      dueDate: link.dueDate,
      memo: link.memo,
      status: expired ? PaymentLinkStatus.EXPIRED : link.status,
      url: `${process.env.WEB_URL || "http://localhost:3000"}/pay/${link.publicId}`,
      createdAt: link.createdAt,
    };
  }

  private serializePayment(payment: any) {
    return {
      id: payment.id,
      reference: payment.reference,
      amountUsdc: numberValue(payment.amountUsdc),
      feeUsdc: numberValue(payment.feeUsdc),
      netUsdc: numberValue(payment.netUsdc),
      status: payment.status,
      method: payment.method,
      rail: payment.rail,
      txHash: payment.txHash,
      ledger: payment.ledger,
      sponsored: payment.sponsored,
      payerAddress: payment.payerAddress,
      payer: payment.payer || null,
      link: payment.link || null,
      createdAt: payment.createdAt,
      settledAt: payment.settledAt,
    };
  }

  private parseDueDate(value?: string) {
    if (!value) return null;
    const date = new Date(`${value}T23:59:59`);
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException("Enter a valid due date.");
    }
    return date;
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

  private periodKey(date: Date, groupBy: "day" | "week" | "month") {
    const value = new Date(date);
    if (groupBy === "month") {
      return value.toISOString().slice(0, 7);
    }
    if (groupBy === "week") {
      const day = value.getUTCDay() || 7;
      value.setUTCDate(value.getUTCDate() - day + 1);
      return value.toISOString().slice(0, 10);
    }
    return value.toISOString().slice(0, 10);
  }
}

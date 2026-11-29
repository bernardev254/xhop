import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  PaymentMethod,
  PaymentRail,
  PaymentStatus,
} from "@prisma/client";
import { StrKey } from "@stellar/stellar-sdk";
import { numberValue, publicWallet } from "../common/utils/serializers";
import { paymentReference } from "../common/utils/slug";
import { PrismaService } from "../prisma/prisma.service";
import { StellarService } from "../stellar/stellar.service";
import { CreateContactDto } from "./dto/create-contact.dto";
import { RecordPersonalPaymentDto } from "./dto/record-payment.dto";

@Injectable()
export class PersonalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  async overview(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        wallets: true,
        paymentsPaid: {
          include: {
            merchant: { select: { id: true, name: true } },
            link: { select: { publicId: true, title: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 8,
        },
        _count: { select: { contacts: true, paymentsPaid: true } },
      },
    });
    if (!user) throw new NotFoundException("Account not found.");

    const wallet = user.wallets[0];
    let balances = null;
    let balanceError = null;
    if (wallet?.publicKey) {
      try {
        balances = await this.stellar.getBalances(wallet.publicKey);
      } catch (error: any) {
        balanceError = this.stellar.stellarErrorMessage(error);
      }
    }

    const now = new Date();
    const start30 = new Date(now.getTime() - 30 * 86400000);
    const [allTime, last30] = await Promise.all([
      this.prisma.payment.aggregate({
        where: { payerId: userId, status: PaymentStatus.SETTLED },
        _sum: { amountUsdc: true },
        _count: { _all: true },
      }),
      this.prisma.payment.aggregate({
        where: {
          payerId: userId,
          status: PaymentStatus.SETTLED,
          createdAt: { gte: start30 },
        },
        _sum: { amountUsdc: true },
        _count: { _all: true },
      }),
    ]);

    return {
      wallet: publicWallet(wallet),
      balances,
      balanceError,
      stats: {
        sentUsdc: numberValue(allTime._sum.amountUsdc),
        payments: allTime._count._all,
        last30DaysUsdc: numberValue(last30._sum.amountUsdc),
        last30DaysPayments: last30._count._all,
        contacts: user._count.contacts,
      },
      recentPayments: user.paymentsPaid.map((payment) =>
        this.serializePayment(payment),
      ),
    };
  }

  async balance(userId: string) {
    const wallet = await this.prisma.wallet.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });
    if (!wallet) {
      return { wallet: null, balances: null };
    }
    const balances = await this.stellar.getBalances(wallet.publicKey);
    return { wallet: publicWallet(wallet), balances };
  }

  async listPayments(userId: string) {
    const payments = await this.prisma.payment.findMany({
      where: { payerId: userId },
      include: {
        merchant: { select: { id: true, name: true } },
        link: { select: { publicId: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return payments.map((payment) => this.serializePayment(payment));
  }

  async recordPayment(userId: string, dto: RecordPersonalPaymentDto) {
    const destination = dto.destination.trim();
    if (!StrKey.isValidEd25519PublicKey(destination)) {
      throw new BadRequestException("Enter a valid Stellar destination.");
    }
    const amount = Number(dto.amountUsdc);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException("Enter a valid USDC amount.");
    }

    const wallet = await this.prisma.wallet.findFirst({
      where: { userId },
      orderBy: { createdAt: "asc" },
    });

    const settled = Boolean(dto.txHash);
    const payment = await this.prisma.payment.create({
      data: {
        reference: paymentReference(),
        payerId: userId,
        payerAddress: wallet?.publicKey || null,
        destinationAddress: destination,
        amountUsdc: dto.amountUsdc,
        feeUsdc: 0,
        netUsdc: dto.amountUsdc,
        status: settled ? PaymentStatus.SETTLED : PaymentStatus.PENDING,
        method: dto.method || PaymentMethod.FREIGHTER,
        rail: PaymentRail.CLASSIC,
        txHash: dto.txHash || null,
        settledAt: settled ? new Date() : null,
        metadata: { memo: dto.memo || null, source: "personal" },
      },
      include: {
        merchant: { select: { id: true, name: true } },
        link: { select: { publicId: true, title: true } },
      },
    });

    return this.serializePayment(payment);
  }

  async contacts(userId: string) {
    return this.prisma.contact.findMany({
      where: { ownerId: userId },
      orderBy: { name: "asc" },
    });
  }

  async createContact(userId: string, dto: CreateContactDto) {
    const stellarAddress = dto.stellarAddress.trim();
    if (!StrKey.isValidEd25519PublicKey(stellarAddress)) {
      throw new BadRequestException("Enter a valid Stellar address.");
    }
    const existing = await this.prisma.contact.findUnique({
      where: {
        ownerId_stellarAddress: { ownerId: userId, stellarAddress },
      },
    });
    if (existing) {
      throw new ConflictException("This contact is already saved.");
    }
    return this.prisma.contact.create({
      data: {
        ownerId: userId,
        name: dto.name.trim(),
        stellarAddress,
        email: dto.email?.trim() || null,
      },
    });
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
      payerAddress: payment.payerAddress,
      destinationAddress: payment.destinationAddress,
      merchant: payment.merchant || null,
      link: payment.link || null,
      metadata: payment.metadata || null,
      createdAt: payment.createdAt,
      settledAt: payment.settledAt,
    };
  }
}

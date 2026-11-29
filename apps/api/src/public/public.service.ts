import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  PaymentLinkStatus,
  PaymentMethod,
  PaymentRail,
  PaymentStatus,
} from "@prisma/client";
import {
  numberValue,
  publicWallet,
} from "../common/utils/serializers";
import { paymentReference } from "../common/utils/slug";
import { PrismaService } from "../prisma/prisma.service";
import { StellarService } from "../stellar/stellar.service";
import { ConfirmPaymentDto } from "./dto/confirm-payment.dto";
import { CreatePublicPaymentDto } from "./dto/create-public-payment.dto";

@Injectable()
export class PublicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stellar: StellarService,
  ) {}

  async getLink(publicId: string) {
    const link = await this.prisma.paymentLink.findUnique({
      where: { publicId },
      include: {
        merchant: {
          include: { wallets: true },
        },
      },
    });
    if (!link) throw new NotFoundException("Payment link not found.");

    const wallet = link.merchant.wallets[0];
    if (!wallet) {
      throw new NotFoundException("This merchant has no payment wallet.");
    }

    const expired =
      link.status === PaymentLinkStatus.ACTIVE &&
      link.dueDate &&
      new Date(link.dueDate).getTime() < Date.now();

    return {
      publicId: link.publicId,
      title: link.title,
      description: link.description,
      amountUsdc: numberValue(link.amountUsdc),
      localCurrency: link.localCurrency,
      localRate: link.localRate ? numberValue(link.localRate) : null,
      dueDate: link.dueDate,
      memo: link.memo,
      status: expired ? PaymentLinkStatus.EXPIRED : link.status,
      merchant: {
        id: link.merchant.id,
        name: link.merchant.name,
        slug: link.merchant.slug,
        wallet: publicWallet(wallet),
      },
      createdAt: link.createdAt,
    };
  }

  async createPayment(publicId: string, dto: CreatePublicPaymentDto) {
    const link = await this.prisma.paymentLink.findUnique({
      where: { publicId },
      include: { merchant: { include: { wallets: true } } },
    });
    if (!link) throw new NotFoundException("Payment link not found.");
    if (link.status === PaymentLinkStatus.CANCELLED) {
      throw new BadRequestException("This payment link has been cancelled.");
    }
    if (link.status === PaymentLinkStatus.PAID) {
      throw new BadRequestException("This payment link has already been paid.");
    }
    if (
      link.dueDate &&
      new Date(link.dueDate).getTime() < Date.now() &&
      link.status === PaymentLinkStatus.ACTIVE
    ) {
      throw new BadRequestException("This payment link has expired.");
    }

    const amount = numberValue(link.amountUsdc);
    const fee = this.stellar.protocolFee(amount);
    const net = Math.max(0, amount - fee);

    const payment = await this.prisma.payment.create({
      data: {
        reference: paymentReference(),
        merchantId: link.merchantId,
        linkId: link.id,
        amountUsdc: link.amountUsdc,
        feeUsdc: String(fee),
        netUsdc: String(net),
        status: PaymentStatus.PENDING,
        method: dto.method || PaymentMethod.FREIGHTER,
        rail: dto.rail || PaymentRail.SOROBAN,
        payerAddress: dto.payerAddress?.trim() || null,
        metadata: { source: "checkout", publicId },
      },
    });

    return this.serializePayment(payment);
  }

  async confirmPayment(reference: string, dto: ConfirmPaymentDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
      include: {
        link: true,
        merchant: {
          select: { id: true, name: true, wallets: { take: 1 } },
        },
      },
    });
    if (!payment) throw new NotFoundException("Payment not found.");
    if (payment.status === PaymentStatus.SETTLED) {
      return this.serializePayment(payment);
    }

    const reused = await this.prisma.payment.findFirst({
      where: { txHash: dto.txHash, NOT: { id: payment.id } },
      select: { id: true },
    });
    if (reused) {
      throw new BadRequestException(
        "This transaction has already been used for another payment.",
      );
    }

    const rail = dto.rail || payment.rail;
    const wallet = payment.merchant?.wallets[0];
    const verified = await this.stellar.verifyTransaction(dto.txHash, rail, {
      sender: dto.payerAddress?.trim() || payment.payerAddress,
      recipient: wallet?.publicKey,
      amountUsdc: String(payment.amountUsdc),
      contractId: this.stellar.contractId,
      treasury: this.stellar.treasury,
      usdcSac: this.stellar.getUsdcSac(),
    });

    const updated = await this.prisma.$transaction(async (tx) => {
      const settled = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.SETTLED,
          txHash: dto.txHash,
          ledger: Number(verified.ledger),
          method: dto.method || payment.method,
          rail,
          sponsored: dto.sponsored ?? false,
          payerAddress: dto.payerAddress?.trim() || payment.payerAddress,
          settledAt: new Date(),
          error: null,
        },
        include: {
          link: true,
          merchant: { select: { id: true, name: true } },
        },
      });

      if (settled.linkId) {
        await tx.paymentLink.update({
          where: { id: settled.linkId },
          data: { status: PaymentLinkStatus.PAID },
        });
      }

      return settled;
    });

    return this.serializePayment(updated);
  }

  async getPayment(reference: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
      include: {
        link: true,
        merchant: { select: { id: true, name: true } },
      },
    });
    if (!payment) throw new NotFoundException("Payment not found.");
    return this.serializePayment(payment);
  }

  private serializePayment(payment: any) {
    return {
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
      merchant: payment.merchant || null,
      link: payment.link
        ? {
            publicId: payment.link.publicId,
            title: payment.link.title,
          }
        : null,
      createdAt: payment.createdAt,
      settledAt: payment.settledAt,
    };
  }
}

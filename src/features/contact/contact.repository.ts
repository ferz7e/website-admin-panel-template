import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

export interface CreateMessageData {
  name: string;
  mail: string;
  reason: string;
  context: string;
}

@Injectable()
export class ContactRepository {
  constructor(private readonly prisma: PrismaService) {}

  createMessage(data: CreateMessageData) {
    return this.prisma.message.create({ data });
  }

  findMessages(where: Prisma.MessageWhereInput) {
    return this.prisma.message.findMany({
      where,
      orderBy: [{ pinned: "desc" }, { seen: "asc" }, { createdAt: "desc" }],
    });
  }

  findByUuid(uuid: string) {
    return this.prisma.message.findUnique({
      where: {
        uuid,
      },
    });
  }

  deleteByUuid(uuid: string) {
    return this.prisma.message.delete({
      where: {
        uuid,
      },
    });
  }

  markAsSeen(uuid: string) {
    return this.prisma.message.update({
      where: {
        uuid,
      },
      data: {
        seen: true,
      },
    });
  }

  updatePinned(uuid: string, pinned: boolean) {
    return this.prisma.message.update({
      where: {
        uuid,
      },
      data: {
        pinned,
      },
    });
  }
}

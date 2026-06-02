import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAdminByUser(user: string) {
    return this.prisma.admin.findUnique({
      where: {
        user,
      },
      select: {
        uuid: true,
        user: true,
        passwordHash: true,
      },
    });
  }

  createSession(
    uuid: string,
    adminUuid: string,
    tokenHash: string,
    expiresAt: Date,
  ) {
    return this.prisma.session.create({
      data: {
        uuid,
        adminUuid,
        tokenHash,
        expiresAt,
      },
    });
  }

  revokeSession(uuid: string, adminUuid: string) {
    return this.prisma.session.updateMany({
      where: {
        uuid,
        adminUuid,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }
}

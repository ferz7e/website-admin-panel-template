import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class AdminRepository {
  constructor(private readonly prisma: PrismaService) {}

  createAdmin(user: string, passwordHash: string) {
    return this.prisma.admin.create({
      data: {
        user,
        passwordHash,
      },
      select: {
        uuid: true,
        user: true,
      },
    });
  }

  findByUuid(uuid: string) {
    return this.prisma.admin.findUnique({
      where: {
        uuid,
      },
      select: {
        uuid: true,
        user: true,
      },
    });
  }

  findByUser(user: string) {
    return this.prisma.admin.findUnique({
      where: {
        user,
      },
      select: {
        uuid: true,
        user: true,
      },
    });
  }

  findAllAdmins() {
    return this.prisma.admin.findMany({
      orderBy: {
        user: "asc",
      },
      select: {
        uuid: true,
        user: true,
      },
    });
  }

  countAdmins() {
    return this.prisma.admin.count();
  }

  deleteAdmin(uuid: string) {
    return this.prisma.admin.delete({
      where: {
        uuid,
      },
      select: {
        uuid: true,
        user: true,
      },
    });
  }
}

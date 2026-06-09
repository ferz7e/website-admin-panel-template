import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class SiteStructureRepository {
  constructor(private readonly prisma: PrismaService) {}

  findStructure(where: Prisma.PageWhereInput = {}) {
    return this.prisma.page.findMany({
      where,
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        sections: {
          orderBy: [{ order: "asc" }, { name: "asc" }],
        },
      },
    });
  }

  findPublicStructure({
    pageCodeKey,
    pageUuid,
  }: {
    pageCodeKey?: string;
    pageUuid?: string;
  } = {}) {
    return this.prisma.page.findMany({
      where: {
        visible: true,
        ...(pageUuid ? { uuid: pageUuid } : {}),
        ...(pageCodeKey ? { codeKey: pageCodeKey } : {}),
      },
      orderBy: [{ order: "asc" }, { name: "asc" }],
      include: {
        sections: {
          where: {
            visible: true,
          },
          orderBy: [{ order: "asc" }, { name: "asc" }],
        },
      },
    });
  }

  findPageByUuid(uuid: string) {
    return this.prisma.page.findUnique({
      where: { uuid },
    });
  }

  findPageByCodeKey(codeKey: string) {
    return this.prisma.page.findUnique({
      where: { codeKey },
    });
  }

  createPage(data: Prisma.PageCreateInput) {
    return this.prisma.page.create({ data });
  }

  updatePage(uuid: string, data: Prisma.PageUpdateInput) {
    return this.prisma.page.update({
      where: { uuid },
      data,
      include: {
        sections: {
          orderBy: [{ order: "asc" }, { name: "asc" }],
        },
      },
    });
  }

  deletePage(uuid: string) {
    return this.prisma.page.delete({
      where: { uuid },
    });
  }

  countSystemSectionsByPageUuid(pageUuid: string) {
    return this.prisma.section.count({
      where: {
        isSystem: true,
        pageUuid,
      },
    });
  }

  findSections(pageUuid: string, where: Prisma.SectionWhereInput = {}) {
    return this.prisma.section.findMany({
      where: {
        pageUuid,
        ...where,
      },
      orderBy: [{ order: "asc" }, { name: "asc" }],
    });
  }

  findSectionByUuid(uuid: string) {
    return this.prisma.section.findUnique({
      where: { uuid },
    });
  }

  createSection(
    pageUuid: string,
    data: Omit<Prisma.SectionUncheckedCreateInput, "pageUuid">,
  ) {
    return this.prisma.section.create({
      data: {
        ...data,
        pageUuid,
      },
    });
  }

  updateSection(uuid: string, data: Prisma.SectionUpdateInput) {
    return this.prisma.section.update({
      where: { uuid },
      data,
    });
  }

  deleteSection(uuid: string) {
    return this.prisma.section.delete({
      where: { uuid },
    });
  }
}

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { SiteStructureRepository } from "./site-structure.repository";

export interface PagePayload {
  codeKey?: unknown;
  name?: unknown;
  visible?: unknown;
  order?: unknown;
}

export interface SectionPayload {
  name?: unknown;
  codeKey?: unknown;
  visible?: unknown;
  order?: unknown;
}

const MAX_NAME_LENGTH = 120;
const MAX_CODE_KEY_LENGTH = 120;
const MAX_ORDER = 2147483647;
const CODE_KEY_PATTERN = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

@Injectable()
export class SiteStructureService {
  constructor(private readonly repository: SiteStructureRepository) {}

  getPublicStructure(params: { pageCodeKey?: string; pageUuid?: string } = {}) {
    return this.repository
      .findPublicStructure(params)
      .then((pages) => ({ pages }));
  }

  getPages(visible?: boolean) {
    const where: Prisma.PageWhereInput = {};

    if (visible !== undefined) {
      where.visible = visible;
    }

    return this.repository.findStructure(where);
  }

  async createPage(payload: PagePayload) {
    try {
      return await this.repository.createPage({
        codeKey: this.cleanRequiredCodeKey(payload.codeKey),
        name: this.cleanRequiredString(payload.name, "nombre", MAX_NAME_LENGTH),
        visible: this.cleanOptionalBoolean(payload.visible, "visible", true),
        order: this.cleanOptionalOrder(payload.order, 0),
      });
    } catch (error) {
      this.throwConflictOnDuplicateCodeKey(error);
      throw error;
    }
  }

  async updatePage(uuid: string, payload: PagePayload) {
    await this.assertPageExists(uuid);

    try {
      return await this.repository.updatePage(
        uuid,
        this.cleanPageUpdatePayload(payload),
      );
    } catch (error) {
      this.throwConflictOnDuplicateCodeKey(error);
      throw error;
    }
  }

  async deletePage(uuid: string) {
    const page = await this.assertPageExists(uuid);

    if (page.isSystem) {
      throw new ForbiddenException(
        "Las paginas del sistema no se pueden eliminar.",
      );
    }

    const systemSectionsCount =
      await this.repository.countSystemSectionsByPageUuid(uuid);

    if (systemSectionsCount > 0) {
      throw new ForbiddenException(
        "Las paginas con secciones del sistema no se pueden eliminar.",
      );
    }

    return this.repository.deletePage(uuid);
  }

  async getSections(pageUuid: string, visible?: boolean) {
    await this.assertPageExists(pageUuid);

    const where: Prisma.SectionWhereInput = {};

    if (visible !== undefined) {
      where.visible = visible;
    }

    return this.repository.findSections(pageUuid, where);
  }

  async createSection(pageUuid: string, payload: SectionPayload) {
    await this.assertPageExists(pageUuid);

    return this.repository.createSection(pageUuid, {
      name: this.cleanRequiredString(payload.name, "nombre", MAX_NAME_LENGTH),
      codeKey: this.cleanNullableCodeKey(payload.codeKey),
      visible: this.cleanOptionalBoolean(payload.visible, "visible", true),
      order: this.cleanOptionalOrder(payload.order, 0),
    });
  }

  async updateSection(uuid: string, payload: SectionPayload) {
    await this.assertSectionExists(uuid);
    return this.repository.updateSection(
      uuid,
      this.cleanSectionUpdatePayload(payload),
    );
  }

  async deleteSection(uuid: string) {
    const section = await this.assertSectionExists(uuid);

    if (section.isSystem) {
      throw new ForbiddenException(
        "Las secciones del sistema no se pueden eliminar.",
      );
    }

    return this.repository.deleteSection(uuid);
  }

  private async assertPageExists(uuid: string) {
    const page = await this.repository.findPageByUuid(uuid);

    if (!page) {
      throw new NotFoundException("Pagina no encontrada.");
    }

    return page;
  }

  private async assertSectionExists(uuid: string) {
    const section = await this.repository.findSectionByUuid(uuid);

    if (!section) {
      throw new NotFoundException("Seccion no encontrada.");
    }

    return section;
  }

  private cleanPageUpdatePayload(payload: PagePayload): Prisma.PageUpdateInput {
    const data: Prisma.PageUpdateInput = {};

    if (payload.name !== undefined) {
      data.name = this.cleanRequiredString(
        payload.name,
        "nombre",
        MAX_NAME_LENGTH,
      );
    }

    if (payload.codeKey !== undefined) {
      data.codeKey = this.cleanRequiredCodeKey(payload.codeKey);
    }

    if (payload.visible !== undefined) {
      data.visible = this.cleanOptionalBoolean(payload.visible, "visible");
    }

    if (payload.order !== undefined) {
      data.order = this.cleanOptionalOrder(payload.order);
    }

    return this.assertHasUpdateFields(data);
  }

  private cleanSectionUpdatePayload(
    payload: SectionPayload,
  ): Prisma.SectionUpdateInput {
    const data: Prisma.SectionUpdateInput = {};

    if (payload.name !== undefined) {
      data.name = this.cleanRequiredString(
        payload.name,
        "nombre",
        MAX_NAME_LENGTH,
      );
    }

    if (payload.codeKey !== undefined) {
      data.codeKey = this.cleanNullableCodeKey(payload.codeKey);
    }

    if (payload.visible !== undefined) {
      data.visible = this.cleanOptionalBoolean(payload.visible, "visible");
    }

    if (payload.order !== undefined) {
      data.order = this.cleanOptionalOrder(payload.order);
    }

    return this.assertHasUpdateFields(data);
  }

  private assertHasUpdateFields<T extends object>(data: T): T {
    if (!Object.keys(data).length) {
      throw new BadRequestException(
        "Debe enviar al menos un campo para actualizar.",
      );
    }

    return data;
  }

  private cleanRequiredString(
    value: unknown,
    fieldName: string,
    maxLength: number,
  ): string {
    if (typeof value !== "string") {
      throw new BadRequestException(`El campo ${fieldName} es obligatorio.`);
    }

    const cleanValue = value.trim();

    if (!cleanValue) {
      throw new BadRequestException(`El campo ${fieldName} es obligatorio.`);
    }

    if (cleanValue.length > maxLength) {
      throw new BadRequestException(
        `El campo ${fieldName} no puede superar ${maxLength} caracteres.`,
      );
    }

    return cleanValue;
  }

  private cleanNullableCodeKey(value: unknown): string | null {
    if (value === undefined || value === null) {
      return null;
    }

    if (typeof value !== "string") {
      throw new BadRequestException("El campo codeKey debe ser texto o null.");
    }

    const cleanValue = value.trim();

    if (!cleanValue) {
      return null;
    }

    if (cleanValue.length > MAX_CODE_KEY_LENGTH) {
      throw new BadRequestException(
        `El campo codeKey no puede superar ${MAX_CODE_KEY_LENGTH} caracteres.`,
      );
    }

    if (!CODE_KEY_PATTERN.test(cleanValue)) {
      throw new BadRequestException(
        "El campo codeKey solo puede usar minusculas, numeros, puntos y guiones.",
      );
    }

    return cleanValue;
  }

  private cleanRequiredCodeKey(value: unknown): string {
    const cleanValue = this.cleanNullableCodeKey(value);

    if (!cleanValue) {
      throw new BadRequestException("El campo codeKey es obligatorio.");
    }

    return cleanValue;
  }

  private cleanOptionalBoolean(
    value: unknown,
    fieldName: string,
    defaultValue?: boolean,
  ): boolean {
    if (value === undefined) {
      if (defaultValue === undefined) {
        throw new BadRequestException(
          `El campo ${fieldName} debe ser booleano.`,
        );
      }

      return defaultValue;
    }

    if (typeof value !== "boolean") {
      throw new BadRequestException(`El campo ${fieldName} debe ser booleano.`);
    }

    return value;
  }

  private cleanOptionalOrder(value: unknown, defaultValue?: number): number {
    if (value === undefined) {
      if (defaultValue === undefined) {
        throw new BadRequestException(
          "El campo order debe ser un entero mayor o igual a 0.",
        );
      }

      return defaultValue;
    }

    if (
      typeof value !== "number" ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > MAX_ORDER
    ) {
      throw new BadRequestException(
        `El campo order debe ser un entero entre 0 y ${MAX_ORDER}.`,
      );
    }

    return value;
  }

  private throwConflictOnDuplicateCodeKey(error: unknown): void {
    if (isPrismaKnownRequestError(error, "P2002")) {
      throw new ConflictException("Ya existe una pagina con ese codeKey.");
    }
  }
}

function isPrismaKnownRequestError(
  error: unknown,
  code: string,
): error is Prisma.PrismaClientKnownRequestError {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === code
  );
}

import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { MailService } from "../mail/mail.service";
import { ContactRepository } from "./contact.repository";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 120;
const MAX_MAIL_LENGTH = 254;
const MAX_REASON_LENGTH = 160;
const MAX_CONTEXT_LENGTH = 5000;
const MAX_FILTER_LENGTH = 160;

export interface CreateMessagePayload {
  name?: unknown;
  mail?: unknown;
  reason?: unknown;
  context?: unknown;
}

export interface UpdateMessagePinnedPayload {
  pinned?: unknown;
}

export interface MessageFilters {
  seen?: boolean;
  pinned?: boolean;
  search?: string;
  from?: Date;
  to?: Date;
}

@Injectable()
export class ContactService {
  constructor(
    private readonly contactRepository: ContactRepository,
    private readonly mailService: MailService,
  ) {}

  async createMessage(payload: CreateMessagePayload) {
    const name = this.cleanRequiredString(
      payload.name,
      "nombre",
      2,
      MAX_NAME_LENGTH,
    );
    const mail = this.cleanRequiredString(
      payload.mail,
      "email",
      3,
      MAX_MAIL_LENGTH,
    ).toLowerCase();
    const reason = this.cleanRequiredString(
      payload.reason,
      "asunto",
      3,
      MAX_REASON_LENGTH,
    );
    const context = this.cleanRequiredString(
      payload.context,
      "mensaje",
      10,
      MAX_CONTEXT_LENGTH,
    );

    if (!EMAIL_PATTERN.test(mail)) {
      throw new BadRequestException("El email no tiene un formato valido.");
    }

    const createdMessage = await this.contactRepository.createMessage({
      name,
      mail,
      reason,
      context,
    });

    await this.mailService.sendContactNotification({
      context,
      createdAt: createdMessage.createdAt,
      mail,
      name,
      reason,
      uuid: createdMessage.uuid,
    });

    return createdMessage;
  }

  getMessages(filters: MessageFilters = {}) {
    const where: Prisma.MessageWhereInput = {};
    const search = this.cleanOptionalFilter(filters.search, "search");

    if (filters.from && filters.to && filters.from > filters.to) {
      throw new BadRequestException(
        "La fecha desde no puede ser mayor que la fecha hasta.",
      );
    }

    if (filters.seen !== undefined) {
      where.seen = filters.seen;
    }

    if (filters.pinned !== undefined) {
      where.pinned = filters.pinned;
    }

    if (filters.from || filters.to) {
      where.createdAt = {
        ...(filters.from ? { gte: filters.from } : {}),
        ...(filters.to ? { lte: filters.to } : {}),
      };
    }

    if (search) {
      // SQLite no soporta `mode: "insensitive"`; `contains` mantiene la busqueda portable.
      where.OR = [
        { name: { contains: search } },
        { mail: { contains: search } },
        { reason: { contains: search } },
      ];
    }

    return this.contactRepository.findMessages(where);
  }

  async getMessageAndMarkAsSeen(uuid: string) {
    const message = await this.contactRepository.findByUuid(uuid);

    if (!message) {
      throw new NotFoundException("Mensaje no encontrado.");
    }

    if (message.seen) {
      return message;
    }

    return this.contactRepository.markAsSeen(uuid);
  }

  async updateMessagePinned(
    uuid: string,
    payload: UpdateMessagePinnedPayload = {},
  ) {
    const pinned = this.cleanRequiredBoolean(payload.pinned, "fijado");
    const message = await this.contactRepository.findByUuid(uuid);

    if (!message) {
      throw new NotFoundException("Mensaje no encontrado.");
    }

    if (message.pinned === pinned) {
      return message;
    }

    return this.contactRepository.updatePinned(uuid, pinned);
  }

  async deleteMessage(uuid: string) {
    const message = await this.contactRepository.findByUuid(uuid);

    if (!message) {
      throw new NotFoundException("Mensaje no encontrado.");
    }

    return this.contactRepository.deleteByUuid(uuid);
  }

  private cleanRequiredString(
    value: unknown,
    fieldName: string,
    minLength: number,
    maxLength: number,
  ): string {
    if (typeof value !== "string") {
      throw new BadRequestException(`El campo ${fieldName} es obligatorio.`);
    }

    const cleanValue = value.trim();

    if (!cleanValue) {
      throw new BadRequestException(`El campo ${fieldName} es obligatorio.`);
    }

    if (cleanValue.length < minLength) {
      throw new BadRequestException(
        `El campo ${fieldName} debe tener al menos ${minLength} caracteres.`,
      );
    }

    if (cleanValue.length > maxLength) {
      throw new BadRequestException(
        `El campo ${fieldName} no puede superar ${maxLength} caracteres.`,
      );
    }

    return cleanValue;
  }

  private cleanOptionalFilter(
    value: string | undefined,
    fieldName: string,
  ): string | undefined {
    if (value === undefined) {
      return undefined;
    }

    const cleanValue = value.trim();

    if (!cleanValue) {
      return undefined;
    }

    if (cleanValue.length > MAX_FILTER_LENGTH) {
      throw new BadRequestException(
        `El filtro ${fieldName} no puede superar ${MAX_FILTER_LENGTH} caracteres.`,
      );
    }

    return cleanValue;
  }

  private cleanRequiredBoolean(value: unknown, fieldName: string): boolean {
    if (typeof value !== "boolean") {
      throw new BadRequestException(`El campo ${fieldName} debe ser booleano.`);
    }

    return value;
  }
}

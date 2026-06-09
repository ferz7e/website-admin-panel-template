import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from "@nestjs/common";
import {
  getClientAddress,
  parseOptionalBooleanQuery,
  parseOptionalDateQuery,
  RequestWithClientAddress,
} from "../../common/http-query";
import { assertUuid } from "../../common/validation";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { ContactRateLimitService } from "./contact-rate-limit.service";
import {
  CreateMessagePayload,
  UpdateMessagePinnedPayload,
} from "./contact.service";
import { ContactService } from "./contact.service";

@Controller("contact")
export class ContactController {
  constructor(
    private readonly contactService: ContactService,
    private readonly contactRateLimitService: ContactRateLimitService,
  ) {}

  @Post("send")
  sendMessage(
    @Body() payload: CreateMessagePayload,
    @Req() request: RequestWithClientAddress,
  ) {
    // El formulario publico no requiere sesion; por eso se limita por cliente antes de escribir en DB.
    this.contactRateLimitService.assertCanSend(getClientAddress(request));
    return this.contactService.createMessage(payload);
  }

  @UseGuards(JwtAuthGuard)
  @Get("messages")
  listMessages(
    @Query("seen") seen?: string,
    @Query("pinned") pinned?: string,
    @Query("search") search?: string,
    @Query("from") from?: string,
    @Query("to") to?: string,
  ) {
    return this.contactService.getMessages({
      seen: parseOptionalBooleanQuery(seen, "seen"),
      pinned: parseOptionalBooleanQuery(pinned, "pinned"),
      search,
      from: parseOptionalDateQuery(from, "from"),
      to: parseOptionalDateQuery(to, "to"),
    });
  }

  @UseGuards(JwtAuthGuard)
  @Get("messages/:uuid")
  getMessage(@Param("uuid") uuid: string) {
    return this.contactService.getMessageAndMarkAsSeen(assertUuid(uuid));
  }

  @UseGuards(JwtAuthGuard)
  @Patch("messages/:uuid/pin")
  updateMessagePin(
    @Param("uuid") uuid: string,
    @Body() payload: UpdateMessagePinnedPayload,
  ) {
    return this.contactService.updateMessagePinned(assertUuid(uuid), payload);
  }

  @UseGuards(JwtAuthGuard)
  @Delete("messages/:uuid")
  deleteMessage(@Param("uuid") uuid: string) {
    return this.contactService.deleteMessage(assertUuid(uuid));
  }
}

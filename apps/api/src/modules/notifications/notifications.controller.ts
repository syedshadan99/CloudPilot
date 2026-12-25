import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from "@nestjs/common";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { NotificationsService } from "./notifications.service.js";
import { CreateNotificationDto, MarkReadDto } from "./dto/notification.dto.js";

@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  /** POST /api/v1/notifications — Provider-initiated notice creation */
  @Post()
  @Roles("provider_admin", "provider_staff")
  create(@Body() dto: CreateNotificationDto) {
    return this.notifications.createNotification(dto);
  }

  /** GET /api/v1/notifications?unreadOnly=...&limit=... */
  @Get()
  list(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Query("unreadOnly") unreadOnly?: string,
    @Query("limit") limit?: string,
  ) {
    const parsedLimit = limit ? Math.min(100, Math.max(1, parseInt(limit, 10) || 50)) : 50;
    return this.notifications.listForUser(
      user.userId,
      unreadOnly === "true",
      parsedLimit,
    );
  }

  /** GET /api/v1/notifications/unread-count */
  @Get("unread-count")
  unreadCount(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.notifications.getUnreadCount(user.userId);
  }

  /** PATCH /api/v1/notifications/:id/read */
  @Patch(":id/read")
  markAsRead(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() _dto: MarkReadDto,
  ) {
    return this.notifications.markAsRead(id, user.userId);
  }

  /** PATCH /api/v1/notifications/read-all */
  @Patch("read-all")
  markAllAsRead(@CurrentUser() user: AuthenticatedPrincipal, @Body() _dto: MarkReadDto) {
    return this.notifications.markAllAsRead(user.userId);
  }
}

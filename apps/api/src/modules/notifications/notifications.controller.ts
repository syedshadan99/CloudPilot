import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
} from "@nestjs/common";
import { ParseUuidPipe } from "../../common/pipes/parse-uuid.pipe.js";
import { CurrentUser, Roles } from "../../common/decorators/index.js";
import type { AuthenticatedPrincipal } from "../../common/auth/authenticated-principal.js";
import { NotificationsService } from "./notifications.service.js";
import { NotificationQueryDto } from "./dto/notification.dto.js";

@Controller("notifications")
@Roles("customer", "provider_admin", "provider_staff")
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  /** GET /api/v1/notifications?unreadOnly=...&limit=... */
  @Get()
  list(
    @CurrentUser() user: AuthenticatedPrincipal,
    @Query() query: NotificationQueryDto,
  ) {
    return this.notifications.listForUser(
      user.userId,
      query.unreadOnly === "true",
      query.limit ?? 50,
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
    @Param("id", new ParseUuidPipe()) id: string,
    @CurrentUser() user: AuthenticatedPrincipal,
  ) {
    return this.notifications.markAsRead(id, user.userId);
  }

  /** PATCH /api/v1/notifications/read-all */
  @Patch("read-all")
  markAllAsRead(@CurrentUser() user: AuthenticatedPrincipal) {
    return this.notifications.markAllAsRead(user.userId);
  }
}

// src/notifications/notifications.service.ts
import {
  Injectable,
  Logger,
  NotFoundException
} from '@nestjs/common';

import { NotificationChannel, Prisma } from '@prisma/client';
import { PrismaService } from 'prisma/prisma.service';
import { PushService } from 'src/push/push.service';
import {
  CreateNotificationDto,
  NotificationFilterDto,
  NotificationResponseDto,
  UpdateNotificationDto,
} from './dto/notifications.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  // Alias to maintain compatibility with older code paths
  private firebaseService: any;

  constructor(
    private prisma: PrismaService,
    private pushService: PushService,
  ) {
    // Back-compat: reuse pushService where older code references firebaseService
    this.firebaseService = this.pushService as any;
  }

  /**
   * Create a new notification
   */
  async create(
    createNotificationDto: CreateNotificationDto,
  ): Promise<NotificationResponseDto> {
    // Verify expert exists
    const expert = await this.prisma.expert.findUnique({
      where: { id: createNotificationDto.expertId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            fcmToken: true,
          },
        },
      },
    });

    if (!expert) {
      throw new NotFoundException(
        `Expert with ID ${createNotificationDto.expertId} not found`,
      );
    }

    // Verify question exists if provided
    if (createNotificationDto.questionId !== undefined) {
      const question = await this.prisma.question.findUnique({
        where: { id: createNotificationDto.questionId },
      });

      if (!question) {
        throw new NotFoundException(
          `Question with ID ${createNotificationDto.questionId} not found`,
        );
      }
    }

    // Create notification
    const notification = await this.prisma.notification.create({
      data: ({
        expertId: createNotificationDto.expertId,
        questionId: (createNotificationDto.questionId as any),
        notificationText: createNotificationDto.notificationText,
        sentVia: createNotificationDto.sentVia,
        type:
          createNotificationDto.type ??
          (createNotificationDto.questionId ? 'NEW_QUESTION' : 'EXPERT_APPROVED'),
      } as any),
      include: {
        expert: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                fcmToken: true,
              },
            },
          },
        },
        question: {
          select: {
            id: true,
            title: true,
            description: true,
          },
        },
      },
    });

    // Send push notification if FCM token exists and channel is MOBILE_APP
    if (expert.user.fcmToken && notification.sentVia === 'MOBILE_APP') {
      try {
        await this.firebaseService.sendToDevice(
          expert.user.fcmToken,
          'سؤال جديد',
          notification.notificationText,
          {
            questionId: String(notification.questionId),
            notificationId: String(notification.id),
            type: 'new_question',
          },
        );

        this.logger.log(`Push notification sent to expert ${expert.id}`);
      } catch (error) {
        this.logger.error('Failed to send push notification:', error);
        // Don't throw error - notification was created successfully
      }
    }

    return this.mapToResponseDto(notification);
  }

  /**
   * Create and send a system notification to an expert (no question context)
   */
  async createSystemNotification(
    expertId: number,
    notificationText: string,
    sentVia: NotificationChannel = 'MOBILE_APP',
    type: string = 'EXPERT_APPROVED',
  ): Promise<NotificationResponseDto> {
    const expert = await this.prisma.expert.findUnique({
      where: { id: expertId },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            fcmToken: true,
          },
        },
      },
    });

    if (!expert) {
      throw new NotFoundException(`Expert with ID ${expertId} not found`);
    }

    const notification = await this.prisma.notification.create({
      data: ({
        expertId,
        notificationText,
        sentVia,
        type,
      } as any),
      include: {
        expert: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                fcmToken: true,
              },
            },
          },
        },
      },
    });

    if (expert.user.fcmToken && sentVia === 'MOBILE_APP') {
      try {
        await this.pushService.sendToToken(
          expert.user.fcmToken,
          'Notification',
          notification.notificationText,
          {
            notificationId: String(notification.id),
            type: String(type),
          },
        );
      } catch (error) {
        this.logger.error('Failed to send push notification:', error);
      }
    }

    return this.mapToResponseDto(notification);
  }
  /**
   * Create multiple notifications at once
   */
  async createBulk(
    notifications: CreateNotificationDto[],
  ): Promise<NotificationResponseDto[]> {
    const created = await this.prisma.$transaction(
      notifications.map((dto) =>
        this.prisma.notification.create({
          data: (dto as any),
          include: {
            expert: {
              include: {
                user: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true,
                    fcmToken: true,
                  },
                },
              },
            },
            question: {
              select: {
                id: true,
                title: true,
                description: true,
              },
            },
          },
        }),
      ),
    );

    // Send push notifications for MOBILE_APP notifications
    const pushPromises = created
      .filter((n) => n.expert.user.fcmToken && n.sentVia === 'MOBILE_APP')
      .map((n) =>
        this.firebaseService
          .sendToDevice(
            n.expert.user.fcmToken!,
            'سؤال جديد',
            n.notificationText,
            {
              questionId: String(n.questionId),
              notificationId: String(n.id),
              type: 'new_question',
            },
          )
          .catch((error) => {
            this.logger.error(
              `Failed to send push notification to expert ${n.expertId}:`,
              error,
            );
          }),
      );

    await Promise.allSettled(pushPromises);

    return created.map(this.mapToResponseDto);
  }

  /**
   * Find all notifications with filtering and pagination
   */
  async findAll(filterDto: NotificationFilterDto): Promise<{
    data: NotificationResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const { expertId, isRead, sentVia, page = 1, limit = 20 } = filterDto;

    const where: Prisma.NotificationWhereInput = {};

    if (expertId !== undefined) {
      where.expertId = expertId;
    }

    if (isRead !== undefined) {
      where.isRead = isRead;
    }

    if (sentVia) {
      where.sentVia = sentVia;
    }

    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
        include: {
          expert: {
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                },
              },
            },
          },
          question: {
            select: {
              id: true,
              title: true,
              description: true,
            },
          },
        },
      }),
      this.prisma.notification.count({ where }),
    ]);

    return {
      data: notifications.map(this.mapToResponseDto),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Find a single notification by ID
   */
  async findOne(id: number): Promise<NotificationResponseDto> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      include: {
        expert: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        },
        question: {
          select: {
            id: true,
            title: true,
            description: true,
          },
        },
      },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    return this.mapToResponseDto(notification);
  }

  /**
   * Find all notifications for a specific expert
   */
  async findByExpert(expertId: number): Promise<NotificationResponseDto[]> {
    // Verify expert exists
    const expert = await this.prisma.expert.findUnique({
      where: { id: expertId },
    });

    if (!expert) {
      throw new NotFoundException(`Expert with ID ${expertId} not found`);
    }

    const notifications = await this.prisma.notification.findMany({
      where: { expertId },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        expert: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        },
        question: {
          select: {
            id: true,
            title: true,
            description: true,
          },
        },
      },
    });

    return notifications.map(this.mapToResponseDto);
  }

  /**
   * Find unread notifications for an expert
   */
  async findUnreadByExpert(
    expertId: number,
  ): Promise<NotificationResponseDto[]> {
    const notifications = await this.prisma.notification.findMany({
      where: {
        expertId,
        isRead: false,
      },
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        expert: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        },
        question: {
          select: {
            id: true,
            title: true,
            description: true,
          },
        },
      },
    });

    return notifications.map(this.mapToResponseDto);
  }

  /**
   * Get count of unread notifications for an expert
   */
  async getUnreadCount(expertId: number): Promise<number> {
    return this.prisma.notification.count({
      where: {
        expertId,
        isRead: false,
      },
    });
  }

  /**
   * Get notification statistics for an expert
   */
  async getNotificationStats(expertId: number): Promise<{
    total: number;
    unread: number;
    read: number;
    byChannel: Record<NotificationChannel, number>;
  }> {
    const [total, unread, byChannel] = await Promise.all([
      this.prisma.notification.count({ where: { expertId } }),
      this.prisma.notification.count({
        where: { expertId, isRead: false },
      }),
      this.prisma.notification.groupBy({
        by: ['sentVia'],
        where: { expertId },
        _count: true,
      }),
    ]);

    const channelCounts = {
      EMAIL: 0,
      BROWSER: 0,
      MOBILE_APP: 0,
    };

    byChannel.forEach((item) => {
      channelCounts[item.sentVia] = item._count;
    });

    return {
      total,
      unread,
      read: total - unread,
      byChannel: channelCounts,
    };
  }

  /**
   * Update a notification
   */
  async update(
    id: number,
    updateNotificationDto: UpdateNotificationDto,
  ): Promise<NotificationResponseDto> {
    const existing = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    const updateData: Prisma.NotificationUpdateInput = {
      ...updateNotificationDto,
    };

    // If marking as read, set readAt timestamp
    if (updateNotificationDto.isRead === true && !existing.isRead) {
      updateData.readAt = new Date();
    }

    // If marking as unread, clear readAt timestamp
    if (updateNotificationDto.isRead === false && existing.isRead) {
      updateData.readAt = null;
    }

    const notification = await this.prisma.notification.update({
      where: { id },
      data: updateData,
      include: {
        expert: {
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
        },
        question: {
          select: {
            id: true,
            title: true,
            description: true,
          },
        },
      },
    });

    return this.mapToResponseDto(notification);
  }

  /**
   * Mark a single notification as read
   */
  async markAsRead(id: number): Promise<NotificationResponseDto> {
    return this.update(id, { isRead: true });
  }

  /**
   * Mark a single notification as unread
   */
  async markAsUnread(id: number): Promise<NotificationResponseDto> {
    return this.update(id, { isRead: false });
  }

  /**
   * Mark all notifications as read for an expert
   */
  async markAllAsRead(expertId: number): Promise<{ count: number }> {
    const result = await this.prisma.notification.updateMany({
      where: {
        expertId,
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return { count: result.count };
  }

  /**
   * Mark multiple notifications as read by IDs
   */
  async markMultipleAsRead(ids: number[]): Promise<{ count: number }> {
    const result = await this.prisma.notification.updateMany({
      where: {
        id: {
          in: ids,
        },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return { count: result.count };
  }

  /**
   * Delete a single notification
   */
  async remove(id: number): Promise<void> {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
    });

    if (!notification) {
      throw new NotFoundException(`Notification with ID ${id} not found`);
    }

    await this.prisma.notification.delete({
      where: { id },
    });
  }

  /**
   * Delete all notifications for an expert
   */
  async removeByExpert(expertId: number): Promise<{ count: number }> {
    const result = await this.prisma.notification.deleteMany({
      where: { expertId },
    });

    return { count: result.count };
  }

  /**
   * Delete all read notifications for an expert
   */
  async removeReadByExpert(expertId: number): Promise<{ count: number }> {
    const result = await this.prisma.notification.deleteMany({
      where: {
        expertId,
        isRead: true,
      },
    });

    return { count: result.count };
  }

  /**
   * Delete multiple notifications by IDs
   */
  async removeMultiple(ids: number[]): Promise<{ count: number }> {
    const result = await this.prisma.notification.deleteMany({
      where: {
        id: {
          in: ids,
        },
      },
    });

    return { count: result.count };
  }

  /**
   * Delete old notifications (older than specified days)
   */
  async removeOldNotifications(daysOld: number): Promise<{ count: number }> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.prisma.notification.deleteMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
      },
    });

    return { count: result.count };
  }

  /**
   * Map database notification to response DTO
   */
  private mapToResponseDto(notification: any): NotificationResponseDto {
    return {
      id: notification.id,
      expertId: notification.expertId,
      questionId: notification.questionId ?? undefined,
      notificationText: notification.notificationText,
      isRead: notification.isRead,
      sentVia: notification.sentVia,
      type: notification.type,
      createdAt: notification.createdAt,
      readAt: notification.readAt,
      expert: notification.expert
        ? {
            id: notification.expert.id,
            user: {
              fullName: notification.expert.user.fullName,
              email: notification.expert.user.email,
            },
          }
        : undefined,
      question: notification.question,
    };
  }
}


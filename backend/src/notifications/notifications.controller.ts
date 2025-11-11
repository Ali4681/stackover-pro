// src/notifications/notifications.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto, NotificationResponseDto, NotificationFilterDto, UpdateNotificationDto } from './dto/notifications.dto';


@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @Body() createNotificationDto: CreateNotificationDto,
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get()
  async findAll(@Query() filterDto: NotificationFilterDto) {
    return this.notificationsService.findAll(filterDto);
  }

  @Get('expert/:expertId')
  async findByExpert(
    @Param('expertId', ParseIntPipe) expertId: number,
  ): Promise<NotificationResponseDto[]> {
    return this.notificationsService.findByExpert(expertId);
  }

  @Get('expert/:expertId/unread-count')
  async getUnreadCount(
    @Param('expertId', ParseIntPipe) expertId: number,
  ): Promise<{ count: number }> {
    const count = await this.notificationsService.getUnreadCount(expertId);
    return { count };
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.findOne(id);
  }

  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateNotificationDto: UpdateNotificationDto,
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.update(id, updateNotificationDto);
  }

  @Patch(':id/mark-read')
  @HttpCode(HttpStatus.OK)
  async markAsRead(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<NotificationResponseDto> {
    return this.notificationsService.markAsRead(id);
  }

  @Patch('expert/:expertId/mark-all-read')
  @HttpCode(HttpStatus.OK)
  async markAllAsRead(
    @Param('expertId', ParseIntPipe) expertId: number,
  ): Promise<{ count: number }> {
    return this.notificationsService.markAllAsRead(expertId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.notificationsService.remove(id);
  }

  @Delete('expert/:expertId')
  @HttpCode(HttpStatus.OK)
  async removeByExpert(
    @Param('expertId', ParseIntPipe) expertId: number,
  ): Promise<{ count: number }> {
    return this.notificationsService.removeByExpert(expertId);
  }
}



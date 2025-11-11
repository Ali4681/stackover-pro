// src/user/user.controller.ts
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
  UseGuards,
} from '@nestjs/common';

import { UserType } from '@prisma/client';
import { UserService } from './user.service';
import {
  CreateUserDto,
  UserFilterDto,
  UpdateUserDto,
  ChangePasswordDto,
} from './dto/user.dto';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // Create new user
  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createUserDto: CreateUserDto) {
    return this.userService.create(createUserDto);
  }

  // Get all users with filters
  @Get()
  findAll(
    @Query('userType') userType?: UserType,
    @Query('country') country?: string,
    @Query('city') city?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filters: UserFilterDto = {
      userType,
      country,
      city,
      search,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
    };

    return this.userService.findAll(filters);
  }

  // Get users by type
  @Get('type/:userType')
  findByUserType(
    @Param('userType') userType: UserType,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.userService.findByUserType(
      userType,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 10,
    );
  }

  // Get user by ID
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.userService.findOne(id);
  }

  // Get user by email
  @Get('email/:email')
  findByEmail(@Param('email') email: string) {
    return this.userService.findByEmail(email);
  }

  // Get user statistics
  @Get(':id/statistics')
  getUserStatistics(@Param('id', ParseIntPipe) id: number) {
    return this.userService.getUserStatistics(id);
  }

  // Get user's questions
  @Get(':id/questions')
  getUserQuestions(
    @Param('id', ParseIntPipe) id: number,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.userService.getUserQuestions(
      id,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 10,
    );
  }

  // Get user's answers
  @Get(':id/answers')
  getUserAnswers(
    @Param('id', ParseIntPipe) id: number,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.userService.getUserAnswers(
      id,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 10,
    );
  }

  // Update user profile
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    return this.userService.update(id, updateUserDto);
  }

  // Change password
  @Post(':id/change-password')
  @HttpCode(HttpStatus.OK)
  changePassword(
    @Param('id', ParseIntPipe) id: number,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.userService.changePassword(id, changePasswordDto);
  }

  // Update user type (Admin only)
  @Patch(':id/user-type')
  updateUserType(
    @Param('id', ParseIntPipe) id: number,
    @Body('userType') userType: UserType,
  ) {
    return this.userService.updateUserType(id, userType);
  }

  // Delete user account
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.userService.remove(id);
  }

  // Save FCM token
  @Post(':id/fcm-token')
  @HttpCode(HttpStatus.OK)
  saveFcmToken(
    @Param('id', ParseIntPipe) id: number,
    @Body('fcmToken') fcmToken: string,
  ) {
    return this.userService.saveFcmToken(id, fcmToken);
  }

  // Remove FCM token
  @Delete(':id/fcm-token')
  @HttpCode(HttpStatus.OK)
  removeFcmToken(@Param('id', ParseIntPipe) id: number) {
    return this.userService.removeFcmToken(id);
  }
}

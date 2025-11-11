// src/user/user.service.ts
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { UserType, Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'prisma/prisma.service';
import {
  CreateUserDto,
  UserFilterDto,
  UpdateUserDto,
  ChangePasswordDto,
} from './dto/user.dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  // Create a new user
  async create(createUserDto: CreateUserDto) {
    const { email, password, ...userData } = createUserDto;

    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('Email already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        ...userData,
        // Force non-expert until admin approval; EXPERT set only after verification
        userType:
          (userData as any).userType === 'EXPERT'
            ? 'REGULAR_USER'
            : (userData as any).userType,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        country: true,
        city: true,
        profilePicture: true,
        userType: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  // Get all users with filters
  async findAll(filters: UserFilterDto) {
    const { userType, country, city, search, page = 1, limit = 10 } = filters;

    const where: Prisma.UserWhereInput = {};

    if (userType) where.userType = userType;
    if (country) where.country = { contains: country, mode: 'insensitive' };
    if (city) where.city = { contains: city, mode: 'insensitive' };
    if (search) {
      where.OR = [
        { email: { contains: search, mode: 'insensitive' } },
        { fullName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          country: true,
          city: true,
          profilePicture: true,
          userType: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
  async findByEmailWithPassword(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }
  // Get user by ID
  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        country: true,
        city: true,
        profilePicture: true,
        userType: true,
        createdAt: true,
        updatedAt: true,
        expert: {
          include: {
            expertTags: {
              include: {
                tag: true,
              },
            },
            reputation: true,
          },
        },
        _count: {
          select: {
            questions: true,
            answers: true,
            votes: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Get user by email
  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        country: true,
        city: true,
        profilePicture: true,
        userType: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  // Update user profile
  async update(id: number, updateUserDto: UpdateUserDto) {
    await this.findOne(id); // Check if exists

    const { email, password, ...updateData } = updateUserDto;

    // If email is being updated, check if it's already taken
    if (email) {
      const existingUser = await this.prisma.user.findUnique({
        where: { email },
      });

      if (existingUser && existingUser.id !== id) {
        throw new ConflictException('Email already exists');
      }
    }

    // Hash password if being updated
    const dataToUpdate: any = { ...updateData };
    if (email) dataToUpdate.email = email;
    if (password) {
      dataToUpdate.password = await bcrypt.hash(password, 10);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: dataToUpdate,
      select: {
        id: true,
        email: true,
        fullName: true,
        phone: true,
        country: true,
        city: true,
        profilePicture: true,
        userType: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return user;
  }

  // Change password
  async changePassword(id: number, changePasswordDto: ChangePasswordDto) {
    const { currentPassword, newPassword } = changePasswordDto;

    // Get user with password
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    await this.prisma.user.update({
      where: { id },
      data: { password: hashedPassword },
    });

    return { message: 'Password changed successfully' };
  }

  // Get user's questions
  async getUserQuestions(userId: number, page = 1, limit = 10) {
    await this.findOne(userId); // Check if user exists

    const skip = (page - 1) * limit;

    const [questions, total] = await Promise.all([
      this.prisma.question.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          questionTags: {
            include: {
              tag: true,
            },
          },
          acceptedSolution: {
            select: {
              id: true,
              content: true,
              user: {
                select: {
                  id: true,
                  fullName: true,
                },
              },
            },
          },
          _count: {
            select: {
              answers: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.question.count({ where: { userId } }),
    ]);

    return {
      data: questions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get user's answers
  async getUserAnswers(userId: number, page = 1, limit = 10) {
    await this.findOne(userId); // Check if user exists

    const skip = (page - 1) * limit;

    const [answers, total] = await Promise.all([
      this.prisma.answer.findMany({
        where: { userId },
        skip,
        take: limit,
        include: {
          question: {
            select: {
              id: true,
              title: true,
              status: true,
            },
          },
          _count: {
            select: {
              votes: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.answer.count({ where: { userId } }),
    ]);

    return {
      data: answers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get user statistics
  async getUserStatistics(userId: number) {
    await this.findOne(userId);

    const [questionStats, answerStats, voteStats] = await Promise.all([
      this.prisma.question.aggregate({
        where: { userId },
        _count: true,
        _sum: {
          upvotesCount: true,
          viewsCount: true,
        },
      }),
      this.prisma.answer.aggregate({
        where: { userId },
        _count: true,
        _sum: {
          upvotesCount: true,
          downvotesCount: true,
        },
      }),
      this.prisma.vote.count({
        where: { userId },
      }),
    ]);

    const acceptedAnswers = await this.prisma.answer.count({
      where: {
        userId,
        isAcceptedSolution: true,
      },
    });

    return {
      questions: {
        total: questionStats._count,
        totalUpvotes: questionStats._sum.upvotesCount || 0,
        totalViews: questionStats._sum.viewsCount || 0,
      },
      answers: {
        total: answerStats._count,
        totalUpvotes: answerStats._sum.upvotesCount || 0,
        totalDownvotes: answerStats._sum.downvotesCount || 0,
        acceptedAnswers,
      },
      votes: {
        totalVotesCast: voteStats,
      },
    };
  }

  // Delete user account
  async remove(id: number) {
    await this.findOne(id); // Check if exists

    await this.prisma.user.delete({
      where: { id },
    });

    return { message: 'User account deleted successfully' };
  }

  // Update user type (Admin only)
  async updateUserType(id: number, userType: UserType) {
    await this.findOne(id);

    const user = await this.prisma.user.update({
      where: { id },
      data: { userType },
      select: {
        id: true,
        email: true,
        fullName: true,
        userType: true,
      },
    });

    return user;
  }

  // Get users by type
  async findByUserType(userType: UserType, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { userType },
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          fullName: true,
          phone: true,
          country: true,
          city: true,
          profilePicture: true,
          userType: true,
          createdAt: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      this.prisma.user.count({ where: { userType } }),
    ]);

    return {
      data: users,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Save FCM token
  async saveFcmToken(userId: number, fcmToken: string) {
    await this.findOne(userId);

    await this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken },
    });

    return { message: 'FCM token saved successfully' };
  }

  // Remove FCM token
  async removeFcmToken(userId: number) {
    await this.findOne(userId);

    await this.prisma.user.update({
      where: { id: userId },
      data: { fcmToken: null },
    });

    return { message: 'FCM token removed successfully' };
  }
}

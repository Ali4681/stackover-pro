// src/expert/expert.service.ts
import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import {
  DocumentType,
  ExpertStatus,
  Prisma,
  VerificationStatus,
  ProficiencyLevel,
} from '@prisma/client';
import { PrismaService } from 'prisma/prisma.service';
import { NotificationChannel } from '@prisma/client';
import { NotificationsService } from 'src/notifications/notifications.service';
import {
  AddExpertTagDto,
  CreateExpertDto,
  ExpertFilterDto,
  UpdateExpertDto,
} from './dto/expert.dto';

@Injectable()
export class ExpertService {
  private readonly logger = new Logger(ExpertService.name);
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  // Create a new expert profile
  async create(createExpertDto: CreateExpertDto) {
    const { userId, primarySpecialty, verificationNotes } = createExpertDto;

    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if expert profile already exists
    const existingExpert = await this.prisma.expert.findUnique({
      where: { userId },
    });

    if (existingExpert) {
      throw new BadRequestException(
        'Expert profile already exists for this user',
      );
    }

    // Create expert profile
    const expert = await this.prisma.expert.create({
      data: {
        userId,
        primarySpecialty,
        verificationNotes,
        status: ExpertStatus.PENDING_VERIFICATION,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            profilePicture: true,
          },
        },
      },
    });

    // Do NOT change userType here; only switch to EXPERT upon approval

    // Create initial verification request (PENDING)
    await this.prisma.verificationRequest.create({
      data: {
        expertId: expert.id,
        status: VerificationStatus.PENDING,
      },
    });

    return expert;
  }

  // Submit a new request or re-submit after rejection
  async submitOrResubmit(
    userId: number,
    primarySpecialty: string,
    verificationNotes: string | undefined,
    files: Express.Multer.File[],
    documentType?: DocumentType,
    tagIds?: number[],
  ) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const existingExpert = await this.prisma.expert.findUnique({
      where: { userId },
    });

    if (!existingExpert) {
      const expert = await this.create({
        userId,
        primarySpecialty,
        verificationNotes,
      });
      await this.addDocuments(expert.id, files, documentType);

      // Attach initial tags if provided
      if (tagIds && tagIds.length) {
        await this.attachTagsToExpert(expert.id, tagIds);
      }
      return expert;
    }

    if (existingExpert.status === ExpertStatus.REJECTED) {
      const updated = await this.prisma.expert.update({
        where: { id: existingExpert.id },
        data: {
          status: ExpertStatus.PENDING_VERIFICATION,
          primarySpecialty,
          verificationNotes,
          isActive: false,
        },
      });

      await this.prisma.verificationRequest.create({
        data: {
          expertId: existingExpert.id,
          status: VerificationStatus.PENDING,
        },
      });

      await this.addDocuments(existingExpert.id, files, documentType);

      if (tagIds && tagIds.length) {
        await this.attachTagsToExpert(existingExpert.id, tagIds);
      }
      return updated;
    }

    if (existingExpert.status === ExpertStatus.PENDING_VERIFICATION) {
      throw new BadRequestException(
        'You already have a pending verification request',
      );
    }
    if (existingExpert.status === ExpertStatus.VERIFIED) {
      throw new BadRequestException('User is already a verified expert');
    }

    const queued = await this.prisma.expert.update({
      where: { id: existingExpert.id },
      data: {
        status: ExpertStatus.PENDING_VERIFICATION,
        primarySpecialty,
        verificationNotes,
      },
    });
    await this.prisma.verificationRequest.create({
      data: { expertId: existingExpert.id, status: VerificationStatus.PENDING },
    });
    await this.addDocuments(existingExpert.id, files, documentType);
    return queued;
  }

  private async attachTagsToExpert(expertId: number, tagIds: number[]) {
    const unique = Array.from(new Set(tagIds));
    const validTags = await this.prisma.tag.findMany({
      where: { id: { in: unique } },
      select: { id: true },
    });
    if (!validTags.length) return;

    for (const t of validTags) {
      // Skip if already has
      const exists = await this.prisma.expertTag.findUnique({
        where: { expertId_tagId: { expertId, tagId: t.id } },
      });
      if (exists) continue;
      await this.prisma.expertTag.create({
        data: {
          expertId,
          tagId: t.id,
          proficiencyLevel: ProficiencyLevel.BASIC,
        },
      });
      await this.prisma.tag.update({
        where: { id: t.id },
        data: { totalExpertsCount: { increment: 1 } },
      });
    }
  }

  // Upload and attach documents to expert
  async addDocuments(
    expertId: number,
    files: Express.Multer.File[],
    documentType?: DocumentType,
  ) {
    await this.findOne(expertId);

    const baseUrl =
      process.env.APP_URL || `http://localhost:${process.env.PORT || 8000}`;

    const created = await this.prisma.$transaction(
      files.map((file) => {
        // `file.path` gives full actual location like: C:\...\uploads\file\filename
        const relativePath = file.path.replace(/\\/g, '/').split('uploads')[1]; // → /file/filename
        const fileUrl = `${baseUrl}/uploads${relativePath}`; // full URL

        return this.prisma.document.create({
          data: {
            expertId,
            documentType: documentType ?? DocumentType.CERTIFICATION,
            filePath: fileUrl,
            fileName: file.originalname ?? file.filename,
            fileSize: file.size,
          },
        });
      }),
    );

    return {
      message: 'Documents uploaded successfully',
      documents: created,
    };
  }

  // Admin: list verification requests
  async listVerificationRequests(status?: VerificationStatus) {
    const where: Prisma.VerificationRequestWhereInput = {};
    if (status) where.status = status;

    const requests = await this.prisma.verificationRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        expert: {
          include: {
            user: {
              select: { id: true, email: true, fullName: true, userType: true },
            },
            documents: true,
          },
        },
      },
    });

    const baseUrl =
      process.env.APP_URL || `http://localhost:${process.env.PORT || 8000}`;

    const mapped = requests.map((req) => ({
      ...req,
      expert: req.expert
        ? {
            ...req.expert,
            documents: (req.expert.documents || []).map((doc) => ({
              ...doc,
              fileUrl: doc.filePath?.startsWith('http')
                ? doc.filePath
                : `${baseUrl}${doc.filePath}`,
            })),
          }
        : null,
    }));

    return mapped;
  }

  // Admin: approve verification request
  async approveVerificationRequest(
    requestId: number,
    adminId: number,
    adminNotes?: string,
  ) {
    const req = await this.prisma.verificationRequest.findUnique({
      where: { id: requestId },
    });
    if (!req) throw new NotFoundException('Verification request not found');

    // Require at least one uploaded document before approval
    const docsCount = await this.prisma.document.count({
      where: { expertId: req.expertId },
    });
    if (docsCount === 0) {
      throw new BadRequestException(
        'Cannot approve without at least one document',
      );
    }

    const expert = await this.prisma.expert.findUnique({
      where: { id: req.expertId },
    });

    await this.prisma.$transaction([
      this.prisma.verificationRequest.update({
        where: { id: requestId },
        data: {
          status: VerificationStatus.APPROVED,
          adminId,
          adminNotes,
          reviewedAt: new Date(),
        },
      }),
      this.prisma.expert.update({
        where: { id: req.expertId },
        data: { status: ExpertStatus.VERIFIED, isActive: true },
      }),
      expert
        ? this.prisma.user.update({
            where: { id: expert.userId },
            data: { userType: 'EXPERT' },
          })
        : this.prisma.user.findFirst({ where: { id: -1 } }),
    ]);
    // Send notification to expert
    try {
      await this.notificationsService.createSystemNotification(
        req.expertId,
        'Your expert account has been approved. You can now answer questions.',
        NotificationChannel.MOBILE_APP,
        'EXPERT_APPROVED',
      );
    } catch (e) {
      this.logger.warn(`Failed to send approval notification for expert ${req.expertId}: ${e}`);
    }

    return { message: 'Verification approved and expert verified' };
  }

  // Admin: reject verification request
  async rejectVerificationRequest(
    requestId: number,
    adminId: number,
    rejectionReason: string,
    adminNotes?: string,
  ) {
    const req = await this.prisma.verificationRequest.findUnique({
      where: { id: requestId },
    });
    if (!req) throw new NotFoundException('Verification request not found');

    await this.prisma.$transaction([
      this.prisma.verificationRequest.update({
        where: { id: requestId },
        data: {
          status: VerificationStatus.REJECTED,
          adminId,
          adminNotes,
          rejectionReason,
          reviewedAt: new Date(),
        },
      }),
      this.prisma.expert.update({
        where: { id: req.expertId },
        data: { status: ExpertStatus.REJECTED, isActive: false },
      }),
    ]);
    // Send notification to expert
    try {
      await this.notificationsService.createSystemNotification(
        req.expertId,
        `Your expert verification was rejected: ${rejectionReason}`,
        NotificationChannel.MOBILE_APP,
        'EXPERT_REJECTED',
      );
    } catch (e) {
      this.logger.warn(`Failed to send rejection notification for expert ${req.expertId}: ${e}`);
    }

    return { message: 'Verification rejected' };
  }

  // Get all experts with filters
  async findAll(filters: ExpertFilterDto) {
    const {
      status,
      isActive,
      minReliabilityScore,
      specialty,
      tagId,
      page = 1,
      limit = 10,
    } = filters;

    const where: Prisma.ExpertWhereInput = {};

    if (status) where.status = status;
    if (isActive !== undefined) where.isActive = isActive;
    if (minReliabilityScore) {
      where.reliabilityScore = { gte: minReliabilityScore };
    }
    if (specialty) {
      where.primarySpecialty = { contains: specialty, mode: 'insensitive' };
    }
    if (tagId) {
      where.expertTags = {
        some: { tagId },
      };
    }

    const skip = (page - 1) * limit;

    const [experts, total] = await Promise.all([
      this.prisma.expert.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              fullName: true,
              profilePicture: true,
            },
          },
          expertTags: {
            include: {
              tag: true,
            },
          },
          reputation: true,
          _count: {
            select: {
              documents: true,
            },
          },
        },
        orderBy: {
          reliabilityScore: 'desc',
        },
      }),
      this.prisma.expert.count({ where }),
    ]);

    return {
      data: experts,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Get expert by ID
  async findOne(id: number) {
    const expert = await this.prisma.expert.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            phone: true,
            country: true,
            city: true,
            profilePicture: true,
          },
        },
        expertTags: {
          include: {
            tag: true,
          },
        },
        documents: true,
        reputation: true,
        verificationRequests: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
        _count: {
          select: {
            documents: true,
            expertTags: true,
            notifications: true,
          },
        },
      },
    });

    if (!expert) {
      throw new NotFoundException('Expert not found');
    }

    return expert;
  }

  // Get expert by user ID
  async findByUserId(userId: number) {
    const expert = await this.prisma.expert.findUnique({
      where: { userId },
      include: {
        user: true,
        expertTags: {
          include: {
            tag: true,
          },
        },
        reputation: true,
      },
    });

    if (!expert) {
      throw new NotFoundException('Expert profile not found for this user');
    }

    return expert;
  }

  // Update expert profile
  async update(id: number, updateExpertDto: UpdateExpertDto) {
    await this.findOne(id); // Check if exists

    const expert = await this.prisma.expert.update({
      where: { id },
      data: {
        ...updateExpertDto,
        lastActivityDate: new Date(),
      },
      include: {
        user: true,
        expertTags: {
          include: {
            tag: true,
          },
        },
      },
    });

    return expert;
  }

  // Add tag to expert
  async addTag(expertId: number, addTagDto: AddExpertTagDto) {
    await this.findOne(expertId); // Check if expert exists

    // Check if tag exists
    const tag = await this.prisma.tag.findUnique({
      where: { id: addTagDto.tagId },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    // Check if expert already has this tag
    const existingExpertTag = await this.prisma.expertTag.findUnique({
      where: {
        expertId_tagId: {
          expertId,
          tagId: addTagDto.tagId,
        },
      },
    });

    if (existingExpertTag) {
      throw new BadRequestException('Expert already has this tag');
    }

    const expertTag = await this.prisma.expertTag.create({
      data: {
        expertId,
        tagId: addTagDto.tagId,
        proficiencyLevel: addTagDto.proficiencyLevel,
      },
      include: {
        tag: true,
      },
    });

    // Update tag expert count
    await this.prisma.tag.update({
      where: { id: addTagDto.tagId },
      data: { totalExpertsCount: { increment: 1 } },
    });

    return expertTag;
  }

  // Remove tag from expert
  async removeTag(expertId: number, tagId: number) {
    const expertTag = await this.prisma.expertTag.findUnique({
      where: {
        expertId_tagId: {
          expertId,
          tagId,
        },
      },
    });

    if (!expertTag) {
      throw new NotFoundException('Expert tag not found');
    }

    await this.prisma.expertTag.delete({
      where: {
        expertId_tagId: {
          expertId,
          tagId,
        },
      },
    });

    // Update tag expert count
    await this.prisma.tag.update({
      where: { id: tagId },
      data: { totalExpertsCount: { decrement: 1 } },
    });

    return { message: 'Tag removed successfully' };
  }

  // Get expert statistics
  async getStatistics(expertId: number) {
    await this.findOne(expertId);

    const stats = await this.prisma.expert.findUnique({
      where: { id: expertId },
      select: {
        totalAnswers: true,
        totalUpvotes: true,
        acceptedSolutionsCount: true,
        reliabilityScore: true,
        acceptanceRate: true,
        expertTags: {
          select: {
            answersCountInTag: true,
            acceptanceRateInTag: true,
            reliabilityScoreInTag: true,
            tag: {
              select: {
                tagName: true,
              },
            },
          },
        },
        reputation: true,
      },
    });

    return stats;
  }

  // Update expert metrics (called after answer actions)
  async updateMetrics(expertId: number) {
    const expert = await this.findOne(expertId);

    // Get all answers by this expert
    const answers = await this.prisma.answer.findMany({
      where: { userId: expert.userId },
      select: {
        upvotesCount: true,
        isAcceptedSolution: true,
      },
    });

    const totalAnswers = answers.length;
    const totalUpvotes = answers.reduce((sum, a) => sum + a.upvotesCount, 0);
    const acceptedSolutionsCount = answers.filter(
      (a) => a.isAcceptedSolution,
    ).length;
    const acceptanceRate =
      totalAnswers > 0 ? (acceptedSolutionsCount / totalAnswers) * 100 : 0;
    const reliabilityScore = this.calculateReliabilityScore(
      totalAnswers,
      totalUpvotes,
      acceptedSolutionsCount,
    );

    await this.prisma.expert.update({
      where: { id: expertId },
      data: {
        totalAnswers,
        totalUpvotes,
        acceptedSolutionsCount,
        acceptanceRate,
        reliabilityScore,
        lastActivityDate: new Date(),
      },
    });

    return { message: 'Metrics updated successfully' };
  }

  // Calculate reliability score
  private calculateReliabilityScore(
    totalAnswers: number,
    totalUpvotes: number,
    acceptedSolutions: number,
  ): number {
    if (totalAnswers === 0) return 0;

    const upvoteScore = (totalUpvotes / totalAnswers) * 0.4;
    const acceptanceScore = (acceptedSolutions / totalAnswers) * 100 * 0.6;
    const reliabilityScore = upvoteScore + acceptanceScore;

    return Math.min(Math.round(reliabilityScore * 100) / 100, 5);
  }

  // Delete expert profile
  async remove(id: number) {
    await this.findOne(id); // Check if exists

    await this.prisma.expert.delete({
      where: { id },
    });

    return { message: 'Expert profile deleted successfully' };
  }
}

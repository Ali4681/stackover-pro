import { Injectable, ForbiddenException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { CreateQuestionDto, ListQuestionsDto, UpdateQuestionDto } from './dto/question.dto';
import { DifficultyLevel, Prisma, QuestionStatus, UserType, NotificationChannel, ExpertStatus } from '@prisma/client';
import { NotificationsService } from 'src/notifications/notifications.service';

@Injectable()
export class QuestionService {
  private readonly logger = new Logger(QuestionService.name);
  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  async create(userId: number, dto: CreateQuestionDto) {
    const difficulty = dto.difficultyLevel ?? DifficultyLevel.BEGINNER;

    const question = await this.prisma.question.create({
      data: {
        userId,
        title: dto.title,
        description: dto.description,
        difficultyLevel: difficulty,
        status: QuestionStatus.OPEN,
      },
    });

    // Attach tags if provided
    const tagIds = dto.tagIds && dto.tagIds.length ? Array.from(new Set(dto.tagIds)) : [];
    if (tagIds.length > 0) {
      const existingTags = await this.prisma.tag.findMany({
        where: { id: { in: tagIds } },
        select: { id: true },
      });
      const validTagIds = existingTags.map((t) => t.id);
      if (validTagIds.length > 0) {
        await this.prisma.questionTag.createMany({
          data: validTagIds.map((id) => ({ questionId: question.id, tagId: id })),
          skipDuplicates: true,
        });

        // Notify experts with matching tags
        try {
          const experts = await this.prisma.expert.findMany({
            where: {
              isActive: true,
              status: ExpertStatus.VERIFIED,
              expertTags: { some: { tagId: { in: validTagIds } } },
            },
            select: { id: true },
          });

          if (experts.length > 0) {
            await Promise.all(
              experts.map((e) =>
                this.notificationsService.create({
                  expertId: e.id,
                  questionId: question.id,
                  notificationText: `New question posted: ${question.title}`,
                  sentVia: NotificationChannel.MOBILE_APP,
                  type: 'NEW_QUESTION',
                }),
              ),
            );
          }
        } catch (err) {
          this.logger.warn(`Failed to send expert notifications for question ${question.id}: ${err}`);
        }
      }
    }

    return question;
  }

  async findOne(id: number) {
    const q = await this.prisma.question.findUnique({
      where: { id },
      include: {
        answers: {
          orderBy: { createdAt: 'asc' },
          include: { user: true },
        },
        acceptedSolution: true,
        questionTags: { include: { tag: true } },
      },
    });
    if (!q) throw new NotFoundException('Question not found');
    // Put expert answers at the top while keeping order inside groups
    const expertAnswers = q.answers.filter((a: any) => a.user?.userType === 'EXPERT');
    const otherAnswers = q.answers.filter((a: any) => a.user?.userType !== 'EXPERT');
    (q as any).answers = [...expertAnswers, ...otherAnswers];
    return q;
  }

  async findAll(filters: ListQuestionsDto) {
    const { status, difficultyLevel, search, page = 1, limit = 10, cursor, includeAnswers } = filters;
    const where: Prisma.QuestionWhereInput = {};
    if (status) where.status = status;
    if (difficultyLevel) where.difficultyLevel = difficultyLevel;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    // Build include options based on includeAnswers flag
    const includeBase: Prisma.QuestionInclude = includeAnswers
      ? {
          answers: { orderBy: { createdAt: 'asc' } },
          acceptedSolution: true,
          questionTags: { include: { tag: true } },
          _count: { select: { answers: true } },
        }
      : { _count: { select: { answers: true } } } as any;

    if (cursor) {
      const items = await this.prisma.question.findMany({
        where,
        take: limit,
        skip: 1,
        cursor: { id: cursor },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        include: includeBase,
      });
      const nextCursor = items.length === limit ? items[items.length - 1].id : null;
      return { data: items, pageInfo: { nextCursor, hasNextPage: nextCursor !== null } };
    } else {
      const skip = (page - 1) * limit;
      const [items, total] = await Promise.all([
        this.prisma.question.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: includeBase,
        }),
        this.prisma.question.count({ where }),
      ]);
      return { data: items, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
    }
  }

  async update(id: number, dto: UpdateQuestionDto, actingUserId: number, actingUserType: UserType) {
    const q = await this.prisma.question.findUnique({ where: { id } });
    if (!q) throw new NotFoundException('Question not found');
    const isOwner = q.userId === actingUserId;
    const isAdmin = actingUserType === 'ADMIN';
    if (!isOwner && !isAdmin) throw new ForbiddenException('Not allowed');

    const updated = await this.prisma.question.update({
      where: { id },
      data: { ...dto },
    });
    return updated;
  }

  async remove(id: number, actingUserId: number, actingUserType: UserType) {
    const q = await this.prisma.question.findUnique({ where: { id } });
    if (!q) throw new NotFoundException('Question not found');
    const isOwner = q.userId === actingUserId;
    const isAdmin = actingUserType === 'ADMIN';
    if (!isOwner && !isAdmin) throw new ForbiddenException('Not allowed');

    await this.prisma.question.delete({ where: { id } });
    return { message: 'Question deleted' };
  }

  async acceptAnswer(
    questionId: number,
    answerId: number,
    actingUserId: number,
  ) {
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
    });
    if (!question) throw new NotFoundException('Question not found');
    if (question.userId !== actingUserId) {
      throw new ForbiddenException('Only question owner can accept an answer');
    }

    const answer = await this.prisma.answer.findUnique({
      where: { id: answerId },
    });
    if (!answer || answer.questionId !== questionId) {
      throw new NotFoundException('Answer not found for this question');
    }

    const ops: any[] = [];
    // Unmark previous accepted answer if any
    if (question.acceptedSolutionId) {
      ops.push(
        this.prisma.answer.update({
          where: { id: question.acceptedSolutionId },
          data: { isAcceptedSolution: false },
        }),
      );
    }

    ops.push(
      this.prisma.answer.update({
        where: { id: answerId },
        data: { isAcceptedSolution: true },
      }),
    );

    ops.push(
      this.prisma.question.update({
        where: { id: questionId },
        data: { acceptedSolutionId: answerId, status: QuestionStatus.ANSWERED },
      }),
    );

    await this.prisma.$transaction(ops);

    return { message: 'Accepted solution set successfully' };
  }
}

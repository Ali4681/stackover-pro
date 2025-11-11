  import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
  import { PrismaService } from 'prisma/prisma.service';
  import { CreateAnswerDto, CreateReplyDto, ListAnswersDto, UpdateAnswerDto, VoteDto } from './dto/answer.dto';
  import { Prisma, UserType, VoteType } from '@prisma/client';

  @Injectable()
  export class AnswerService {
    constructor(private prisma: PrismaService) {}

    async create(userId: number, dto: CreateAnswerDto) {
      const question = await this.prisma.question.findUnique({ where: { id: dto.questionId } });
      if (!question) throw new NotFoundException('Question not found');

      const answer = await this.prisma.answer.create({
        data: {
          questionId: dto.questionId,
          userId,
          content: dto.content,
          codeSnippet: dto.codeSnippet ?? null,
        },
      });

      await this.prisma.question.update({
        where: { id: dto.questionId },
        data: { answersCount: { increment: 1 } },
      });

      return answer;
    }

    async reply(userId: number, dto: CreateReplyDto) {
      const parent = await this.prisma.answer.findUnique({ where: { id: dto.parentAnswerId } });
      if (!parent) throw new NotFoundException('Parent answer not found');

      // Create reply under same question, do NOT increment question.answersCount
      const reply = await this.prisma.answer.create({
        data: {
          questionId: parent.questionId,
          userId,
          parentAnswerId: parent.id,
          content: dto.content,
          codeSnippet: dto.codeSnippet ?? null,
        },
      });
      return reply;
    }

    async findOne(id: number) {
      const ans = await this.prisma.answer.findUnique({ where: { id } });
      if (!ans) throw new NotFoundException('Answer not found');
      return ans;
    }

    async findAll(filters: ListAnswersDto) {
      const { questionId, parentAnswerId, page = 1, limit = 10, cursor } = filters;
      const where: Prisma.AnswerWhereInput = {};
      if (typeof parentAnswerId === 'number') {
        where.parentAnswerId = parentAnswerId;
      } else if (questionId) {
        where.questionId = questionId;
        // list only top-level answers when requesting by question
        where.parentAnswerId = null;
      }
      if (cursor) {
        const items = await this.prisma.answer.findMany({
          where,
          take: limit,
          skip: 1,
          cursor: { id: cursor },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          include: (questionId || typeof parentAnswerId === 'number') ? { user: true } : undefined,
        });
        // If listing for a specific question, place expert answers first
        const data = questionId && typeof parentAnswerId !== 'number'
          ? [...items.filter((a: any) => a.user?.userType === 'EXPERT'), ...items.filter((a: any) => a.user?.userType !== 'EXPERT')]
          : items;
        const nextCursor = items.length === limit ? items[items.length - 1].id : null;
        return { data, pageInfo: { nextCursor, hasNextPage: nextCursor !== null } };
      } else {
        const skip = (page - 1) * limit;
        const [items, total] = await Promise.all([
          this.prisma.answer.findMany({ where, skip, take: limit, orderBy: { createdAt: 'desc' }, include: (questionId || typeof parentAnswerId === 'number') ? { user: true } : undefined }),
          this.prisma.answer.count({ where }),
        ]);
        const data = questionId && typeof parentAnswerId !== 'number'
          ? [...items.filter((a: any) => a.user?.userType === 'EXPERT'), ...items.filter((a: any) => a.user?.userType !== 'EXPERT')]
          : items;
        return { data, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
      }
    }

    async update(id: number, dto: UpdateAnswerDto, actingUserId: number, actingUserType: UserType) {
      const ans = await this.prisma.answer.findUnique({ where: { id } });
      if (!ans) throw new NotFoundException('Answer not found');
      const isOwner = ans.userId === actingUserId;
      const isAdmin = actingUserType === 'ADMIN';
      if (!isOwner && !isAdmin) throw new ForbiddenException('Not allowed');

      return this.prisma.answer.update({ where: { id }, data: { ...dto } });
    }

    async remove(id: number, actingUserId: number, actingUserType: UserType) {
      const ans = await this.prisma.answer.findUnique({ where: { id } });
      if (!ans) throw new NotFoundException('Answer not found');
      const isOwner = ans.userId === actingUserId;
      const isAdmin = actingUserType === 'ADMIN';
      if (!isOwner && !isAdmin) throw new ForbiddenException('Not allowed');

      // adjust question counters and accepted solution if needed for top-level only
      const ops: any[] = [];
      ops.push(this.prisma.answer.delete({ where: { id } }));
      if (ans.parentAnswerId == null) {
        ops.push(this.prisma.question.update({ where: { id: ans.questionId }, data: { answersCount: { decrement: 1 } } }));
      }

      const q = await this.prisma.question.findUnique({ where: { id: ans.questionId } });
      if (ans.parentAnswerId == null && q && q.acceptedSolutionId === id) {
        ops.push(
          this.prisma.question.update({ where: { id: ans.questionId }, data: { acceptedSolutionId: null, status: 'OPEN' } }),
        );
      }

      await this.prisma.$transaction(ops);
      return { message: 'Answer deleted' };
    }

    async vote(answerId: number, voterUserId: number, dto: VoteDto) {
      // Ensure answer exists
      const ans = await this.prisma.answer.findUnique({ where: { id: answerId } });
      if (!ans) throw new NotFoundException('Answer not found');

      const existing = await this.prisma.vote.findUnique({
        where: { answerId_userId: { answerId, userId: voterUserId } },
      });

      if (!existing) {
        // New vote
        await this.prisma.$transaction([
          this.prisma.vote.create({
            data: { answerId, userId: voterUserId, voteType: dto.voteType },
          }),
          this.adjustCounts(answerId, null, dto.voteType),
        ]);
        return { message: 'Vote recorded' };
      }

      if (existing.voteType === dto.voteType) {
        // Idempotent; no change
        return { message: 'Vote unchanged' };
      }

      // Switch vote
      await this.prisma.$transaction([
        this.prisma.vote.update({
          where: { answerId_userId: { answerId, userId: voterUserId } },
          data: { voteType: dto.voteType },
        }),
        this.adjustCounts(answerId, existing.voteType, dto.voteType),
      ]);
      return { message: 'Vote updated' };
    }

    async unvote(answerId: number, voterUserId: number) {
      const existing = await this.prisma.vote.findUnique({
        where: { answerId_userId: { answerId, userId: voterUserId } },
      });
      if (!existing) {
        return { message: 'No vote to remove' };
      }

      await this.prisma.$transaction([
        this.prisma.vote.delete({ where: { answerId_userId: { answerId, userId: voterUserId } } }),
        this.adjustCounts(answerId, existing.voteType, null),
      ]);
      return { message: 'Vote removed' };
    }

    private adjustCounts(answerId: number, from: VoteType | null, to: VoteType | null) {
      const data: Prisma.AnswerUpdateInput = {};
      if (from === 'UPVOTE') data.upvotesCount = { decrement: 1 } as any;
      if (from === 'DOWNVOTE') data.downvotesCount = { decrement: 1 } as any;
      if (to === 'UPVOTE') data.upvotesCount = { increment: 1 } as any;
      if (to === 'DOWNVOTE') data.downvotesCount = { increment: 1 } as any;
      return this.prisma.answer.update({ where: { id: answerId }, data });
    }
  }

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AnswerService } from './answer.service';
import { CreateAnswerDto, CreateReplyDto, ListAnswersDto, UpdateAnswerDto, VoteDto } from './dto/answer.dto';
import { JwtAuthGuard } from 'src/auth/guard/jwt.guard';
import { RolesGuard } from 'src/auth/guard/roles.guard';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { UserType } from '@prisma/client';

@Controller('answers')
export class AnswerController {
  constructor(private readonly answerService: AnswerService) {}

  // Create an answer (authenticated user)
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateAnswerDto, @Req() req: any) {
    const userId = Number(req.user.id);
    return this.answerService.create(userId, dto);
  }

  // Get single answer
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.answerService.findOne(id);
  }

  // List answers (optionally by questionId)
  @Get()
  findAll(
    @Query('questionId') questionId?: string,
    @Query('parentAnswerId') parentAnswerId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
  ) {
    const dto: ListAnswersDto = {
      questionId: questionId ? parseInt(questionId) : undefined,
      parentAnswerId: parentAnswerId ? parseInt(parentAnswerId) : undefined,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
      cursor: cursor ? parseInt(cursor) : undefined,
    };
    return this.answerService.findAll(dto);
  }

  // Create a reply to an answer (authenticated user)
  @Post(':id/replies')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  reply(
    @Param('id', ParseIntPipe) parentAnswerId: number,
    @Body() body: Omit<CreateReplyDto, 'parentAnswerId'>,
    @Req() req: any,
  ) {
    const userId = Number(req.user.id);
    const dto: CreateReplyDto = { parentAnswerId, content: body.content, codeSnippet: body.codeSnippet };
    return this.answerService.reply(userId, dto);
  }

  // List replies for a given answer
  @Get(':id/replies')
  findReplies(
    @Param('id', ParseIntPipe) parentAnswerId: number,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
  ) {
    const dto: ListAnswersDto = {
      parentAnswerId,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
      cursor: cursor ? parseInt(cursor) : undefined,
    };
    return this.answerService.findAll(dto);
  }

  // Update answer (owner or admin)
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAnswerDto,
    @Req() req: any,
  ) {
    return this.answerService.update(id, dto, Number(req.user.id), req.user.userType);
  }

  // Delete answer (owner or admin)
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.answerService.remove(id, Number(req.user.id), req.user.userType);
  }

  // Vote on an answer (any authenticated user)s
  @Post(':id/vote')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  vote(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: VoteDto,
    @Req() req: any,
  ) {
    return this.answerService.vote(id, Number(req.user.id), dto);
  }

  // Remove vote (unvote)
  @Delete(':id/vote')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  unvote(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: any,
  ) {
    return this.answerService.unvote(id, Number(req.user.id));
  }
}

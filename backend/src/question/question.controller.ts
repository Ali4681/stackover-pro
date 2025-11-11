import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Req, UseGuards, Query, Patch, Delete } from '@nestjs/common';
import { QuestionService } from './question.service';
import { CreateQuestionDto, ListQuestionsDto, UpdateQuestionDto } from './dto/question.dto';
import { JwtAuthGuard } from 'src/auth/guard/jwt.guard';
import { RolesGuard } from 'src/auth/guard/roles.guard';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { UserType } from '@prisma/client';
import { QUESTION_TAG_CATEGORIES } from 'src/constants/question-tags';

@Controller('questions')
export class QuestionController {
  constructor(private readonly questionService: QuestionService) {}

  // Expose static tag categories for question creation UI
  @Get('tags')
  getTagCategories() {
    return { categories: QUESTION_TAG_CATEGORIES };
  }

  // Create a question (authenticated user)
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateQuestionDto, @Req() req: any) {
    const userId = Number(req.user.id);
    return this.questionService.create(userId, dto);
  }

  // Get question with answers and accepted solution
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.questionService.findOne(id);
  }

  // List questions
  @Get()
  findAll(
    @Query('status') status?: any,
    @Query('difficultyLevel') difficultyLevel?: any,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('cursor') cursor?: string,
    @Query('includeAnswers') includeAnswers?: string,
  ) {
    const dto: ListQuestionsDto = {
      status,
      difficultyLevel,
      search,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
      cursor: cursor ? parseInt(cursor) : undefined,
      includeAnswers: includeAnswers ? ['true', '1', 'yes'].includes(includeAnswers.toLowerCase()) : false,
    } as any;
    return this.questionService.findAll(dto);
  }

  // Accept an answer for this question (only owner)
  @Post(':id/accept/:answerId')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  accept(
    @Param('id', ParseIntPipe) id: number,
    @Param('answerId', ParseIntPipe) answerId: number,
    @Req() req: any,
  ) {
    const userId = Number(req.user.id);
    return this.questionService.acceptAnswer(id, answerId, userId);
  }

  // Update question (owner or admin)
  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateQuestionDto,
    @Req() req: any,
  ) {
    return this.questionService.update(id, dto, Number(req.user.id), req.user.userType);
  }

  // Delete question (owner or admin)
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT, UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    return this.questionService.remove(id, Number(req.user.id), req.user.userType);
  }
}

// src/expert/expert.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
  Req,
} from '@nestjs/common';

import {
  DocumentType,
  ExpertStatus,
  VerificationStatus,
  UserType,
} from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import {
  AddExpertTagDto,
  CreateExpertDto,
  ExpertFilterDto,
  UpdateExpertDto,
} from './dto/expert.dto';
import { SubmitExpertRequestDto } from './dto/submit-request.dto';
import { ExpertService } from './expert.service';
import { FilesInterceptor } from '@nestjs/platform-express';
import { customStorage } from 'src/multer/file-storage.config';
import { UploadDocumentsDto } from './dto/document-upload.dto';
import {
  ApproveVerificationDto,
  ListVerificationDto,
  RejectVerificationDto,
} from './dto/verification.dto';
import { JwtAuthGuard } from 'src/auth/guard/jwt.guard';
import { RolesGuard } from 'src/auth/guard/roles.guard';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { SPECIALTY_CATEGORIES } from 'src/constants/specialties';
import { QUESTION_TAG_CATEGORIES } from 'src/constants/question-tags';

@Controller('experts')
export class ExpertController {
  constructor(private readonly expertService: ExpertService) {}

  // Get list of supported specialties for signup
  @Get('specialties')
  getSpecialties() {
    return { categories: SPECIALTY_CATEGORIES };
  }

  // Get list of available tags (same as question tags)
  @Get('tags')
  getAvailableTags() {
    return { categories: QUESTION_TAG_CATEGORIES };
  }

  // Create new expert profile
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  @HttpCode(HttpStatus.CREATED)
  create(@Body() createExpertDto: CreateExpertDto) {
    return this.expertService.create(createExpertDto);
  }

  // Authenticated user: submit a request to become an expert
  // Uses the authenticated user's id; only regular users can submit
  @Post('request')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT)
  @UseInterceptors(FilesInterceptor('files', 10, { storage: customStorage }))
  @HttpCode(HttpStatus.CREATED)
  async submitExpertRequest(
    @Body() body: SubmitExpertRequestDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: any,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one document is required');
    }

    const userId = Number(req.user.id);
    return this.expertService.submitOrResubmit(
      userId,
      body.primarySpecialty,
      body.verificationNotes,
      files,
      body.documentType as DocumentType | undefined,
      body.tagIds,
    );
  }

  // Ultra-short alias for submitting expert request: POST /experts/r
  @Post('r')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.REGULAR_USER, UserType.EXPERT)
  @UseInterceptors(FilesInterceptor('files', 10, { storage: customStorage }))
  @HttpCode(HttpStatus.CREATED)
  async submitExpertRequestShort(
    @Body() body: SubmitExpertRequestDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: any,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('At least one document is required');
    }

    const userId = Number(req.user.id);
    return this.expertService.submitOrResubmit(
      userId,
      body.primarySpecialty,
      body.verificationNotes,
      files,
      body.documentType as DocumentType | undefined,
      body.tagIds,
    );
  }

  // Upload expert documents (uses multer storage under /uploads)
  // Client should pass ?filename=experts/<id>/documents to nest files within that folder
  @Post(':id/documents')
  @UseInterceptors(FilesInterceptor('files', 10, { storage: customStorage }))
  @HttpCode(HttpStatus.CREATED)
  async uploadDocuments(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: UploadDocumentsDto,
  ) {
    return this.expertService.addDocuments(
      id,
      files,
      body.documentType as DocumentType | undefined,
    );
  }

  // Get all experts with filters
  @Get()
  findAll(
    @Query('status') status?: ExpertStatus,
    @Query('isActive') isActive?: string,
    @Query('minReliabilityScore') minReliabilityScore?: string,
    @Query('specialty') specialty?: string,
    @Query('tagId') tagId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const filters: ExpertFilterDto = {
      status,
      isActive: isActive ? isActive === 'true' : undefined,
      minReliabilityScore: minReliabilityScore
        ? parseFloat(minReliabilityScore)
        : undefined,
      specialty,
      tagId: tagId ? parseInt(tagId) : undefined,
      page: page ? parseInt(page) : 1,
      limit: limit ? parseInt(limit) : 10,
    };

    return this.expertService.findAll(filters);
  }

  // Admin: list verification requests
  @Get('admin/verification-requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  listVerificationRequests(@Query('status') status?: VerificationStatus) {
    return this.expertService.listVerificationRequests(status);
  }

  // Admin: approve verification request
  @Patch('admin/verification-requests/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  approveVerification(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveVerificationDto,
    @Req() req: any,
  ) {
    const adminId = Number(req.user.id);
    return this.expertService.approveVerificationRequest(
      id,
      adminId,
      dto.adminNotes,
    );
  }

  // Admin: approve (POST alias for easier clients)
  @Post('admin/verification-requests/:id/approve')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  approveVerificationPost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ApproveVerificationDto,
    @Req() req: any,
  ) {
    const adminId = Number(req.user.id);
    return this.expertService.approveVerificationRequest(
      id,
      adminId,
      dto.adminNotes,
    );
  }

  // Admin: reject verification request
  @Patch('admin/verification-requests/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  rejectVerification(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectVerificationDto,
    @Req() req: any,
  ) {
    const adminId = Number(req.user.id);
    return this.expertService.rejectVerificationRequest(
      id,
      adminId,
      dto.rejectionReason,
      dto.adminNotes,
    );
  }

  // Admin: reject (POST alias for easier clients)
  @Post('admin/verification-requests/:id/reject')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  rejectVerificationPost(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RejectVerificationDto,
    @Req() req: any,
  ) {
    const adminId = Number(req.user.id);
    return this.expertService.rejectVerificationRequest(
      id,
      adminId,
      dto.rejectionReason,
      dto.adminNotes,
    );
  }

  // Get expert by ID
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.expertService.findOne(id);
  }

  // Get expert by user ID
  @Get('user/:userId')
  findByUserId(@Param('userId', ParseIntPipe) userId: number) {
    return this.expertService.findByUserId(userId);
  }

  // Get expert statistics
  @Get(':id/statistics')
  getStatistics(@Param('id', ParseIntPipe) id: number) {
    return this.expertService.getStatistics(id);
  }

  // Update expert profile
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateExpertDto: UpdateExpertDto,
  ) {
    return this.expertService.update(id, updateExpertDto);
  }

  // Add tag to expert
  @Post(':id/tags')
  @HttpCode(HttpStatus.CREATED)
  addTag(
    @Param('id', ParseIntPipe) id: number,
    @Body() addTagDto: AddExpertTagDto,
  ) {
    return this.expertService.addTag(id, addTagDto);
  }

  // Remove tag from expert
  @Delete(':id/tags/:tagId')
  @HttpCode(HttpStatus.OK)
  removeTag(
    @Param('id', ParseIntPipe) id: number,
    @Param('tagId', ParseIntPipe) tagId: number,
  ) {
    return this.expertService.removeTag(id, tagId);
  }

  // Update expert metrics
  @Post(':id/update-metrics')
  @HttpCode(HttpStatus.OK)
  updateMetrics(@Param('id', ParseIntPipe) id: number) {
    return this.expertService.updateMetrics(id);
  }

  // Delete expert profile
  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.expertService.remove(id);
  }

  // Admin alias: DELETE /experts/admin/:id
  @Delete('admin/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserType.ADMIN)
  @HttpCode(HttpStatus.OK)
  adminRemove(@Param('id', ParseIntPipe) id: number) {
    return this.expertService.remove(id);
  }
}

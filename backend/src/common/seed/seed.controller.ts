import { Controller, Post, Delete, UseGuards } from '@nestjs/common';
import { SeedService } from './seed.service';
import { JwtAuthGuard } from 'src/auth/guard/jwt.guard';
import { RolesGuard } from 'src/auth/guard/roles.guard';
import { Roles } from 'src/auth/decorator/roles.decorator';
import { UserType } from '@prisma/client';

@Controller('seed')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserType.ADMIN)
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  // ✅ Create admin user only
  @Post('admin')
  async seedAdmin() {
    await this.seedService.seedAll();
    return { message: 'Admin user created or already exists ✅' };
  }

  // ⚠️ Clear full database
  @Delete('clear')
  async clearDatabase() {
    await this.seedService.clearDatabase();
    return { message: 'Database cleared successfully ⚠️' };
  }

  // 🔄 Clear DB then seed admin
  @Post('reset')
  async resetDatabase() {
    await this.seedService.clearDatabase();
    await this.seedService.seedAll();
    return { message: 'Database reset and admin recreated ✅' };
  }
}

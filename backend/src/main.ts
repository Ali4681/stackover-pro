import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import * as path from 'path';
import { SeedService } from './common/seed/seed.service';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });

  // ✅ Enable CORS
  app.enableCors({
    origin: '*',
    methods: ['GET', 'POST', 'DELETE', 'PATCH', 'PUT'],
  });

  // ✅ Global validation pipe
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // ✅ Serve static files from /uploads
  const uploadsPath = join(process.cwd(), 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  // ✅ Run database seed BEFORE starting the server
  const seedService = app.get(SeedService);

  console.log('\n🌱 Starting database seed...');
  try {
    await seedService.seedAll(); // your seeding logic
    console.log('✅ Database seed completed successfully!\n');
  } catch (error) {
    console.error('❌ Database seed failed:', error.message);
  }

  // ✅ Start server AFTER seeding is done
  const PORT = process.env.PORT || 8000;
  await app.listen(PORT);
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📂 Static files available at http://localhost:${PORT}/uploads`);
}

bootstrap();

import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ExpertModule } from './expert/expert.module';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { SeedModule } from './common/seed/seed.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FirebaseModule } from './firebase/firebase.module';
import { MulterModule } from './multer/documentManager.module';
import { QuestionModule } from './question/question.module';
import { AnswerModule } from './answer/answer.module';

@Module({
  imports: [
    ExpertModule,
    AuthModule,
    UserModule,
    SeedModule,
    NotificationsModule,
    FirebaseModule, // Add this
    MulterModule, QuestionModule, AnswerModule, // expose /files upload endpoints
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

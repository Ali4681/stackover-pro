import { Module } from '@nestjs/common';
import { PushService } from './push.service';
import { FirebaseModule } from 'src/firebase/firebase.module';
import { PushController } from './push.controller';

@Module({
  controllers: [PushController],

  imports: [FirebaseModule],
  providers: [PushService],
  exports: [PushService],
})
export class PushModule {}

-- Add NotificationType enum and make questionId optional for generic notifications

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('NEW_QUESTION', 'EXPERT_APPROVED', 'EXPERT_REJECTED');

-- AlterTable
ALTER TABLE "notifications"
ADD COLUMN     "type" "NotificationType" NOT NULL DEFAULT 'NEW_QUESTION';

-- Make questionId nullable to support system notifications
ALTER TABLE "notifications" ALTER COLUMN "questionId" DROP NOT NULL;


-- AlterTable
ALTER TABLE "answers" ADD COLUMN     "parentAnswerId" INTEGER;

-- CreateIndex
CREATE INDEX "answers_parentAnswerId_idx" ON "answers"("parentAnswerId");

-- AddForeignKey
ALTER TABLE "answers" ADD CONSTRAINT "answers_parentAnswerId_fkey" FOREIGN KEY ("parentAnswerId") REFERENCES "answers"("id") ON DELETE CASCADE ON UPDATE CASCADE;

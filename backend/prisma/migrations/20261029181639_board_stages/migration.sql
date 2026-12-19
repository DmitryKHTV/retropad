-- CreateEnum
CREATE TYPE "BoardStage" AS ENUM ('PREPARE', 'DATA_COLLECTING', 'VOTING', 'FINISH');

-- AlterTable
ALTER TABLE "Board" ADD COLUMN     "currentStage" "BoardStage" NOT NULL DEFAULT 'PREPARE';

/*
  Warnings:

  - You are about to drop the column `creatorId` on the `room` table. All the data in the column will be lost.
  - You are about to drop the column `joinedAt` on the `roommember` table. All the data in the column will be lost.
  - You are about to drop the column `role` on the `roommember` table. All the data in the column will be lost.
  - You are about to drop the column `createdBy` on the `task` table. All the data in the column will be lost.
  - Added the required column `expiresAt` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `ownerId` to the `Room` table without a default value. This is not possible if the table is not empty.
  - Added the required column `userId` to the `Task` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `room` DROP FOREIGN KEY `Room_creatorId_fkey`;

-- DropForeignKey
ALTER TABLE `roommember` DROP FOREIGN KEY `RoomMember_roomId_fkey`;

-- DropForeignKey
ALTER TABLE `task` DROP FOREIGN KEY `Task_createdBy_fkey`;

-- DropForeignKey
ALTER TABLE `task` DROP FOREIGN KEY `Task_roomId_fkey`;

-- DropIndex
DROP INDEX `Room_creatorId_fkey` ON `room`;

-- DropIndex
DROP INDEX `Task_createdBy_fkey` ON `task`;

-- DropIndex
DROP INDEX `Task_roomId_fkey` ON `task`;

-- AlterTable
ALTER TABLE `room` DROP COLUMN `creatorId`,
    ADD COLUMN `expiresAt` DATETIME(3) NOT NULL,
    ADD COLUMN `ownerId` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `roommember` DROP COLUMN `joinedAt`,
    DROP COLUMN `role`,
    ADD COLUMN `lastSeenAt` DATETIME(3) NULL,
    ADD COLUMN `presentSince` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `removedAt` DATETIME(3) NULL;

-- AlterTable
ALTER TABLE `task` DROP COLUMN `createdBy`,
    ADD COLUMN `userId` INTEGER NOT NULL;

-- CreateIndex
CREATE INDEX `Room_expiresAt_idx` ON `Room`(`expiresAt`);

-- AddForeignKey
ALTER TABLE `Room` ADD CONSTRAINT `Room_ownerId_fkey` FOREIGN KEY (`ownerId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RoomMember` ADD CONSTRAINT `RoomMember_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `Room`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Task` ADD CONSTRAINT `Task_roomId_fkey` FOREIGN KEY (`roomId`) REFERENCES `Room`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Task` ADD CONSTRAINT `Task_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

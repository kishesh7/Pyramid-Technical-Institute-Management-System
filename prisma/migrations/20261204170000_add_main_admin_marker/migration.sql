ALTER TABLE `User`
  ADD COLUMN `mainAdminSlot` INTEGER NULL;

CREATE UNIQUE INDEX `User_mainAdminSlot_key`
  ON `User`(`mainAdminSlot`);

import "dotenv/config";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { prisma } from "../src/lib/prisma";

async function main() {
  const rl = createInterface({ input: stdin, output: stdout });

  try {
    const email = (await rl.question("Existing account email: "))
      .trim()
      .toLowerCase();

    const account = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        status: true,
        mainAdminSlot: true,
        roles: { select: { role: { select: { name: true } } } },
      },
    });

    if (
      !account ||
      account.status !== "ACTIVE" ||
      account.roles.length !== 1 ||
      account.roles[0].role.name.toUpperCase() !== "ADMIN"
    ) {
      throw new Error(
        "Choose an existing active ADMIN account with exactly one assigned role.",
      );
    }

    const existingMainAdmin = await prisma.user.findFirst({
      where: { mainAdminSlot: 1 },
      select: { id: true, email: true },
    });

    if (existingMainAdmin && existingMainAdmin.id !== account.id) {
      throw new Error("A Main Admin is already configured.");
    }

    if (existingMainAdmin?.id === account.id) {
      console.log("This account is already the Main Admin.");
      return;
    }

    const confirmation = await rl.question(
      `Type SET MAIN ADMIN to designate ${account.email}: `,
    );

    if (confirmation !== "SET MAIN ADMIN") {
      throw new Error("Main Admin setup was not confirmed.");
    }

    await prisma.user.update({
      where: { id: account.id },
      data: { mainAdminSlot: 1 },
    });

    console.log("Main Admin configured successfully.");
  } finally {
    rl.close();
  }
}

main()
  .catch((error) => {
    console.error("Main Admin setup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

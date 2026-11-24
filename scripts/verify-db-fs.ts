import { PrismaClient } from "../backend/node_modules/@prisma/client";
import * as fs from "fs";
import * as path from "path";

const prisma = new PrismaClient();

async function main() {
  console.log("=== POSTGRESQL & FILESYSTEM VERIFICATION ===");
  const atts = await prisma.crmAttachment.findMany({
    where: { entityId: "cmwm9qsr6000fvyro0nmply2q" },
    orderBy: { createdAt: "desc" },
  });
  console.log("Total attachments for contact:", atts.length);

  for (const a of atts) {
    let onDisk = false;
    let sizeOnDisk = 0;
    if (a.storageKey) {
      const fullPath = path.resolve("backend/storage", a.storageKey);
      onDisk = fs.existsSync(fullPath);
      if (onDisk) sizeOnDisk = fs.statSync(fullPath).size;
    }
    console.log({
      id: a.id,
      fileName: a.fileName,
      storageKey: a.storageKey,
      fileUrl: a.fileUrl,
      sizeBytes: a.sizeBytes,
      deletedAt: a.deletedAt,
      fileExistsOnDisk: onDisk,
      sizeOnDisk: sizeOnDisk,
    });
  }

  await prisma.$disconnect();
}

main().catch(console.error);

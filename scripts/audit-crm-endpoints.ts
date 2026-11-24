import * as fs from "fs";
import * as path from "path";

const crmDir = path.resolve("backend/src/crm");
const controllerFiles = fs.readdirSync(crmDir).filter((f) => f.endsWith(".controller.ts"));

console.log("===============================================================================");
console.log("            D-ARROW CRM: ENDPOINTS & SECURITY GUARDS AUDIT                     ");
console.log("===============================================================================\n");

interface RouteInfo {
  method: string;
  path: string;
  handler: string;
  hasCompanyId: boolean;
  guards: string[];
}

for (const file of controllerFiles) {
  const filePath = path.join(crmDir, file);
  const code = fs.readFileSync(filePath, "utf-8");

  console.log(`\n--- CONTROLLER: ${file} ---`);
  const lines = code.split("\n");
  
  // Class level guards
  const classGuardMatch = code.match(/@UseGuards\(([^)]+)\)\s*export class (\w+)/);
  const classGuards = classGuardMatch ? classGuardMatch[1].replace(/\s+/g, "") : "NONE";
  console.log(`Class Guard: ${classGuards}`);

  // Scan methods
  const methodRegex = /@(Get|Post|Put|Patch|Delete)\(([^)]*)\)[\s\S]*?(async\s+)?(\w+)\s*\(([^)]*)\)/g;
  let match;
  while ((match = methodRegex.exec(code)) !== null) {
    const httpMethod = match[1];
    const routePath = match[2].replace(/["']/g, "") || "/";
    const handlerName = match[4];
    const params = match[5];

    const hasCompanyParam = params.includes("companyId") || params.includes("user");
    console.log(`  [${httpMethod.toUpperCase()}] ${routePath} -> ${handlerName}() | Has Company/User Context: ${hasCompanyParam}`);
  }
}

console.log("\n===============================================================================");
console.log("   CONTROLLER AUDIT FINISHED");
console.log("===============================================================================");

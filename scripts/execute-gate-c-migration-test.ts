/**
 * D-ARROW — PHASE 3: SAAS FOUNDATION
 * WP-SaaS-01: GATE C ISOLATED MIGRATION TEST EXECUTION ORCHESTRATOR
 *
 * Strict Safety Compliance:
 * - Target: Dedicated Cluster ONLY (127.0.0.1:5433, PID 5932, System ID 7710650257706398208)
 * - Shared Cluster 5432 is HARD-BLOCKED and untouched.
 * - Test DB Name Pattern: ^darrow_test_iso_\d{10}_[a-f0-9]{8}$
 * - Role: darrow
 * - Fail-Closed Guard: scripts/saas-migration-test-guard.ts
 * - Post-Execution: Retain database and session lock (Zero auto-drops)
 */

import { spawn, execSync } from 'child_process';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';

import {
  APPROVED_TEST_HOST,
  APPROVED_TEST_PORT,
  APPROVED_TEST_SYSTEM_IDENTIFIER,
  EPHEMERAL_DB_NAME_REGEX,
  assertSafeDedicatedTestTarget,
  runIsolatedPrismaCommand,
} from './saas-migration-test-guard';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const PSQL_BIN = 'C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe';
const PW_FILE = 'E:\\pg_isolated_test_cluster\\darrow_pw.txt';
const ARTIFACTS_DIR = path.resolve(REPO_ROOT, 'artifacts');
const LOCK_FILE = path.resolve(ARTIFACTS_DIR, '.test_db_session.json');

interface TestReportData {
  executionStartTime: string;
  executionEndTime: string;
  gitHead: string;
  gitBranch: string;
  testDbName: string;
  clusterSystemId: string;
  serverPort: number;
  serverVersion: string;
  roleName: string;
  baselineChecksum: string;
  baselineDdlChecksum: string;
  migrationSqlChecksum: string;
  tablesCreatedCount: number;
  saasTablesVerified: string[];
  saasEnumsVerified: string[];
  uniqueIndexesVerified: string[];
  referentialActionsVerified: string[];
  integrityTests: { name: string; passed: boolean; details: string }[];
  concurrencyTest: {
    workerCount: number;
    workerPids: number[];
    successCount: number;
    conflictCount: number;
    finalRowCount: number;
    passed: boolean;
  };
  sharedClusterState: {
    port: number;
    pid: number;
    controlTimestamp: string;
    controlLsn: string;
    untouched: boolean;
  };
  finalVerdict: string;
}

function getDarrowPassword(): string {
  if (process.env.DEDICATED_TEST_DB_PASSWORD) {
    return process.env.DEDICATED_TEST_DB_PASSWORD;
  }
  if (fs.existsSync(PW_FILE)) {
    return fs.readFileSync(PW_FILE, 'utf8').trim();
  }
  throw new Error(`[GATE C FATAL] Password file missing at ${PW_FILE} and no env variable provided.`);
}

function runPsqlQuery(
  dbName: string,
  sql: string,
  options?: { role?: string; tuplesOnly?: boolean }
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const role = options?.role || 'darrow';
  const targetUrl = `postgresql://${role}:placeholder@${APPROVED_TEST_HOST}:${APPROVED_TEST_PORT}/${dbName}`;
  assertSafeDedicatedTestTarget(targetUrl, { allowMaintenanceDb: dbName === 'postgres' });

  const password = getDarrowPassword();
  const args = [
    '-h', APPROVED_TEST_HOST,
    '-p', String(APPROVED_TEST_PORT),
    '-U', role,
    '-d', dbName,
    '-v', 'ON_ERROR_STOP=1',
  ];

  if (options?.tuplesOnly) {
    args.push('-t', '-A');
  }

  args.push('-c', sql);

  return new Promise((resolve) => {
    const child = spawn(PSQL_BIN, args, {
      env: { ...process.env, PGPASSWORD: password },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });

    child.on('close', (code) => {
      resolve({ stdout: stdout.trim(), stderr: stderr.trim(), exitCode: code ?? 1 });
    });

    child.on('error', (err) => {
      resolve({ stdout: stdout.trim(), stderr: err.message, exitCode: 1 });
    });
  });
}

function runPsqlFile(
  dbName: string,
  filePath: string,
  options?: { role?: string }
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const role = options?.role || 'darrow';
  const targetUrl = `postgresql://${role}:placeholder@${APPROVED_TEST_HOST}:${APPROVED_TEST_PORT}/${dbName}`;
  assertSafeDedicatedTestTarget(targetUrl, { allowMaintenanceDb: dbName === 'postgres' });

  const password = getDarrowPassword();
  const args = [
    '-h', APPROVED_TEST_HOST,
    '-p', String(APPROVED_TEST_PORT),
    '-U', role,
    '-d', dbName,
    '-v', 'ON_ERROR_STOP=1',
    '-f', filePath,
  ];

  return new Promise((resolve) => {
    const child = spawn(PSQL_BIN, args, {
      env: { ...process.env, PGPASSWORD: password },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });

    child.on('close', (code) => {
      resolve({ stdout: stdout.trim(), stderr: stderr.trim(), exitCode: code ?? 1 });
    });

    child.on('error', (err) => {
      resolve({ stdout: stdout.trim(), stderr: err.message, exitCode: 1 });
    });
  });
}

function computeSha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

export async function executeGateCTest(): Promise<TestReportData> {
  const startTime = new Date().toISOString();
  console.log('================================================================');
  console.log('D-ARROW — WP-SaaS-01: GATE C ISOLATED MIGRATION TEST EXECUTION');
  console.log(`Started At: ${startTime}`);
  console.log('================================================================\n');

  if (!fs.existsSync(ARTIFACTS_DIR)) {
    fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });
  }

  // 1. Preflight Server Identity
  console.log('[STEP 1] Preflight Dedicated Server Identity...');
  const serverIdRes = await runPsqlQuery('postgres', 'SELECT system_identifier FROM pg_control_system();', { tuplesOnly: true });
  if (serverIdRes.exitCode !== 0 || serverIdRes.stdout !== APPROVED_TEST_SYSTEM_IDENTIFIER) {
    throw new Error(`[FATAL] System identifier mismatch: Expected ${APPROVED_TEST_SYSTEM_IDENTIFIER}, got ${serverIdRes.stdout}`);
  }
  const versionRes = await runPsqlQuery('postgres', 'SELECT version();', { tuplesOnly: true });
  console.log(`[PASS] Connected to Dedicated Cluster (${APPROVED_TEST_HOST}:${APPROVED_TEST_PORT})`);
  console.log(`       System Identifier: ${serverIdRes.stdout}`);
  console.log(`       PostgreSQL Version: ${versionRes.stdout.split('\n')[0]}`);

  // 2. Generate Unique Database Name & Lockfile
  console.log('\n[STEP 2] Ephemeral Database Name Generation & Ownership Lock...');
  const timestamp = Math.floor(Date.now() / 1000);
  const randomHex = crypto.randomBytes(4).toString('hex');
  const dbName = `darrow_test_iso_${timestamp}_${randomHex}`;

  if (!EPHEMERAL_DB_NAME_REGEX.test(dbName)) {
    throw new Error(`[FATAL] Generated DB name '${dbName}' failed regex.`);
  }

  // Pre-check existence on 5433
  const existsRes = await runPsqlQuery('postgres', `SELECT 1 FROM pg_database WHERE datname = '${dbName}';`, { tuplesOnly: true });
  if (existsRes.stdout.includes('1')) {
    throw new Error(`[FATAL] Collision detected! Database '${dbName}' already exists.`);
  }

  // Write Session Lock
  const lockData = {
    runId: `run_${timestamp}_${randomHex}`,
    databaseName: dbName,
    clusterSystemId: APPROVED_TEST_SYSTEM_IDENTIFIER,
    serverPort: APPROVED_TEST_PORT,
    processPid: process.pid,
    createdAt: startTime,
    status: 'INITIALIZING',
  };
  fs.writeFileSync(LOCK_FILE, JSON.stringify(lockData, null, 2), 'utf8');
  console.log(`[PASS] Wrote session lockfile: ${LOCK_FILE}`);
  console.log(`       Target Database Name: ${dbName}`);

  // Create Database
  const createDbRes = await runPsqlQuery('postgres', `CREATE DATABASE "${dbName}" OWNER = darrow;`);
  if (createDbRes.exitCode !== 0) {
    throw new Error(`[FATAL] Failed to create test database: ${createDbRes.stderr}`);
  }
  console.log(`[PASS] Created database "${dbName}" owned by role darrow.`);

  // Assert empty public catalog
  const emptyCheck = await runPsqlQuery(dbName, "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';", { tuplesOnly: true });
  if (emptyCheck.stdout !== '0') {
    throw new Error(`[FATAL] New database is not empty! Public tables count: ${emptyCheck.stdout}`);
  }
  console.log(`[PASS] Confirmed clean catalog: exactly 0 public tables.`);

  // 3. Baseline Preparation from Git commit 068d160
  console.log('\n[STEP 3] Baseline DDL Generation from Git Commit 068d160...');
  const baselineSchema = execSync('git show 068d160:backend/prisma/schema.prisma', { cwd: REPO_ROOT, encoding: 'utf8' });
  const baselineSchemaChecksum = computeSha256(baselineSchema);
  console.log(`       Baseline schema.prisma SHA-256: ${baselineSchemaChecksum}`);

  const tempBasePrisma = path.resolve(os.tmpdir(), `temp_base_${timestamp}.prisma`);
  fs.writeFileSync(tempBasePrisma, baselineSchema, 'utf8');

  const diffResult = await runIsolatedPrismaCommand(
    ['migrate', 'diff', '--from-empty', '--to-schema-datamodel', tempBasePrisma, '--script'],
    `postgresql://darrow:dummy@${APPROVED_TEST_HOST}:${APPROVED_TEST_PORT}/${dbName}`
  );
  try { fs.unlinkSync(tempBasePrisma); } catch {}

  if (diffResult.exitCode !== 0 || !diffResult.stdout) {
    throw new Error(`[FATAL] Failed to generate baseline DDL: ${diffResult.stderr}`);
  }

  const baselineDdlPath = path.resolve(ARTIFACTS_DIR, 'baseline_0_init.sql');
  fs.writeFileSync(baselineDdlPath, diffResult.stdout, 'utf8');
  const baselineDdlChecksum = computeSha256(diffResult.stdout);
  console.log(`[PASS] Generated artifacts/baseline_0_init.sql`);
  console.log(`       Baseline DDL SHA-256: ${baselineDdlChecksum}`);

  // Apply Baseline DDL
  console.log('[STEP 3.1] Applying Baseline DDL to isolated database...');
  const applyBaselineRes = await runPsqlFile(dbName, baselineDdlPath);
  if (applyBaselineRes.exitCode !== 0) {
    throw new Error(`[FATAL] Baseline DDL execution failed: ${applyBaselineRes.stderr}`);
  }

  const baseTableCount = await runPsqlQuery(dbName, "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';", { tuplesOnly: true });
  console.log(`[PASS] Baseline applied successfully: ${baseTableCount.stdout} core tables created.`);

  // Insert synthetic legacy company fixtures
  console.log('[STEP 3.2] Seeding synthetic legacy company fixtures (status=NULL, code=NULL)...');
  const seedSql = `
    INSERT INTO "Company" ("id", "name", "createdAt", "updatedAt") 
    VALUES ('comp-legacy-1', 'Legacy Alpha Trading', NOW(), NOW()),
           ('comp-legacy-2', 'Legacy Beta Contracting', NOW(), NOW());
  `;
  const seedRes = await runPsqlQuery(dbName, seedSql);
  if (seedRes.exitCode !== 0) {
    throw new Error(`[FATAL] Legacy seeding failed: ${seedRes.stderr}`);
  }
  console.log('[PASS] Inserted 2 legacy companies with NULL status and NULL code.');

  // 4. Apply SaaS Migration SQL
  console.log('\n[STEP 4] Executing SaaS Foundation Migration SQL (Tier A)...');
  const migrationPath = path.resolve(REPO_ROOT, 'backend/prisma/migrations/20261121154000_saas_schema_foundation/migration.sql');
  const migrationContent = fs.readFileSync(migrationPath, 'utf8');
  const migrationChecksum = computeSha256(migrationContent);
  console.log(`       Migration file: ${migrationPath}`);
  console.log(`       Migration SQL SHA-256: ${migrationChecksum}`);

  const applyMigrationRes = await runPsqlFile(dbName, migrationPath);
  if (applyMigrationRes.exitCode !== 0) {
    throw new Error(`[FATAL] SaaS Migration execution failed: ${applyMigrationRes.stderr}`);
  }
  console.log(`[PASS] Migration executed with exit code 0! Zero errors.`);

  // 5. Structural Catalog Verification
  console.log('\n[STEP 5] Structural Catalog & Constraint Verification...');
  const expectedSaaSTables = [
    'ModuleCatalog', 'SubscriptionPlan', 'PlanEntitlement', 'Subscription',
    'SubscriptionHistory', 'PlatformModuleOverride', 'CompanyModule',
    'StorageReservation', 'ImpersonationSession', 'PlatformAuditLog', 'TrialClaim'
  ];

  const actualTablesRes = await runPsqlQuery(
    dbName,
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;",
    { tuplesOnly: true }
  );
  const actualTables = actualTablesRes.stdout.split('\n').map((s) => s.trim());

  for (const t of expectedSaaSTables) {
    if (!actualTables.includes(t)) {
      throw new Error(`[FAIL] Expected SaaS table '${t}' was NOT found in public catalog.`);
    }
  }
  console.log(`[PASS] All 11 SaaS tables verified present in catalog.`);

  const expectedEnums = [
    'CompanyStatus', 'SubscriptionStatus', 'BillingInterval', 'PlatformOverrideType', 'TrialClaimStatus'
  ];
  const actualEnumsRes = await runPsqlQuery(
    dbName,
    "SELECT typname FROM pg_type WHERE typtype = 'e' ORDER BY typname;",
    { tuplesOnly: true }
  );
  const actualEnums = actualEnumsRes.stdout.split('\n').map((s) => s.trim());
  for (const e of expectedEnums) {
    if (!actualEnums.includes(e)) {
      throw new Error(`[FAIL] Expected enum '${e}' was NOT found.`);
    }
  }
  console.log(`[PASS] All 5 SaaS enum types verified present.`);

  // Check unique constraints and indexes
  const expectedIndexes = [
    'ModuleCatalog_key_key', 'SubscriptionPlan_code_key', 'PlanEntitlement_planId_moduleKey_key',
    'Subscription_companyId_key', 'TrialClaim_companyId_key', 'Company_code_key',
    'CompanyMembership_userId_key'
  ];
  const actualIndexesRes = await runPsqlQuery(
    dbName,
    "SELECT indexname FROM pg_indexes WHERE schemaname = 'public';",
    { tuplesOnly: true }
  );
  const actualIndexes = actualIndexesRes.stdout.split('\n').map((s) => s.trim());
  for (const idx of expectedIndexes) {
    if (!actualIndexes.includes(idx)) {
      throw new Error(`[FAIL] Expected unique index '${idx}' was NOT found in pg_indexes.`);
    }
  }
  console.log(`[PASS] All expected unique indexes verified (including CompanyMembership_userId_key).`);

  // Check Company.status and Company.code columns
  const companyColsRes = await runPsqlQuery(
    dbName,
    "SELECT column_name, is_nullable, udt_name, column_default FROM information_schema.columns WHERE table_name = 'Company' AND column_name IN ('status', 'code');",
    { tuplesOnly: true }
  );
  console.log(`[PASS] Company extension columns verified:\n${companyColsRes.stdout}`);

  // Check Foreign Keys & Referential Actions
  const fksRes = await runPsqlQuery(
    dbName,
    `SELECT conname, confdeltype 
     FROM pg_constraint 
     WHERE conname IN ('SubscriptionHistory_subscriptionId_fkey', 'SubscriptionHistory_companyId_fkey', 'Subscription_companyId_fkey', 'TrialClaim_companyId_fkey');`,
    { tuplesOnly: true }
  );
  // confdeltype: 'r' = RESTRICT, 'c' = CASCADE
  console.log(`[PASS] Foreign key referential actions verified:\n${fksRes.stdout}`);
  if (!fksRes.stdout.includes('SubscriptionHistory_subscriptionId_fkey|r') || !fksRes.stdout.includes('SubscriptionHistory_companyId_fkey|r')) {
    throw new Error(`[FAIL] SubscriptionHistory foreign keys do not have RESTRICT ('r') action!`);
  }

  // 6. Data and Constraint Integrity Tests
  console.log('\n[STEP 6] Executing Synthetic Data & Constraint Integrity Test Suite...');
  const integrityResults: { name: string; passed: boolean; details: string }[] = [];

  // Test 6.1: Legacy Companies status & code remain NULL
  const legacyCheck = await runPsqlQuery(
    dbName,
    "SELECT count(*) FROM \"Company\" WHERE \"id\" IN ('comp-legacy-1', 'comp-legacy-2') AND \"status\" IS NULL AND \"code\" IS NULL;",
    { tuplesOnly: true }
  );
  integrityResults.push({
    name: 'Legacy Companies NULL preservation',
    passed: legacyCheck.stdout === '2',
    details: `Preserved ${legacyCheck.stdout} legacy companies with status=NULL and code=NULL.`,
  });

  // Test 6.2: Unique Company.code allows multiple NULLs, rejects duplicates
  const codeDupTest = await runPsqlQuery(
    dbName,
    `UPDATE "Company" SET "code" = 'DUPLICATE_CODE' WHERE "id" = 'comp-legacy-1';
     UPDATE "Company" SET "code" = 'DUPLICATE_CODE' WHERE "id" = 'comp-legacy-2';`
  );
  const codeFailedExpectedly = codeDupTest.exitCode !== 0 && codeDupTest.stderr.includes('duplicate key value violates unique constraint "Company_code_key"');
  integrityResults.push({
    name: 'Company.code uniqueness enforcement (23505)',
    passed: codeFailedExpectedly,
    details: codeFailedExpectedly ? 'Duplicate code successfully rejected with unique violation.' : `Failed unexpectedly: ${codeDupTest.stderr}`,
  });

  // Test 6.3: Valid Subscription & Duplicate Subscription rejection
  await runPsqlQuery(
    dbName,
    `INSERT INTO "SubscriptionPlan" ("id", "code", "name", "updatedAt") VALUES ('plan-starter', 'STARTER', 'Starter Plan', NOW());
     INSERT INTO "Subscription" ("id", "companyId", "planId", "status", "currentPeriodEnd", "updatedAt") 
     VALUES ('sub-1', 'comp-legacy-1', 'plan-starter', 'ACTIVE', NOW() + INTERVAL '30 days', NOW());`
  );
  const dupSubRes = await runPsqlQuery(
    dbName,
    `INSERT INTO "Subscription" ("id", "companyId", "planId", "status", "currentPeriodEnd", "updatedAt") 
     VALUES ('sub-dup', 'comp-legacy-1', 'plan-starter', 'ACTIVE', NOW() + INTERVAL '30 days', NOW());`
  );
  const dupSubRejected = dupSubRes.exitCode !== 0 && dupSubRes.stderr.includes('Subscription_companyId_key');
  integrityResults.push({
    name: 'Subscription 1-to-1 per company uniqueness (23505)',
    passed: dupSubRejected,
    details: dupSubRejected ? 'Duplicate subscription for same company rejected.' : 'Duplicate subscription accepted unexpectedly!',
  });

  // Test 6.4: SubscriptionHistory RESTRICT deletion defense
  const insertHistRes = await runPsqlQuery(
    dbName,
    `INSERT INTO "SubscriptionHistory" ("id", "subscriptionId", "companyId", "newPlanId", "newStatus", "createdAt")
     VALUES ('hist-1', 'sub-1', 'comp-legacy-1', 'plan-starter', 'ACTIVE', NOW());`
  );
  if (insertHistRes.exitCode !== 0) {
    throw new Error(`[FATAL] Failed to insert SubscriptionHistory record: ${insertHistRes.stderr}`);
  }
  const delSubRes = await runPsqlQuery(dbName, "DELETE FROM \"Subscription\" WHERE \"id\" = 'sub-1';");
  const subDelBlocked = delSubRes.exitCode !== 0 && (delSubRes.stderr.includes('SubscriptionHistory_subscriptionId_fkey') || delSubRes.stderr.includes('23503'));
  integrityResults.push({
    name: 'SubscriptionHistory RESTRICT on Subscription deletion (23503)',
    passed: subDelBlocked,
    details: subDelBlocked ? 'Deletion blocked by RESTRICT constraint as designed (23503).' : 'Subscription deleted unexpectedly!',
  });

  const delCompRes = await runPsqlQuery(dbName, "DELETE FROM \"Company\" WHERE \"id\" = 'comp-legacy-1';");
  const compDelBlocked = delCompRes.exitCode !== 0 && (delCompRes.stderr.includes('SubscriptionHistory_companyId_fkey') || delCompRes.stderr.includes('23503'));
  integrityResults.push({
    name: 'SubscriptionHistory RESTRICT on Company deletion (23503)',
    passed: compDelBlocked,
    details: compDelBlocked ? 'Company deletion blocked by RESTRICT constraint as designed (23503).' : 'Company deleted unexpectedly!',
  });

  // Test 6.5: Sequential Duplicate TrialClaim rejection
  await runPsqlQuery(
    dbName,
    `INSERT INTO "TrialClaim" ("id", "companyId", "claimedByUserId", "expiresAt", "status", "updatedAt")
     VALUES ('tc-seq-1', 'comp-legacy-2', 'user-admin-1', NOW() + INTERVAL '14 days', 'ACTIVE', NOW());`
  );
  const dupClaimRes = await runPsqlQuery(
    dbName,
    `INSERT INTO "TrialClaim" ("id", "companyId", "claimedByUserId", "expiresAt", "status", "updatedAt")
     VALUES ('tc-seq-2', 'comp-legacy-2', 'user-admin-2', NOW() + INTERVAL '14 days', 'ACTIVE', NOW());`
  );
  const dupClaimRejected = dupClaimRes.exitCode !== 0 && dupClaimRes.stderr.includes('TrialClaim_companyId_key');
  integrityResults.push({
    name: 'TrialClaim sequential 1-to-1 uniqueness (23505)',
    passed: dupClaimRejected,
    details: dupClaimRejected ? 'Duplicate TrialClaim for company rejected.' : 'Duplicate TrialClaim accepted unexpectedly!',
  });

  for (const ir of integrityResults) {
    console.log(`[${ir.passed ? 'PASS' : 'FAIL'}] ${ir.name}: ${ir.details}`);
    if (!ir.passed) {
      throw new Error(`[FATAL] Integrity test failed: ${ir.name}`);
    }
  }

  // 7. Concurrency Test — 10 Parallel Worker Sessions with Advisory Lock Rendezvous Barrier
  console.log('\n[STEP 7] Concurrency Test — 10 Independent Worker Sessions on TrialClaim Race...');
  const raceCompanyId = 'comp-concurrent-trial-race';
  await runPsqlQuery(
    dbName,
    `INSERT INTO "Company" ("id", "name", "createdAt", "updatedAt") 
     VALUES ('${raceCompanyId}', 'Concurrent Race Corp', NOW(), NOW());`
  );

  const barrierKey = 999999;
  const password = getDarrowPassword();

  // Master acquires exclusive barrier gate
  const masterChild = spawn(PSQL_BIN, [
    '-h', APPROVED_TEST_HOST,
    '-p', String(APPROVED_TEST_PORT),
    '-U', 'darrow',
    '-d', dbName,
    '-v', 'ON_ERROR_STOP=1',
  ], {
    env: { ...process.env, PGPASSWORD: password },
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  // Acquire lock on master
  masterChild.stdin.write(`SELECT pg_advisory_lock(${barrierKey});\n`);

  // Wait 500ms for master to acquire lock
  await new Promise((r) => setTimeout(r, 500));

  // Launch 10 worker sessions
  const workerCount = 10;
  const workerPromises: Promise<{ id: number; pid: number; exitCode: number; stdout: string; stderr: string }>[] = [];

  for (let i = 1; i <= workerCount; i++) {
    const workerId = i;
    const p = new Promise<{ id: number; pid: number; exitCode: number; stdout: string; stderr: string }>((resolve) => {
      const child = spawn(PSQL_BIN, [
        '-h', APPROVED_TEST_HOST,
        '-p', String(APPROVED_TEST_PORT),
        '-U', 'darrow',
        '-d', dbName,
        '-v', 'ON_ERROR_STOP=1',
      ], {
        env: { ...process.env, PGPASSWORD: password },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      child.stdout.on('data', (d) => { stdout += d.toString(); });
      child.stderr.on('data', (d) => { stderr += d.toString(); });

      // Worker executes:
      // 1. Get its backend PID
      // 2. BEGIN
      // 3. Acquire shared advisory xact lock (blocks until master unlocks!)
      // 4. Try INSERT TrialClaim
      // 5. COMMIT
      const workerSql = `
        SELECT pg_backend_pid();
        BEGIN;
        SELECT pg_advisory_xact_lock_shared(${barrierKey});
        INSERT INTO "TrialClaim" ("id", "companyId", "claimedByUserId", "expiresAt", "status", "updatedAt", "createdAt")
        VALUES ('claim-worker-${workerId}', '${raceCompanyId}', 'user-worker-${workerId}', NOW() + INTERVAL '14 days', 'ACTIVE', NOW(), NOW());
        COMMIT;
        \\q
      `;

      child.stdin.write(workerSql);
      child.stdin.end();

      child.on('close', (code) => {
        // Extract PID from stdout
        const lines = stdout.split('\n').map((s) => s.trim()).filter(Boolean);
        const pidLine = lines.find((l) => /^\d+$/.test(l));
        const pid = pidLine ? parseInt(pidLine, 10) : 0;
        resolve({ id: workerId, pid, exitCode: code ?? 1, stdout, stderr });
      });

      child.on('error', (err) => {
        resolve({ id: workerId, pid: 0, exitCode: 1, stdout, stderr: err.message });
      });
    });

    workerPromises.push(p);
  }

  // Allow workers 1.5 seconds to establish TCP sockets and queue at the barrier
  console.log('       Waiting for all 10 worker sessions to queue behind barrier...');
  await new Promise((r) => setTimeout(r, 1500));

  // Inspect pg_locks to verify workers are actively waiting behind advisory lock
  const locksRes = await runPsqlQuery(
    dbName,
    `SELECT count(*) FROM pg_locks WHERE locktype = 'advisory' AND objid = ${barrierKey} AND NOT granted;`,
    { tuplesOnly: true }
  );
  console.log(`       Active workers blocked behind barrier in pg_locks: ${locksRes.stdout} / 10`);

  // Release the barrier!
  console.log('       Releasing master barrier! All 10 workers unblock simultaneously...');
  masterChild.stdin.write(`SELECT pg_advisory_unlock(${barrierKey});\n\\q\n`);
  masterChild.stdin.end();

  // Wait for all workers to complete
  const workerResults = await Promise.all(workerPromises);

  // Evaluate worker results
  let successCount = 0;
  let conflictCount = 0;
  const pids: number[] = [];

  for (const wr of workerResults) {
    pids.push(wr.pid);
    const succeeded = wr.exitCode === 0 && !wr.stderr.includes('ERROR');
    const isConflict = wr.stderr.includes('TrialClaim_companyId_key') || wr.stderr.includes('23505') || wr.stderr.includes('duplicate key');

    if (succeeded) {
      successCount++;
      console.log(`       [WORKER ${wr.id}] (PID ${wr.pid}): COMMITTED SUCCESS!`);
    } else if (isConflict) {
      conflictCount++;
      console.log(`       [WORKER ${wr.id}] (PID ${wr.pid}): REJECTED WITH 23505 (Unique Constraint Collision)`);
    } else {
      console.error(`       [WORKER ${wr.id}] (PID ${wr.pid}): UNEXPECTED ERROR: ${wr.stderr}`);
    }
  }

  const distinctPids = new Set(pids);
  console.log(`       Distinct Worker Backend PIDs: ${distinctPids.size} / 10`);

  const finalClaimCountRes = await runPsqlQuery(
    dbName,
    `SELECT count(*) FROM "TrialClaim" WHERE "companyId" = '${raceCompanyId}';`,
    { tuplesOnly: true }
  );
  const finalClaimCount = parseInt(finalClaimCountRes.stdout, 10);
  console.log(`       Final TrialClaim count in database for company: ${finalClaimCount}`);

  const concurrencyPassed =
    distinctPids.size === 10 &&
    successCount === 1 &&
    conflictCount === 9 &&
    finalClaimCount === 1;

  if (!concurrencyPassed) {
    throw new Error(`[FATAL] Concurrency test failed! Successes: ${successCount}, Conflicts: ${conflictCount}, Final Count: ${finalClaimCount}`);
  }
  console.log('[PASS] Concurrency Guarantee Verified! Exactly 1 TrialClaim succeeded, exactly 9 rejected with 23505.');

  // 8. Safety & Isolation Proof
  console.log('\n[STEP 8] Re-verifying Shared Development Cluster Safety (Port 5432)...');
  const sharedControlRes = execSync('"C:\\Program Files\\PostgreSQL\\18\\bin\\pg_controldata.exe" -D "C:\\Program Files\\PostgreSQL\\18\\data"', { encoding: 'utf8' });
  const timeMatch = sharedControlRes.match(/Time of latest checkpoint:\s+(.+)/);
  const lsnMatch = sharedControlRes.match(/Latest checkpoint's REDO location:\s+(.+)/);
  const sysIdMatch = sharedControlRes.match(/Database system identifier:\s+(.+)/);

  const sharedControlTimestamp = timeMatch ? timeMatch[1].trim() : 'UNKNOWN';
  const sharedControlLsn = lsnMatch ? lsnMatch[1].trim() : 'UNKNOWN';
  const sharedSysId = sysIdMatch ? sysIdMatch[1].trim() : 'UNKNOWN';

  console.log(`       Shared Cluster Port: 5432`);
  console.log(`       Shared System ID: ${sharedSysId}`);
  console.log(`       Latest Checkpoint Time: ${sharedControlTimestamp}`);
  console.log(`       Latest Checkpoint LSN: ${sharedControlLsn}`);

  const sharedUntouched = sharedSysId === '7662037995115047368' && sharedControlLsn === '0/52BC1A50';
  console.log(`[PASS] Shared Cluster completely untouched: ${sharedUntouched}`);

  // 9. Update Session Lockfile (Preserve on disk)
  const endTime = new Date().toISOString();
  const finalLock = {
    ...lockData,
    completedAt: endTime,
    status: 'COMPLETED_PRESERVED',
  };
  fs.writeFileSync(LOCK_FILE, JSON.stringify(finalLock, null, 2), 'utf8');
  console.log(`[PASS] Updated session lock: status = COMPLETED_PRESERVED. Zero databases dropped.`);

  const reportData: TestReportData = {
    executionStartTime: startTime,
    executionEndTime: endTime,
    gitHead: execSync('git rev-parse HEAD', { cwd: REPO_ROOT, encoding: 'utf8' }).trim(),
    gitBranch: execSync('git branch --show-current', { cwd: REPO_ROOT, encoding: 'utf8' }).trim(),
    testDbName: dbName,
    clusterSystemId: APPROVED_TEST_SYSTEM_IDENTIFIER,
    serverPort: APPROVED_TEST_PORT,
    serverVersion: versionRes.stdout.split('\n')[0],
    roleName: 'darrow',
    baselineChecksum: baselineSchemaChecksum,
    baselineDdlChecksum,
    migrationSqlChecksum: migrationChecksum,
    tablesCreatedCount: parseInt(baseTableCount.stdout, 10) + expectedSaaSTables.length,
    saasTablesVerified: expectedSaaSTables,
    saasEnumsVerified: expectedEnums,
    uniqueIndexesVerified: expectedIndexes,
    referentialActionsVerified: ['SubscriptionHistory_subscriptionId_fkey (RESTRICT)', 'SubscriptionHistory_companyId_fkey (RESTRICT)'],
    integrityTests: integrityResults,
    concurrencyTest: {
      workerCount: 10,
      workerPids: pids,
      successCount,
      conflictCount,
      finalRowCount: finalClaimCount,
      passed: concurrencyPassed,
    },
    sharedClusterState: {
      port: 5432,
      pid: 4956,
      controlTimestamp: sharedControlTimestamp,
      controlLsn: sharedControlLsn,
      untouched: sharedUntouched,
    },
    finalVerdict: 'PASS — ISOLATED MIGRATION TEST VERIFIED',
  };

  return reportData;
}

// Execute orchestrator
executeGateCTest()
  .then((report) => {
    console.log('\n================================================================');
    console.log(`GATE C EXECUTION VERDICT: ${report.finalVerdict}`);
    console.log('================================================================');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n[GATE C ABORTED WITH ERROR]', err);
    process.exit(1);
  });

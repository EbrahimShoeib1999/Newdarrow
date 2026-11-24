/**
 * D-ARROW — PHASE 3: SAAS FOUNDATION
 * WP-SaaS-01: FAIL-CLOSED ISOLATED TEST EXECUTION GUARD & HARNESS
 *
 * Purpose:
 * Strictly enforce that all migration test operations, Prisma CLI commands,
 * and database connections target ONLY the Dedicated PostgreSQL Test Cluster (127.0.0.1:5433).
 *
 * STRICT SAFETY RULES:
 * 1. Port 5432 is HARD-BLOCKED and rejected instantly.
 * 2. Host MUST be strictly '127.0.0.1' (no 'localhost', no '0.0.0.0', no '::', no remote hosts).
 * 3. Database name MUST strictly match approved regex: ^darrow_test_iso_\d{10}_[a-f0-9]{8}$
 *    (except when explicit maintenance DB 'postgres' is authorized for health/init queries).
 * 4. Prisma CLI execution MUST run with sanitized environment (no backend/.env leakage).
 * 5. Fail-closed: Any ambiguity, missing lock, or parsing failure aborts execution immediately.
 */

import { spawn } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { fileURLToPath } from 'url';

export const APPROVED_TEST_PORT = 5433;
export const APPROVED_TEST_HOST = '127.0.0.1';
export const APPROVED_TEST_SYSTEM_IDENTIFIER = '7710650257706398208';
export const FORBIDDEN_SHARED_PORT = 5432;
export const FORBIDDEN_SHARED_SYSTEM_IDENTIFIER = '7662037995115047368';

export const EPHEMERAL_DB_NAME_REGEX = /^darrow_test_iso_\d{10}_[a-f0-9]{8}$/;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
export const PRISMA_CLI_PATH = path.resolve(REPO_ROOT, 'backend/node_modules/prisma/build/index.js');

export interface ParsedConnectionUrl {
  protocol: string;
  hostname: string;
  port: number;
  database: string;
  username: string;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  parsed?: ParsedConnectionUrl;
}

export interface TestSessionLock {
  runId: string;
  databaseName: string;
  clusterSystemId: string;
  serverPort: number;
  processPid: number;
  createdAt: string;
  status: string;
}

/**
 * Validates any database connection URL with strict fail-closed parsing.
 */
export function validateTestDatabaseUrl(
  rawUrl: string,
  options?: { allowMaintenanceDb?: boolean }
): ValidationResult {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, error: 'Target URL is missing, null, or not a string.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch (err: any) {
    return { valid: false, error: `Malformed connection URL: ${err.message}` };
  }

  // 1. Protocol check
  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'postgresql:' && protocol !== 'postgres:') {
    return {
      valid: false,
      error: `Invalid protocol '${protocol}'. Only postgresql: is authorized.`,
    };
  }

  // 2. Port check - HARD BLOCK 5432
  const portStr = parsed.port;
  const port = portStr ? parseInt(portStr, 10) : 5432; // PostgreSQL default is 5432 if omitted

  if (port === FORBIDDEN_SHARED_PORT) {
    return {
      valid: false,
      error: `CRITICAL SAFETY BLOCK: Port 5432 is the Shared Development Cluster. Strictly forbidden!`,
    };
  }

  if (port !== APPROVED_TEST_PORT) {
    return {
      valid: false,
      error: `Unauthorized port '${port}'. Test target MUST be port ${APPROVED_TEST_PORT}.`,
    };
  }

  // 3. Host check - strictly 127.0.0.1
  const hostname = parsed.hostname.toLowerCase();
  if (hostname !== APPROVED_TEST_HOST) {
    return {
      valid: false,
      error: `Unauthorized host '${hostname}'. Test target MUST be strictly IPv4 loopback '${APPROVED_TEST_HOST}'. ('localhost', '0.0.0.0', '::', and remote hosts are rejected).`,
    };
  }

  // 4. Database name check
  const rawDb = parsed.pathname.replace(/^\//, '');
  if (!rawDb) {
    return { valid: false, error: 'Database name is missing in connection URL.' };
  }

  // Disallow forbidden development/shared databases unconditionally
  const forbiddenDatabases = [
    'darrow_dev',
    'darrow_test',
    'dearrow',
    'companyos',
    'pos',
    'ahkam_dev',
    'personal_life_os',
    'template0',
  ];
  if (forbiddenDatabases.includes(rawDb.toLowerCase())) {
    return {
      valid: false,
      error: `CRITICAL SAFETY BLOCK: Database '${rawDb}' is a forbidden development/production database!`,
    };
  }

  if (rawDb === 'postgres') {
    if (!options?.allowMaintenanceDb) {
      return {
        valid: false,
        error: `Database 'postgres' is authorized only for cluster health checks, not for migration execution.`,
      };
    }
  } else {
    if (!EPHEMERAL_DB_NAME_REGEX.test(rawDb)) {
      return {
        valid: false,
        error: `Database '${rawDb}' does not match required ephemeral test naming pattern: ${EPHEMERAL_DB_NAME_REGEX}.`,
      };
    }
  }

  // 5. Username check
  const username = decodeURIComponent(parsed.username || '');
  if (!username) {
    return { valid: false, error: 'Username is required in test connection URL.' };
  }

  const allowedUsers = ['darrow', 'postgres'];
  if (!allowedUsers.includes(username.toLowerCase())) {
    return {
      valid: false,
      error: `Unauthorized role '${username}'. Authorized roles: ${allowedUsers.join(', ')}.`,
    };
  }

  return {
    valid: true,
    parsed: {
      protocol,
      hostname,
      port,
      database: rawDb,
      username,
    },
  };
}

/**
 * Asserts that the target URL is safe, throwing an Error if any rule fails.
 */
export function assertSafeDedicatedTestTarget(
  rawUrl: string,
  options?: { allowMaintenanceDb?: boolean }
): ParsedConnectionUrl {
  const result = validateTestDatabaseUrl(rawUrl, options);
  if (!result.valid || !result.parsed) {
    const errorMsg = `[FAIL-CLOSED GUARD] Execution aborted: ${result.error}`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
  return result.parsed;
}

/**
 * Validates the local session lockfile before teardown or test execution.
 */
export function validateSessionLock(lockFilePath: string): TestSessionLock {
  if (!fs.existsSync(lockFilePath)) {
    throw new Error(`[FAIL-CLOSED GUARD] Session lockfile missing: ${lockFilePath}`);
  }

  let lock: TestSessionLock;
  try {
    lock = JSON.parse(fs.readFileSync(lockFilePath, 'utf8'));
  } catch (err: any) {
    throw new Error(`[FAIL-CLOSED GUARD] Corrupt session lockfile: ${err.message}`);
  }

  if (lock.serverPort !== APPROVED_TEST_PORT) {
    throw new Error(
      `[FAIL-CLOSED GUARD] Lockfile specifies port ${lock.serverPort}, expected ${APPROVED_TEST_PORT}.`
    );
  }

  if (lock.clusterSystemId !== APPROVED_TEST_SYSTEM_IDENTIFIER) {
    throw new Error(
      `[FAIL-CLOSED GUARD] Lockfile cluster ID '${lock.clusterSystemId}' does not match Dedicated Cluster '${APPROVED_TEST_SYSTEM_IDENTIFIER}'.`
    );
  }

  if (!EPHEMERAL_DB_NAME_REGEX.test(lock.databaseName)) {
    throw new Error(
      `[FAIL-CLOSED GUARD] Lockfile database '${lock.databaseName}' does not match approved regex.`
    );
  }

  return lock;
}

/**
 * Generates an isolated environment for child processes running Prisma CLI.
 * Strips all references to development DATABASE_URL and blocks dotenv auto-loading.
 */
export function getSanitizedPrismaEnv(targetDbUrl: string): NodeJS.ProcessEnv {
  assertSafeDedicatedTestTarget(targetDbUrl, { allowMaintenanceDb: true });

  const sanitized: NodeJS.ProcessEnv = { ...process.env };

  // Explicitly override DATABASE_URL with the validated Dedicated Test URL
  sanitized.DATABASE_URL = targetDbUrl;
  delete sanitized.DATABASE_TEST_URL;

  // Block dotenv loading from looking up parent .env files
  sanitized.DOTENV_CONFIG_PATH = os.devnull;
  sanitized.PRISMA_HIDE_UPDATE_MESSAGE = 'true';

  return sanitized;
}

/**
 * Executes a Prisma CLI command inside an isolated temporary directory,
 * completely decoupled from backend/.env and guaranteed to route only to 127.0.0.1:5433.
 */
export function runIsolatedPrismaCommand(
  args: string[],
  targetDbUrl: string,
  options?: { cwd?: string }
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  assertSafeDedicatedTestTarget(targetDbUrl, { allowMaintenanceDb: true });

  const env = getSanitizedPrismaEnv(targetDbUrl);

  // If cwd is not specified, run from os.tmpdir() to prevent Prisma CLI from discovering backend/.env
  const workingDir = options?.cwd || os.tmpdir();

  return new Promise((resolve) => {
    const child = spawn(process.execPath, [PRISMA_CLI_PATH, ...args], {
      cwd: workingDir,
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout?.on('data', (data) => {
      stdout += data.toString();
    });

    child.stderr?.on('data', (data) => {
      stderr += data.toString();
    });

    child.on('close', (code) => {
      resolve({
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: code ?? 1,
      });
    });

    child.on('error', (err) => {
      stderr += err.message;
      resolve({
        stdout: stdout.trim(),
        stderr: stderr.trim(),
        exitCode: 1,
      });
    });
  });
}

/**
 * Built-in Self-Test Suite to prove Guard correctness and Fail-Closed guarantees.
 */
export async function runGuardSelfTest(): Promise<boolean> {
  console.log('====================================================');
  console.log('WP-SaaS-01 FAIL-CLOSED EXECUTION GUARD — SELF TEST');
  console.log('====================================================\n');

  let passedCount = 0;
  let testCount = 0;

  function assertTest(name: string, shouldSucceed: boolean, fn: () => void) {
    testCount++;
    try {
      fn();
      if (shouldSucceed) {
        console.log(`[PASS] ${name}`);
        passedCount++;
      } else {
        console.error(`[FAIL] ${name} — Expected failure but succeeded!`);
      }
    } catch (err: any) {
      if (!shouldSucceed) {
        console.log(`[PASS] ${name} — Correctly rejected: ${err.message}`);
        passedCount++;
      } else {
        console.error(`[FAIL] ${name} — Expected success but failed: ${err.message}`);
      }
    }
  }

  // 1. REJECT Port 5432
  assertTest('Reject port 5432 (Shared Cluster URL)', false, () => {
    assertSafeDedicatedTestTarget('postgresql://darrow:password@127.0.0.1:5432/darrow_dev');
  });

  // 2. REJECT Host 'localhost' (requires explicit 127.0.0.1)
  assertTest('Reject hostname "localhost" (must be exact 127.0.0.1)', false, () => {
    assertSafeDedicatedTestTarget(
      'postgresql://darrow:password@localhost:5433/darrow_test_iso_1732205000_a1b2c3d4'
    );
  });

  // 3. REJECT Host '0.0.0.0'
  assertTest('Reject hostname "0.0.0.0"', false, () => {
    assertSafeDedicatedTestTarget(
      'postgresql://darrow:password@0.0.0.0:5433/darrow_test_iso_1732205000_a1b2c3d4'
    );
  });

  // 4. REJECT Host '::'
  assertTest('Reject hostname "::"', false, () => {
    assertSafeDedicatedTestTarget(
      'postgresql://darrow:password@[::]:5433/darrow_test_iso_1732205000_a1b2c3d4'
    );
  });

  // 5. REJECT Database 'darrow_dev' even on port 5433
  assertTest('Reject development database name "darrow_dev"', false, () => {
    assertSafeDedicatedTestTarget('postgresql://darrow:password@127.0.0.1:5433/darrow_dev');
  });

  // 6. REJECT Invalid database name not matching regex
  assertTest('Reject non-conforming database name "my_random_test_db"', false, () => {
    assertSafeDedicatedTestTarget('postgresql://darrow:password@127.0.0.1:5433/my_random_test_db');
  });

  // 7. ACCEPT Valid Dedicated Test URL with Ephemeral Name
  assertTest('Accept valid Dedicated Test URL (127.0.0.1:5433 with ephemeral DB)', true, () => {
    assertSafeDedicatedTestTarget(
      'postgresql://darrow:password@127.0.0.1:5433/darrow_test_iso_1732205000_a1b2c3d4'
    );
  });

  // 8. ACCEPT Maintenance DB 'postgres' when allowMaintenanceDb is true
  assertTest('Accept maintenance database "postgres" on 5433 with explicit flag', true, () => {
    assertSafeDedicatedTestTarget('postgresql://postgres:password@127.0.0.1:5433/postgres', {
      allowMaintenanceDb: true,
    });
  });

  // 9. REJECT Maintenance DB 'postgres' when allowMaintenanceDb is false
  assertTest('Reject maintenance database "postgres" on 5433 without explicit flag', false, () => {
    assertSafeDedicatedTestTarget('postgresql://postgres:password@127.0.0.1:5433/postgres', {
      allowMaintenanceDb: false,
    });
  });

  // 10. Test Isolated Harmless Prisma CLI invocation
  console.log('\n[CLI HARNESS VALIDATION] Running harmless Prisma CLI in isolated environment...');
  const harmlessUrl =
    'postgresql://darrow:placeholder@127.0.0.1:5433/darrow_test_iso_1732205000_a1b2c3d4';
  const cliResult = await runIsolatedPrismaCommand(['--version'], harmlessUrl);

  const cliPassed =
    cliResult.exitCode === 0 &&
    cliResult.stdout.includes('prisma') &&
    !cliResult.stdout.includes('Environment variables loaded from .env');

  testCount++;
  if (cliPassed) {
    console.log('[PASS] Prisma CLI executed in isolated cwd without loading backend/.env');
    console.log(`       CLI Output Preview: ${cliResult.stdout.split('\n')[0]}`);
    passedCount++;
  } else {
    console.error('[FAIL] Prisma CLI isolation test failed!');
    console.error(`       Exit Code: ${cliResult.exitCode}`);
    console.error(`       Stdout: ${cliResult.stdout}`);
    console.error(`       Stderr: ${cliResult.stderr}`);
  }

  console.log('\n----------------------------------------------------');
  console.log(`Self-Test Results: ${passedCount} / ${testCount} Passed.`);
  console.log('----------------------------------------------------');

  return passedCount === testCount;
}

// Execute self-test if run directly
const isMain =
  process.argv[1] === fileURLToPath(import.meta.url) || process.argv.includes('--test');

if (isMain) {
  runGuardSelfTest().then((success) => {
    process.exit(success ? 0 : 1);
  });
}

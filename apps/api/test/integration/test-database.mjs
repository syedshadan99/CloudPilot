const TARGET_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);
const TARGET_DATABASE = "cloudpilot_mp04_test";
const TARGET_PORT = 55432;

/**
 * Integration tests are permitted to connect only to the explicitly isolated
 * MP04 database. Never fall back to the development database or a generic
 * local PostgreSQL default when credentials are missing.
 */
export function disposableDatabaseOptions(env = process.env) {
  const explicitUrl = env.CLOUDPILOT_TEST_DATABASE_URL ?? env.DATABASE_URL;
  if (explicitUrl) {
    let parsed;
    try {
      parsed = new URL(explicitUrl);
    } catch {
      throw new Error("Database integration tests require valid isolated MP04 PostgreSQL settings.");
    }
    const database = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
    if (
      !["postgres:", "postgresql:"].includes(parsed.protocol) ||
      !TARGET_HOSTS.has(parsed.hostname) ||
      Number(parsed.port) !== TARGET_PORT ||
      database !== TARGET_DATABASE ||
      !parsed.username ||
      !parsed.password
    ) {
      throw new Error("Refusing database integration tests: target must be localhost:55432/cloudpilot_mp04_test with explicit credentials.");
    }
    return { connectionString: explicitUrl };
  }

  const host = env.PGHOST;
  const port = Number(env.PGPORT);
  const database = env.PGDATABASE;
  if (
    !TARGET_HOSTS.has(host ?? "") || port !== TARGET_PORT ||
    database !== TARGET_DATABASE || !env.PGUSER || !env.PGPASSWORD
  ) {
    throw new Error("Refusing database integration tests: set isolated localhost:55432/cloudpilot_mp04_test credentials first.");
  }
  return { host, port, database, user: env.PGUSER, password: env.PGPASSWORD };
}

// Standalone login diagnostic — bypasses Next.js/Auth.js entirely and checks
// each layer (env, DB connection, user row, password hash) in isolation so
// a single "Incorrect email or password" message can't hide which one failed.
//
// Usage: node scripts/diagnose-login.mjs [email] [password]
// Defaults to the seeded admin account if no args are given.
import "dotenv/config";
import bcrypt from "bcryptjs";

const email = process.argv[2] ?? "admin@vovacation.com";
const password = process.argv[3] ?? "Admin123!";

function section(title) {
  console.log(`\n=== ${title} ===`);
}

function redact(url) {
  try {
    const u = new URL(url);
    if (u.password) u.password = "****";
    return u.toString();
  } catch {
    return "(not a valid URL)";
  }
}

async function main() {
  section("1. Environment");
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.log("FAIL: DATABASE_URL is not set. Check that .env exists in the project root");
    console.log("      and contains a line like: DATABASE_URL=\"mysql://user:pass@host:3306/db\"");
    process.exit(1);
  }
  console.log(`OK: DATABASE_URL = ${redact(dbUrl)}`);

  section("2. Database connection");
  const { PrismaClient } = await import("@prisma/client");
  const { PrismaMariaDb } = await import("@prisma/adapter-mariadb");
  const adapter = new PrismaMariaDb(dbUrl);
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log("OK: connected to the database successfully.");
  } catch (error) {
    console.log("FAIL: could not connect to the database.");
    console.log(error instanceof Error ? error.message : error);
    process.exit(1);
  }

  section("3. User row");
  let user;
  try {
    user = await prisma.user.findUnique({ where: { email } });
  } catch (error) {
    console.log("FAIL: query against the User table threw an error (schema mismatch?).");
    console.log(error instanceof Error ? error.message : error);
    console.log("      Try: npx prisma migrate dev   (or npx prisma db push)");
    process.exit(1);
  }

  if (!user) {
    console.log(`FAIL: no user found with email "${email}".`);
    console.log("      Run: npm run db:seed");
    console.log("      Then re-run this script.");
    await prisma.$disconnect();
    process.exit(1);
  }
  console.log(`OK: found user ${user.id} (role=${user.role}, created=${user.createdAt.toISOString()})`);

  section("4. Password hash");
  if (!user.passwordHash) {
    console.log("FAIL: this user has no passwordHash set (created via OAuth, or seed didn't set one).");
    await prisma.$disconnect();
    process.exit(1);
  }
  console.log(`Stored hash: "${user.passwordHash}" (length ${user.passwordHash.length})`);
  const looksLikeBcrypt = /^\$2[aby]\$\d{2}\$.{53}$/.test(user.passwordHash);
  if (!looksLikeBcrypt) {
    console.log("FAIL: stored value doesn't look like a valid bcrypt hash (expected 60 chars, $2a/$2b/$2y$ prefix).");
    console.log("      This usually means a DB column length limit truncated it, or it was written");
    console.log("      by something other than bcryptjs. Re-run: npm run db:seed");
    await prisma.$disconnect();
    process.exit(1);
  }
  console.log("OK: stored hash is well-formed.");

  section("5. Password comparison");
  let matches;
  try {
    matches = await bcrypt.compare(password, user.passwordHash);
  } catch (error) {
    console.log("FAIL: bcrypt.compare threw an error even though the hash looked well-formed.");
    console.log(error instanceof Error ? error.message : error);
    await prisma.$disconnect();
    process.exit(1);
  }

  if (!matches) {
    console.log(`FAIL: bcrypt.compare("${password}", storedHash) returned false.`);
    console.log("      The account exists and the hash is valid, but this specific password doesn't match it.");
    console.log("      Re-run: npm run db:seed   (this resets it to the documented password)");
    await prisma.$disconnect();
    process.exit(1);
  }
  console.log(`OK: "${password}" matches the stored hash for ${email}.`);

  section("Result");
  console.log("PASS — every layer checks out. If login still fails in the browser, the problem");
  console.log("is in the Next.js/Auth.js layer itself (e.g. stale .next cache, NEXTAUTH_URL");
  console.log("mismatch, or the dev server needs a full restart), not the credentials or database.");

  await prisma.$disconnect();
}

main().catch((error) => {
  console.log("\nFAIL: unexpected error running the diagnostic itself:");
  console.error(error);
  process.exit(1);
});

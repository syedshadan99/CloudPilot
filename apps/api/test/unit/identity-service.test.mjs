import assert from "node:assert/strict";
import test from "node:test";
import { IdentityService } from "../../dist/modules/identity/services/identity.service.js";
import { PasswordService } from "../../dist/modules/identity/services/password.service.js";
import { RateLimiterService } from "../../dist/modules/identity/services/rate-limiter.service.js";

const config = {
  passwordBcryptRounds: 10,
  verificationTokenTtlSeconds: 3600,
  passwordResetTokenTtlSeconds: 3600,
  session: { ttlSeconds: 604800, idleSeconds: 86400 },
  csrfSecret: "test-secret-that-is-at-least-32-characters-long",
};

function user(overrides = {}) {
  return {
    id: "user-1", full_name: "Test Customer", email: "test@example.com",
    normalized_email: "test@example.com", password_hash: "unused", role: "customer",
    status: "active", email_verified_at: null,
    terms_accepted_at: new Date(), last_login_at: null, created_at: new Date(), updated_at: new Date(),
    ...overrides,
  };
}

test("registration activates a customer without verification email or token", async () => {
  const password = new PasswordService(config);
  const hash = await password.hash("a sufficiently long password");
  const repo = {
    async createRegistration() { return { user: user({ password_hash: hash, status: "active", email_verified_at: null }) }; },
  };
  const email = { async sendVerification() { throw new Error("registration must not send verification email"); }, async sendPasswordReset() {} };
  const service = new IdentityService(repo, password, new RateLimiterService(), email, config);
  const result = await service.register({
    fullName: "Test Customer", email: "TEST@example.com", password: "a sufficiently long password",
    workloadType: "web hosting", preferredCurrency: "USD", termsAccepted: true,
  }, { ip: "127.0.0.1" });
  assert.equal(result.user.role, "customer");
  assert.equal(result.user.status, "active");
  assert.equal(result.user.emailVerifiedAt, null);
  assert.equal(result.verificationRequired, false);
  assert.equal(result.message, "Account created successfully. You can now sign in.");
  assert.equal("token" in result, false);
});

test("pending customer accounts remain protected for controlled migration", async () => {
  const password = new PasswordService(config);
  const hash = await password.hash("a sufficiently long password");
  const repo = {
    async findForLogin() { return user({ status: "pending_verification", password_hash: hash }); },
  };
  const email = { async sendVerification() {}, async sendPasswordReset() {} };
  const service = new IdentityService(repo, password, new RateLimiterService(), email, config);
  await assert.rejects(
    service.login({ email: "test@example.com", password: "a sufficiently long password" }, { ipAddress: "127.0.0.1" }),
    /Email verification is required/,
  );
});

test("suspended and deactivated accounts remain unable to authenticate", async () => {
  const password = new PasswordService(config);
  const hash = await password.hash("a sufficiently long password");
  const email = { async sendVerification() {}, async sendPasswordReset() {} };
  for (const status of ["suspended", "deactivated"]) {
    const repo = { async findForLogin() { return user({ status, password_hash: hash }); } };
    const service = new IdentityService(repo, password, new RateLimiterService(), email, config);
    await assert.rejects(
      service.login({ email: "test@example.com", password: "a sufficiently long password" }, { ipAddress: "127.0.0.1" }),
      /This account cannot authenticate/,
    );
  }
});

test("duplicate registration remains a conflict", async () => {
  const password = new PasswordService(config);
  const repo = { async createRegistration() { throw { code: "23505" }; } };
  const email = { async sendVerification() {}, async sendPasswordReset() {} };
  const service = new IdentityService(repo, password, new RateLimiterService(), email, config);
  await assert.rejects(
    service.register({ fullName: "Test Customer", email: "test@example.com", password: "a sufficiently long password", workloadType: "web hosting", preferredCurrency: "USD", termsAccepted: true }, { ip: "127.0.0.1" }),
    /An account with this email already exists/,
  );
});

test("login returns a session token only to the cookie boundary", async () => {
  const password = new PasswordService(config);
  const hash = await password.hash("a sufficiently long password");
  const repo = {
    async findForLogin() { return user({ status: "active", email_verified_at: null, password_hash: hash }); },
    async createSession() { return { id: "session-1", expires_at: new Date() }; },
  };
  const email = { async sendVerification() {}, async sendPasswordReset() {} };
  const service = new IdentityService(repo, password, new RateLimiterService(), email, config);
  const result = await service.login({ email: "TEST@example.com", password: "a sufficiently long password" }, { ipAddress: "127.0.0.1" });
  assert.match(result.token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(result.user.passwordHash, undefined);
});

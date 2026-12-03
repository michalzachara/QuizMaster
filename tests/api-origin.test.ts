import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError, checkOrigin } from "../lib/security";

test("Vercel mutations require the exact public origin even when AUTH_URL points to localhost", (t) => {
  const previous = process.env;
  process.env = { ...previous, VERCEL: "1", AUTH_URL: "http://localhost:3100" };
  t.after(() => {
    process.env = previous;
  });

  for (const host of [
    "quiz-master-smoky-alpha.vercel.app",
    "quiz-preview.vercel.app",
    "quiz.example.org",
  ]) {
    function request(origin?: string) {
      return new Request("http://internal.example/api/v1/quizzes", {
        method: "POST",
        headers: { host, "x-forwarded-proto": "https", ...(origin && { origin }) },
      });
    }

    checkOrigin(request(`https://${host}`));
    for (const invalid of [
      undefined,
      "null",
      "http://localhost:3100",
      "https://other.vercel.app",
      `http://${host}`,
      `https://${host}:8443`,
    ]) {
      assert.throws(
        () => checkOrigin(request(invalid)),
        (error) => error instanceof AppError && error.status === 403,
      );
    }
  }
});

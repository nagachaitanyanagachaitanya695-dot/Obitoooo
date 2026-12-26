/** Prints the ADMIN_PASSWORD_HASH for a password read from stdin: echo -n 'password' | npm run -s admin:hash */
import { randomBytes, scryptSync } from "node:crypto";

let password = "";
for await (const chunk of process.stdin) password += chunk;
password = password.replace(/\r?\n$/, "");
if (password.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
const [N, r, p] = [16384, 8, 1];
const salt = randomBytes(16);
console.log(["scrypt", N, r, p, salt.toString("base64url"), scryptSync(password, salt, 32, { N, r, p }).toString("base64url")].join(":"));

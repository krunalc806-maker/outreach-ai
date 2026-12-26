import fs from "node:fs";
import path from "node:path";

const PROD_REF = "oevifluecwdnjrxmaglx";
const fileArg = process.argv[2] || ".env.staging.local";
const envPath = path.resolve(process.cwd(), fileArg);

function parseEnvFile(filePath) {
  const map = new Map();
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/);
    if (m) map.set(m[1], m[2].trim());
  }
  return map;
}

const vars = parseEnvFile(envPath);
if (!vars) {
  console.error(`FAIL | Staging env file not found: ${fileArg}`);
  process.exit(1);
}

const required = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
  "WEBHOOK_SIGNING_SECRET",
];

let failed = 0;
function check(ok, label, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} | ${label}${detail ? ` (${detail})` : ""}`);
}

for (const key of required) {
  const val = vars.get(key) || "";
  const isPlaceholder = !val || /YOUR_|GENERATE_A_RANDOM/i.test(val);
  check(!isPlaceholder, `${key} is configured`);
}

const supabaseUrl = vars.get("NEXT_PUBLIC_SUPABASE_URL") || "";
check(
  supabaseUrl.startsWith("https://") && !supabaseUrl.includes(PROD_REF),
  "Staging Supabase URL is separate from production",
  supabaseUrl ? new URL(supabaseUrl).host : "unset"
);

const siteUrl = vars.get("NEXT_PUBLIC_SITE_URL") || "";
check(
  siteUrl.startsWith("https://") && !siteUrl.includes("outreach-ai-xi-one.vercel.app"),
  "Staging SITE_URL is separate from production"
);

const offline = (vars.get("OUTREACHAI_OFFLINE_TEST_MODE") || "").toLowerCase();
check(offline !== "true", "OUTREACHAI_OFFLINE_TEST_MODE is disabled");

const failClosed = (vars.get("RATE_LIMIT_FAIL_CLOSED") || "").toLowerCase();
check(failClosed === "true", "RATE_LIMIT_FAIL_CLOSED is true");

const webhookSecret = vars.get("WEBHOOK_SIGNING_SECRET") || "";
check(webhookSecret.length >= 32, "WEBHOOK_SIGNING_SECRET length >= 32");

console.log(`\nSTAGING ENV CHECK FAILED: ${failed}`);
process.exit(failed ? 1 : 0);

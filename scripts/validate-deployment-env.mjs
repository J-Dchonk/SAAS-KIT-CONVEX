const publicConfig = [
  "CLOUDFLARE_ACCOUNT_ID",
  "GOOGLE_CLIENT_ID",
  "SITE_URL",
  "VITE_CONVEX_URL",
  "VITE_CONVEX_SITE_URL",
];

const privateConfig = [
  "BETTER_AUTH_SECRET",
  "CLOUDFLARE_API_TOKEN",
  "CONVEX_DEPLOY_KEY",
  "GOOGLE_CLIENT_SECRET",
  "STRIPE_SECRET_KEY",
  "STRIPE_WEBHOOK_SECRET",
];

const errors = [];
for (const name of [...publicConfig, ...privateConfig]) {
  if (!process.env[name]?.trim()) errors.push(`${name} is required.`);
}

if (process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_SECRET_KEY.startsWith("sk_live_")) {
  errors.push("STRIPE_SECRET_KEY must be a live key (sk_live_) for production.");
}

const expectedHostSuffix = {
  SITE_URL: undefined,
  VITE_CONVEX_URL: ".convex.cloud",
  VITE_CONVEX_SITE_URL: ".convex.site",
};

for (const [name, suffix] of Object.entries(expectedHostSuffix)) {
  const value = process.env[name];
  if (!value) continue;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") {
      errors.push(`${name} must use HTTPS.`);
    }
    if (suffix && !url.hostname.endsWith(suffix)) {
      errors.push(`${name} must target ${suffix}.`);
    }
  } catch {
    errors.push(`${name} must be a valid URL.`);
  }
}

if (errors.length > 0) {
  console.error("Production deployment configuration is incomplete:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log("Public configuration and required private deployment values are present.");

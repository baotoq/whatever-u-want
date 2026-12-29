export const e2eDatabaseUrl =
  process.env.E2E_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/whatever_u_want_e2e?sslmode=disable";

export const e2ePort = 3100;

export const e2eOfflinePort = 3101;

export const e2eBucketPort = Number(process.env.E2E_BUCKET_PORT ?? 3102);

export const e2eBucket = {
  AWS_ENDPOINT_URL_S3: `http://localhost:${e2eBucketPort}`,
  AWS_REGION: "e2e",
  AWS_ACCESS_KEY_ID: "e2e",
  AWS_SECRET_ACCESS_KEY: "e2e",
};

export const partners = {
  anh: { slot: 1, name: "Anh", passcode: "e2e-anh-passcode" },
  em: { slot: 2, name: "Em", passcode: "e2e-em-passcode" },
} as const;

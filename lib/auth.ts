import "dotenv/config";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { PrismaClient } from "./generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { expo } from "@better-auth/expo";

const adapter = new PrismaMariaDb(process.env.DATABASE_URL ?? "");
const prisma = new PrismaClient({ adapter });

export const auth = betterAuth({
  trustedOrigins: [
    "myapp://",
    ...(process.env.NODE_ENV === "development" ? [
        "exp://",
        "exp://**",
        "exp://196.168.*.*:*/**",
        "exp://192.168.*.*:*/**"

      ]
      : []),
  ],
  database: prismaAdapter(prisma, {
    provider: "mysql",
  }),
  plugins: [
    expo()
  ],
  user: {
    additionalFields: {
      role: {
        type: "string",
        enumValues: ["USER", "ADMIN"],
        default: "USER",
      },
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },
});

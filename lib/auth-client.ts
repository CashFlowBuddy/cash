import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "https://api.saserver.hu",
  plugins: [inferAdditionalFields({
      user: {
        role: {
          type: "string",
          input: false
        }
      }
  })],
})

export type Session = typeof authClient.$Infer.Session
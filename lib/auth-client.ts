import { createAuthClient } from "better-auth/react"
import { inferAdditionalFields } from "better-auth/client/plugins";

export const authClient = createAuthClient({
  basePath: "/api/auth",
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
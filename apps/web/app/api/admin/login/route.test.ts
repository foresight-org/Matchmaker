import { describe, expect, it } from "vitest"
import { NextRequest } from "next/server"
import { POST } from "./route"

process.env.ADMIN_SECRET = "admin-test-secret"

function loginRequest(ip: string) {
  const body = new FormData()
  body.set("secret", "wrong")
  return new NextRequest("http://localhost/api/admin/login", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body,
  })
}

describe("admin login", () => {
  it("stops a burst of wrong secrets from one address", async () => {
    const ip = "203.0.113.10"
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const response = await POST(loginRequest(ip))
      expect(response.status).toBe(303)
    }
    const blocked = await POST(loginRequest(ip))
    expect(blocked.status).toBe(429)
  })
})

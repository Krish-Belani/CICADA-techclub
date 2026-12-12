import { instituteEmail, domainMessage } from "../../../functions/identity.mjs";

// No API key. Appwrite applies its normal account creation rate limits.
// The functions independently validate the identity on every protected request.
export async function POST(request: Request) {
  if (
    !request.headers.get("content-type")?.startsWith("application/json") ||
    Number(request.headers.get("content-length")) > 4096
  )
    return Response.json({ error: "Invalid request." }, { status: 400 });
  try {
    const data = await request.json();
    const email =
      typeof data.email === "string" ? data.email.trim().toLowerCase() : "";
    if (!instituteEmail(email))
      return Response.json({ error: domainMessage }, { status: 403 });
    if (data.action === "signup") {
      if (
        typeof data.name !== "string" ||
        !data.name.trim() ||
        data.name.length > 60 ||
        typeof data.password !== "string" ||
        data.password.length < 8 ||
        data.password.length > 256
      )
        return Response.json(
          { error: "Check your alias and password." },
          { status: 400 },
        );
      const response = await fetch(
        (process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ||
          "https://sgp.cloud.appwrite.io/v1") + "/account",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Appwrite-Project":
              process.env.NEXT_PUBLIC_APPWRITE_PROJECT ||
              "6b1ce952d798de7d9dde",
          },
          body: JSON.stringify({
            userId: "unique()",
            name: data.name.trim(),
            email,
            password: data.password,
          }),
        },
      );
      if (!response.ok)
        return Response.json(
          {
            error:
              response.status === 409
                ? "This email is already registered. Sign in to verify it."
                : response.status === 429
                  ? "Too many attempts. Try again later."
                  : "Could not register. Check the address and use a strong, unique password.",
          },
          { status: response.status },
        );
    } else if (data.action !== "login")
      return Response.json({ error: "Unknown action." }, { status: 400 });
    return Response.json({ email });
  } catch {
    return Response.json(
      { error: "Could not reach the sign-in service." },
      { status: 400 },
    );
  }
}

import { account, request, type Student } from "./club";
import { domainMessage, instituteEmail } from "../functions/identity.mjs";

export async function admit(): Promise<Student> {
  const user = await account.get();
  if (!instituteEmail(user.email)) {
    await account.deleteSession({ sessionId: "current" });
    throw Error(domainMessage);
  }
  if (!user.emailVerification)
    throw Error("Verify your institute email to continue.");
  const result = await request({ action: "access" });
  if (!result.verified) throw Error("Could not confirm your membership.");
  return {
    $id: user.$id,
    name: user.name || "Student",
    admin: result.admin === true,
    leads: result.leads || [],
  };
}

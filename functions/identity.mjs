// This file is shared by Next and both Appwrite deployments.
export const domainMessage =
  "Use your @iimsambalpur.ac.in institute email address.";
export const memberTeam = "verified-members";
export function instituteEmail(value) {
  if (typeof value !== "string" || value.length > 254) return false;
  const local = value.split("@")[0];
  return (
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@iimsambalpur\.ac\.in$/i.test(value) &&
    local.length <= 64 &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..") &&
    !/\s/.test(value)
  );
}
export function eligible(user) {
  return (
    user?.status === true &&
    user.emailVerification === true &&
    instituteEmail(user.email)
  );
}
export function isMember(memberships, team, uid) {
  // Account.listMemberships returns the caller's own memberships only.
  return memberships.some(
    (m) =>
      m.teamId === team &&
      m.confirm === true &&
      (!m.userId || m.userId === uid),
  );
}
export function validIdentity(account, session, identities) {
  if (session.provider === "email") return true;
  return (
    session.provider === "google" &&
    identities.some(
      (i) =>
        i.provider === "google" &&
        i.providerUid === session.providerUid &&
        instituteEmail(i.providerEmail) &&
        i.providerEmail.toLowerCase() === account.email.toLowerCase(),
    )
  );
}

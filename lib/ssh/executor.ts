import "server-only";
import { prisma } from "@/lib/prisma";
import { decrypt } from "@/lib/crypto";
import { sshPool } from "./pool";
import { SshConnectionError } from "./types";

export async function runCommand(
  oltId: string,
  command: string,
  timeoutMs = 15_000,
): Promise<string> {
  const olt = await prisma.olt.findUnique({ where: { id: oltId } });
  if (!olt) throw new SshConnectionError("OLT not found");
  const password = decrypt(olt.password);
  // Host key pinning is enforced in SshClient.connect via hostVerifier
  // (OLT_HOST_KEY_SHA256). TODO: pin per OLT instead of a global allowlist.
  return sshPool.run(
    oltId,
    { host: olt.host, port: olt.port, username: olt.username, password },
    command,
    timeoutMs,
  );
}

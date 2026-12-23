"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Copy, MailPlus, RotateCw, TriangleAlert, UserPlus, Users, Ban, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, Panel, EmptyState, Field, NativeSelect } from "@/components/app-ui";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  inviteUser,
  resendInvitation,
  revokeInvitation,
  setUserDisabled,
  deleteUser,
  updateUserRole,
  type InvitationListItem,
  type InviteResult,
  type UserListItem,
} from "@/lib/actions/users";

type Role = "admin" | "agent" | "cashier";

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", agent: "Agente", cashier: "Caja" };

function fmtDate(d: Date | string) {
  return format(new Date(d), "d MMM yyyy", { locale: es });
}

function fmtDateTime(d: Date | string) {
  return format(new Date(d), "d MMM yyyy, HH:mm", { locale: es });
}

/** Shows the activation link when the email could not be sent. */
function LinkFallback({ link, reason }: { link: string; reason: "not_configured" | "failed" }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Enlace copiado");
    } catch {
      toast.error("No se pudo copiar. Selecciona el enlace y cópialo a mano.");
    }
  }
  return (
    <div className="space-y-3">
      <div
        role="alert"
        className="flex gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-[13px] text-warning-foreground"
      >
        <TriangleAlert className="mt-0.5 size-4 shrink-0" />
        <p>
          {reason === "not_configured"
            ? "El envío de correo no está configurado. Comparte este enlace con la persona por un canal seguro."
            : "No se pudo enviar el correo. Comparte este enlace con la persona por un canal seguro."}
        </p>
      </div>
      <Field label="Enlace de activación (vence en 72 horas)" htmlFor="invite-link">
        <div className="flex gap-2">
          <Input id="invite-link" readOnly value={link} className="font-mono text-xs" onFocus={(e) => e.target.select()} />
          <Button type="button" variant="outline" onClick={copy}>
            <Copy />
            Copiar enlace
          </Button>
        </div>
      </Field>
    </div>
  );
}

export function UsersView({
  users,
  invitations,
  mailerConfigured,
}: {
  users: UserListItem[];
  invitations: InvitationListItem[];
  mailerConfigured: boolean;
}) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  // Invite dialog
  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("agent");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [fallback, setFallback] = useState<{ link: string; reason: "not_configured" | "failed" } | null>(null);

  // Confirm dialogs
  const [disableTarget, setDisableTarget] = useState<UserListItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UserListItem | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<InvitationListItem | null>(null);

  const refresh = () => startTransition(() => router.refresh());

  function openInvite() {
    setName("");
    setEmail("");
    setRole("agent");
    setInviteError(null);
    setFallback(null);
    setInviteOpen(true);
  }

  function handleInviteResult(result: InviteResult, inDialog: boolean) {
    if (!result.ok) {
      if (inDialog) setInviteError(result.error);
      else toast.error(result.error);
      return;
    }
    if (result.emailSent) {
      toast.success("Invitación enviada por correo");
      if (inDialog) setInviteOpen(false);
    } else {
      setFallback({ link: result.link, reason: result.reason });
      if (!inDialog) setInviteOpen(true);
    }
    refresh();
  }

  async function submitInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError(null);
    setInviting(true);
    try {
      handleInviteResult(await inviteUser({ name, email, role }), true);
    } catch {
      setInviteError("No se pudo crear la invitación");
    } finally {
      setInviting(false);
    }
  }

  async function handleResend(inv: InvitationListItem) {
    setBusyId(inv.id);
    try {
      setFallback(null);
      handleInviteResult(await resendInvitation(inv.id), false);
    } catch {
      toast.error("No se pudo reenviar la invitación");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRevoke() {
    if (!revokeTarget) return;
    setBusyId(revokeTarget.id);
    try {
      const res = await revokeInvitation(revokeTarget.id);
      if (res.ok) {
        toast.success("Invitación anulada");
        refresh();
      } else toast.error(res.error);
    } catch {
      toast.error("No se pudo anular la invitación");
    } finally {
      setBusyId(null);
      setRevokeTarget(null);
    }
  }

  async function handleRoleChange(user: UserListItem, next: Role) {
    setBusyId(user.id);
    try {
      const res = await updateUserRole(user.id, next);
      if (res.ok) {
        toast.success("Rol actualizado");
        refresh();
      } else toast.error(res.error);
    } catch {
      toast.error("No se pudo actualizar el rol");
    } finally {
      setBusyId(null);
    }
  }

  async function applyDisabled(user: UserListItem, disabled: boolean) {
    setBusyId(user.id);
    try {
      const res = await setUserDisabled(user.id, disabled);
      if (res.ok) {
        toast.success(disabled ? "Usuario desactivado" : "Usuario reactivado");
        refresh();
      } else toast.error(res.error);
    } catch {
      toast.error("No se pudo actualizar el usuario");
    } finally {
      setBusyId(null);
      setDisableTarget(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const user = deleteTarget;
    setBusyId(user.id);
    try {
      const res = await deleteUser(user.id);
      if (res.ok) {
        toast.success("Usuario eliminado");
        refresh();
      } else toast.error(res.error);
    } catch {
      toast.error("No se pudo eliminar el usuario");
    } finally {
      setBusyId(null);
      setDeleteTarget(null);
    }
  }

  // In the dialog, a link fallback replaces the form.
  const showingFallback = inviteOpen && fallback !== null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Usuarios"
        description="Las cuentas se crean solo por invitación. Gestiona roles, invitaciones y accesos."
        actions={
          <Button onClick={openInvite}>
            <UserPlus />
            Invitar usuario
          </Button>
        }
      />

      {!mailerConfigured && (
        <div
          role="status"
          className="flex gap-2 rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-[13px] text-warning-foreground"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <p>
            El envío de correo no está configurado (Resend). Al invitar se mostrará el enlace de activación para que lo
            copies y lo compartas.
          </p>
        </div>
      )}

      <Panel
        title="Invitaciones pendientes"
        description={invitations.length ? `${invitations.length} pendiente${invitations.length === 1 ? "" : "s"}` : undefined}
        bodyClassName="p-0"
      >
        {invitations.length === 0 ? (
          <EmptyState
            icon={<MailPlus />}
            title="No hay invitaciones pendientes"
            description="Invita a alguien para que active su cuenta con un enlace de un solo uso."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol</TableHead>
                <TableHead>Enviada</TableHead>
                <TableHead>Vence</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitations.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-medium">{inv.name}</TableCell>
                  <TableCell className="text-muted-foreground">{inv.email}</TableCell>
                  <TableCell>{ROLE_LABEL[inv.role]}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {fmtDate(inv.createdAt)}
                    {inv.invitedByName && <span className="block text-xs">por {inv.invitedByName}</span>}
                  </TableCell>
                  <TableCell>
                    {inv.expired ? (
                      <Badge variant="warning">Vencida</Badge>
                    ) : (
                      <span className="text-muted-foreground">{fmtDateTime(inv.expiresAt)}</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === inv.id}
                        onClick={() => handleResend(inv)}
                      >
                        <RotateCw />
                        Reenviar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={busyId === inv.id}
                        onClick={() => setRevokeTarget(inv)}
                      >
                        Anular
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Panel
        title="Usuarios"
        description={`${users.length} cuenta${users.length === 1 ? "" : "s"}`}
        bodyClassName="p-0"
      >
        {users.length === 0 ? (
          <EmptyState icon={<Users />} title="No hay usuarios" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead className="w-40">Rol</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Creado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id} className={u.disabledAt ? "text-muted-foreground" : undefined}>
                  <TableCell className="font-medium">
                    {u.name}
                    {u.isSelf && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(tú)</span>}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.email}</TableCell>
                  <TableCell>
                    <NativeSelect
                      aria-label={`Rol de ${u.name}`}
                      className="w-32"
                      value={u.role}
                      disabled={u.isSelf || busyId === u.id || isRefreshing}
                      title={u.isSelf ? "No puedes cambiar tu propio rol" : undefined}
                      onChange={(e) => handleRoleChange(u, e.target.value as Role)}
                    >
                      <option value="admin">Admin</option>
                      <option value="agent">Agente</option>
                      <option value="cashier">Caja</option>
                    </NativeSelect>
                  </TableCell>
                  <TableCell>
                    {u.disabledAt ? (
                      <Badge variant="destructive">Desactivado</Badge>
                    ) : (
                      <Badge variant="success">Activo</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{fmtDate(u.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    {u.isSelf ? null : (
                      <div className="flex items-center justify-end gap-1">
                        {u.disabledAt ? (
                          <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => applyDisabled(u, false)}>
                            Reactivar
                          </Button>
                        ) : (
                          <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => setDisableTarget(u)}>
                            <Ban />
                            Desactivar
                          </Button>
                        )}
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          aria-label={`Eliminar a ${u.name}`}
                          title="Eliminar usuario"
                          className="hover:bg-destructive/12 hover:text-destructive-foreground"
                          disabled={busyId === u.id}
                          onClick={() => setDeleteTarget(u)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      {/* Invite dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{showingFallback ? "Invitación creada" : "Invitar usuario"}</DialogTitle>
            <DialogDescription>
              {showingFallback
                ? "La invitación quedó registrada, pero el correo no se envió."
                : "Se enviará un enlace de activación de un solo uso que vence en 72 horas."}
            </DialogDescription>
          </DialogHeader>
          {showingFallback && fallback ? (
            <>
              <LinkFallback link={fallback.link} reason={fallback.reason} />
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                  Cerrar
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form onSubmit={submitInvite} className="space-y-4">
              {inviteError && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-[13px] text-destructive-foreground"
                >
                  {inviteError}
                </div>
              )}
              <Field label="Nombre" htmlFor="invite-name">
                <Input
                  id="invite-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nombre y apellido"
                  maxLength={120}
                  required
                  autoFocus
                />
              </Field>
              <Field label="Correo electrónico" htmlFor="invite-email">
                <Input
                  id="invite-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="persona@correo.com"
                  maxLength={254}
                  required
                />
              </Field>
              <Field label="Rol" htmlFor="invite-role">
                <NativeSelect id="invite-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
                  <option value="agent">Agente</option>
                  <option value="cashier">Caja</option>
                  <option value="admin">Admin</option>
                </NativeSelect>
              </Field>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={inviting}>
                  {inviting ? "Enviando..." : "Enviar invitación"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Revoke invitation confirm */}
      <Dialog open={revokeTarget !== null} onOpenChange={(o) => !o && setRevokeTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Anular invitación</DialogTitle>
            <DialogDescription>
              El enlace enviado a {revokeTarget?.email} dejará de funcionar. Puedes invitar de nuevo más tarde.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRevokeTarget(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busyId === revokeTarget?.id} onClick={confirmRevoke}>
              Anular invitación
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete user confirm */}
      <Dialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Eliminar usuario</DialogTitle>
            <DialogDescription>
              Se eliminará la cuenta de {deleteTarget?.name} ({deleteTarget?.email}) con sus sesiones y las
              invitaciones que haya enviado. No se puede deshacer. Si solo quieres quitarle el acceso, desactívalo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" disabled={busyId === deleteTarget?.id} onClick={confirmDelete}>
              <Trash2 />
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disable user confirm */}
      <Dialog open={disableTarget !== null} onOpenChange={(o) => !o && setDisableTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Desactivar usuario</DialogTitle>
            <DialogDescription>
              {disableTarget?.name} perderá el acceso de inmediato: se cerrarán sus sesiones y no podrá volver a iniciar
              sesión hasta que lo reactives.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisableTarget(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={busyId === disableTarget?.id}
              onClick={() => disableTarget && applyDisabled(disableTarget, true)}
            >
              Desactivar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

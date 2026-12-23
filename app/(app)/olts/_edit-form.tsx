"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { updateOlt } from "@/app/actions/olt";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

type Props = {
  id: string;
  initial: { name: string; host: string; port: number; username: string };
};

const PASSWORD_REQUIRED_ERROR =
  "Se requiere una nueva contraseña al cambiar host, puerto o usuario";

export function EditOltForm({ id, initial }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: initial.name,
    host: initial.host,
    port: String(initial.port),
    username: initial.username,
    password: "",
  });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setForm({ ...form, [k]: e.target.value });
  };

  const credsChanged =
    form.host !== initial.host ||
    Number(form.port) !== initial.port ||
    form.username !== initial.username;

  return (
    <form
      className="space-y-4 max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (credsChanged && !form.password) {
          setError(PASSWORD_REQUIRED_ERROR);
          return;
        }
        start(async () => {
          const patch: Record<string, unknown> = {
            name: form.name,
            host: form.host,
            port: Number(form.port),
            username: form.username,
          };
          if (form.password) patch.password = form.password;
          const r = await updateOlt(id, patch);
          if (!r.ok) {
            setError(r.error);
            toast.error(r.error);
            return;
          }
          toast.success("OLT actualizada");
          router.push("/olts");
        });
      }}
    >
      {(
        [
          { key: "name" as const, label: "Nombre", placeholder: "OLT principal" },
          { key: "host" as const, label: "Host / IP", placeholder: "192.168.1.1" },
          { key: "port" as const, label: "Puerto SSH", placeholder: "22" },
          { key: "username" as const, label: "Usuario", placeholder: "admin" },
          {
            key: "password" as const,
            label: "Contraseña",
            placeholder: credsChanged
              ? "Ingresa la contraseña de nuevo"
              : "Déjala vacía para mantener la actual",
          },
        ]
      ).map(({ key, label, placeholder }) => (
        <div key={key} className="space-y-1.5">
          <Label>{label}</Label>
          <Input
            type={key === "password" ? "password" : "text"}
            value={form[key]}
            onChange={set(key)}
            placeholder={placeholder}
            required={key !== "password" || credsChanged}
            aria-invalid={key === "password" && !!error ? true : undefined}
            onInvalid={
              key === "password"
                ? (e) => {
                    e.preventDefault();
                    setError(PASSWORD_REQUIRED_ERROR);
                  }
                : undefined
            }
            className="font-mono text-sm h-9"
          />
          {key === "password" && (
            <p className="text-xs text-muted-foreground">
              Si cambias host, puerto o usuario debes ingresar la contraseña de nuevo.
            </p>
          )}
        </div>
      ))}
      {error && (
        <p role="alert" className="text-xs text-destructive-foreground">
          {error}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full mt-2">
        {pending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  );
}

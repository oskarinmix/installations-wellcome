"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createOlt, testConnection } from "@/app/actions/olt";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export function OltForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [form, setForm] = useState({ name: "", host: "", port: "22", username: "", password: "" });
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const fields: { key: keyof typeof form; label: string; placeholder: string }[] = [
    { key: "name", label: "Nombre", placeholder: "OLT principal" },
    { key: "host", label: "Host / IP", placeholder: "192.168.1.1" },
    { key: "port", label: "Puerto SSH", placeholder: "22" },
    { key: "username", label: "Usuario", placeholder: "admin" },
    { key: "password", label: "Contraseña", placeholder: "••••••••" },
  ];

  return (
    <form
      className="space-y-4 max-w-sm"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createOlt({ ...form, port: Number(form.port) });
          if (!r.ok) { toast.error(r.error); return; }
          toast.success("OLT creada");
          const t = await testConnection(r.data.id);
          if (t.ok) toast.success(`Conectada — versión: ${t.data.version ?? "desconocida"}`);
          else toast.error(`Falló la prueba de conexión: ${t.error}`);
          router.push("/olts");
        });
      }}
    >
      {fields.map(({ key, label, placeholder }) => (
        <div key={key} className="space-y-1.5">
          <Label>{label}</Label>
          <Input
            type={key === "password" ? "password" : "text"}
            value={form[key]}
            onChange={set(key)}
            placeholder={placeholder}
            required
            className="font-mono text-sm h-9"
          />
        </div>
      ))}
      <Button type="submit" disabled={pending} className="w-full mt-2">
        {pending ? "Conectando..." : "Guardar y probar conexión"}
      </Button>
    </form>
  );
}

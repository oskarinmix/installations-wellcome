"use client";

import { useActionState, useState } from "react";
import { activateAccount, type ActivationState } from "@/lib/actions/activation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActivationState = { error: null };

export function ActivationForm({ token, email, minLength }: { token: string; email: string; minLength: number }) {
  const [state, formAction, pending] = useActionState(activateAccount, initialState);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const error = localError ?? state.error;

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (password.length < minLength) {
      e.preventDefault();
      setLocalError(`La contraseña debe tener al menos ${minLength} caracteres.`);
      return;
    }
    if (password !== confirm) {
      e.preventDefault();
      setLocalError("Las contraseñas no coinciden.");
      return;
    }
    setLocalError(null);
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/25 bg-destructive/10 px-3 py-2 text-[13px] text-destructive-foreground"
        >
          {error}
        </div>
      )}
      <input type="hidden" name="token" value={token} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" type="email" value={email} readOnly disabled autoComplete="username" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          placeholder={`Mínimo ${minLength} caracteres`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={minLength}
          maxLength={128}
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm">Confirmar contraseña</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          placeholder="Repite la contraseña"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          minLength={minLength}
          maxLength={128}
          required
        />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Activando cuenta..." : "Activar cuenta"}
      </Button>
    </form>
  );
}

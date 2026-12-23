"use client";

import { PageHeader } from "@/components/app-ui";
import { useState } from "react";
import { Search, User, Phone, MapPin, Calendar, Wifi, CreditCard, AlertCircle, Loader2 } from "lucide-react";
import { consultarCliente } from "@/lib/actions";

interface Servicios {
  ip?: string;
  costo?: string | number;
  [key: string]: unknown;
}

interface ClienteData {
  cedula?: string;
  nombre?: string;
  apellido?: string;
  telefono?: string;
  celular?: string;
  email?: string;
  direccion?: string;
  municipio?: string;
  estado?: string;
  zona?: string;
  plan?: string;
  servicio?: string;
  status?: string;
  estado_servicio?: string;
  fecha_instalacion?: string;
  fecha_registro?: string;
  fecha_vencimiento?: string;
  ultimo_pago?: string;
  monto?: string | number;
  ip?: string;
  mac?: string;
  router?: string;
  contrato?: string;
  referencia?: string;
  name?: string;
  servicios?: Servicios | null;
  [key: string]: unknown;
}

function InfoRow({ label, value }: { label: string; value: unknown }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-0.5 sm:gap-3 py-2 border-b last:border-0">
      <span className="text-xs font-medium text-muted-foreground min-w-[160px]">
        {label}
      </span>
      <span className="text-sm font-medium break-all">{String(value)}</span>
    </div>
  );
}

const FIELD_LABELS: Record<string, string> = {
  cedula: "Cédula",
  nombre: "Nombre",
  apellido: "Apellido",
  telefono: "Teléfono",
  celular: "Celular",
  email: "Correo",
  direccion: "Dirección",
  municipio: "Municipio",
  estado: "Estado",
  zona: "Zona",
  plan: "Plan",
  servicio: "Servicio",
  status: "Estatus",
  estado_servicio: "Estado del servicio",
  fecha_instalacion: "Fecha de instalación",
  fecha_registro: "Fecha de registro",
  fecha_vencimiento: "Fecha de vencimiento",
  ultimo_pago: "Último pago",
  monto: "Monto",
  mac: "MAC",
  router: "Router",
  contrato: "Contrato",
  referencia: "Referencia",
  servicios: "Servicios",
  ip: "IP",
  costo: "Costo",
};

function formatLabel(key: string): string {
  return FIELD_LABELS[key.toLowerCase()] ?? key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function CheckUserPage() {
  const [cedula, setCedula] = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ClienteData | ClienteData[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const isValidCedula = /^\d{7,8}$/.test(cedula);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = cedula.trim();
    if (!isValidCedula) return;

    setLoading(true);
    setError(null);
    setData(null);
    setNotFound(false);

    const { data: result, error: err, notFound: nf } = await consultarCliente(trimmed);
    if (nf) {
      setNotFound(true);
    } else if (err) {
      setError(err);
    } else {
      setData(result as ClienteData | ClienteData[]);
    }
    setLoading(false);
  }

  const records: ClienteData[] = data
    ? Array.isArray(data)
      ? data
      : [data]
    : [];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader title="Consultar cliente" description="Busca un cliente por número de cédula." />

      {/* Search form */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            inputMode="numeric"
            pattern="\d{7,8}"
            value={cedula}
            onChange={(e) => setCedula(e.target.value.replace(/\D/g, "").slice(0, 8))}
            placeholder="Ej: 12345678"
            aria-label="Cédula" className="h-10 w-full rounded-lg border border-input bg-card pr-4 pl-9 text-sm tabular-nums outline-none transition-[border-color,box-shadow] hover:border-border-strong focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 dark:bg-white/[0.02]"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !isValidCedula}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] transition-colors hover:bg-primary/88 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          Buscar
        </button>
      </form>

      {/* Error */}
      {error && (
        <div role="alert" className="flex items-start gap-3 rounded-lg border border-destructive/25 bg-destructive/10 px-4 py-3 text-[13px] text-destructive-foreground">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Results */}
      {records.map((record, idx) => (
        <div key={idx} className="overflow-hidden rounded-lg border bg-card">
          {/* Card header */}
          <div className="flex items-center gap-3 border-b px-4 py-3">
            <div className="flex size-8 items-center justify-center rounded-full bg-foreground/[0.08] text-muted-foreground">
              <User className="size-4" />
            </div>
            <div>
              <p className="font-semibold text-sm">
                {[record.nombre, record.apellido].filter(Boolean).join(" ") ||
                  record.name ||
                  `Cliente #${idx + 1}`}
              </p>
              <p className="text-xs text-muted-foreground">
                Cédula: {record.cedula ?? cedula}
              </p>
            </div>
            {(record.status || record.estado_servicio) && (
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-success-foreground"><span aria-hidden className="size-1.5 rounded-full bg-success" />
                {String(record.status ?? record.estado_servicio)}
              </span>
            )}
          </div>

          {/* Card body */}
          <div className="px-4 py-2">
            {Object.entries(record).map(([key, value]) => {
              if (key === "servicios") return null; // rendered separately below
              if (typeof value === "object" && value !== null) return null; // skip unknown nested objects
              return <InfoRow key={key} label={formatLabel(key)} value={value} />;
            })}
          </div>

          {/* Servicios sub-section */}
          {record.servicios && (
            <div className="mx-4 mb-4 overflow-hidden rounded-lg border">
              <div className="flex items-center gap-2 border-b bg-muted px-4 py-2">
                <Wifi className="size-3.5 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">
                  Servicios
                </span>
              </div>
              <div className="px-4 py-2">
                {Object.entries(record.servicios).map(([k, v]) => (
                  <InfoRow key={k} label={formatLabel(k)} value={v} />
                ))}
              </div>
            </div>
          )}

          {/* Cambiar clave wifi */}
          <div className="flex justify-end border-t px-4 py-3">
            <a
              href={`https://clavewifi.wct.com.ve/?i=${encodeURIComponent(String(record.id ?? ""))}&c=${encodeURIComponent(String(record.cedula ?? cedula).replace(/\D/g, ""))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-input px-3 text-[13px] font-medium transition-colors hover:border-border-strong hover:bg-accent"
            >
              <Wifi className="size-4" />
              Cambiar clave wifi
            </a>
          </div>
        </div>
      ))}

      {/* Not found */}
      {notFound && (
        <div className="flex flex-col items-center gap-2 rounded-lg border bg-card py-12 text-[13px] text-muted-foreground">
          <User className="size-6 opacity-40" />
          <p>No se encontró ningún cliente con la cédula <span className="font-medium text-foreground">{cedula}</span>.</p>
        </div>
      )}
    </div>
  );
}

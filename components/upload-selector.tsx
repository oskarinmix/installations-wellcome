"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Upload {
  id: number;
  fileName: string;
  uploadedAt: Date;
  _count: { sales: number };
}

interface UploadSelectorProps {
  uploads: Upload[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function UploadSelector({ uploads, selectedId, onSelect }: UploadSelectorProps) {
  if (uploads.length === 0) {
    return (
      <p className="text-[13px] text-muted-foreground">No hay cargas aún. Sube un archivo primero.</p>
    );
  }

  return (
    <Select value={selectedId} onValueChange={onSelect}>
      <SelectTrigger className="w-[300px]">
        <SelectValue placeholder="Seleccionar una carga" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Todas las cargas (global)</SelectItem>
        {uploads.map((u) => (
          <SelectItem key={u.id} value={String(u.id)}>
            {u.fileName} · {u._count.sales} ventas · {new Date(u.uploadedAt).toLocaleDateString("es-VE")}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

"use client";

import { PageHeader, StatGrid, Stat } from "@/components/app-ui";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { uploadFile, getUploads, deleteUpload } from "@/lib/actions";
import { Upload, Trash2, FileSpreadsheet, CheckCircle2, AlertTriangle } from "lucide-react";

interface UploadRecord {
  id: number;
  fileName: string;
  uploadedAt: Date;
  _count: { sales: number };
}

interface DuplicateInfo {
  rowNumber: number;
  customerName: string;
  sellerName: string;
  plan: string;
  zone: string;
  date: string;
}

interface UploadResult {
  uploadId: number;
  totalRows: number;
  validRows: number;
  skippedRows: number;
  duplicateRows: number;
  dbDuplicates: number;
  duplicates: DuplicateInfo[];
  detectedHeaders: string[];
  mappedColumns: Record<string, number>;
}

export function UploadView() {
  const [uploads, setUploads] = useState<UploadRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUploads = async () => {
    const data = await getUploads();
    setUploads(data);
  };

  useEffect(() => {
    loadUploads();
  }, []);

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    const formData = new FormData(e.currentTarget);
    const file = formData.get("file") as File;
    if (!file || !file.name) {
      setError("Por favor selecciona un archivo");
      return;
    }

    setUploading(true);
    try {
      const res = await uploadFile(formData);
      setResult(res);
      await loadUploads();
      (e.target as HTMLFormElement).reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al subir");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    await deleteUpload(id);
    await loadUploads();
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Subir archivo Excel" description="Importa el reporte mensual de ventas (.xlsx)." />

      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-3 [.border-b]:pb-3">
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-4 text-muted-foreground" />
            Subir reporte mensual
          </CardTitle>
          <CardDescription>Sube un archivo .xlsx con los datos de ventas mensuales</CardDescription>
        </CardHeader>
        <CardContent className="py-4">
          <form onSubmit={handleUpload} className="flex items-center gap-4">
            <input
              type="file"
              name="file"
              accept=".xlsx,.xls"
              className="flex h-9 w-full max-w-sm cursor-pointer rounded-md border border-dashed border-border-strong bg-muted px-2 py-1.5 text-[13px] text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-[5px] file:border-0 file:bg-accent file:px-2.5 file:py-0.5 file:text-xs file:font-medium file:text-foreground hover:border-ring/60"
            />
            <Button type="submit" disabled={uploading}>
              <Upload />
              {uploading ? "Subiendo..." : "Subir"}
            </Button>
          </form>

          {error && (
            <div role="alert" className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-[13px] text-destructive-foreground">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </div>
          )}

          {result && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2 text-[13px]">
                <p className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-success-foreground" />
                  Carga completada
                </p>
              </div>
              <StatGrid className="md:grid-cols-5">
                <Stat label="Filas totales" value={result.totalRows} />
                <Stat label="Válidas" value={result.validRows} tone="positive" />
                <Stat label="Omitidas" value={result.skippedRows} />
                <Stat label="Duplicadas en archivo" value={result.duplicateRows} />
                <Stat label="Duplicadas en BD" value={result.dbDuplicates} className="col-span-2 md:col-span-1" />
              </StatGrid>

              <div className="space-y-2 rounded-lg border p-4">
                <p className="text-xs font-medium text-muted-foreground">Encabezados detectados</p>
                <div className="flex flex-wrap gap-1">
                  {result.detectedHeaders?.map((h, i) => (
                    <span key={i} className="rounded-[5px] border bg-muted px-1.5 py-0.5 font-mono text-2xs">
                      [{i}] {h}
                    </span>
                  ))}
                </div>
                <p className="mt-3 text-xs font-medium text-muted-foreground">Columnas mapeadas</p>
                <div className="flex flex-wrap gap-1">
                  {result.mappedColumns && Object.entries(result.mappedColumns).map(([key, idx]) => (
                    <span key={key} className="rounded-[5px] border border-primary/25 bg-primary/[0.08] px-1.5 py-0.5 font-mono text-2xs text-info-foreground">
                      {key} col {idx}
                    </span>
                  ))}
                </div>
                {result.mappedColumns && !("medioPago" in result.mappedColumns) && (
                  <p className="flex items-center gap-1 text-[13px] font-medium text-destructive-foreground">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    No se detectó &quot;medioPago&quot; (método de pago). Verifica el nombre del encabezado.
                  </p>
                )}
              </div>

              {result.duplicates.length > 0 && (
                <div className="p-4 rounded-lg border border-warning/30 bg-warning/[0.07] space-y-2">
                  <p className="text-[13px] font-medium">Filas duplicadas (eliminadas)</p>
                  <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fila #</TableHead>
                        <TableHead>Fecha</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Vendedor</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Zona</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.duplicates.map((dup, i) => (
                        <TableRow key={i}>
                          <TableCell>{dup.rowNumber}</TableCell>
                          <TableCell>{dup.date}</TableCell>
                          <TableCell>{dup.customerName}</TableCell>
                          <TableCell>{dup.sellerName}</TableCell>
                          <TableCell>{dup.plan}</TableCell>
                          <TableCell>{dup.zone}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-3 [.border-b]:pb-3">
          <CardTitle className="flex items-center gap-2">
            Cargas anteriores
          </CardTitle>
        </CardHeader>
        <CardContent className="py-4">
          {uploads.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-muted-foreground">
              <p className="text-[13px]">No hay cargas aún. Sube el primer archivo arriba.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Archivo</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead className="text-right">Ventas</TableHead>
                  <TableHead className="w-[100px] text-right"><span className="sr-only">Acciones</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {uploads.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.fileName}</TableCell>
                    <TableCell>{new Date(u.uploadedAt).toLocaleString()}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="font-mono">{u._count.sales}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDelete(u.id)}
                        className="gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

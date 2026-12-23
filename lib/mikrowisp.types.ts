// Shared Mikrowisp types. Safe to import from client and server code.
export type FacturaVencida = {
  id: number;
  vencimiento: string;
  total: string;
  cobrado: string;
  pendiente: string;
};

export type ConfirmarPagoInput = {
  cantidad?: number;
  comision?: number;
  idtransaccion?: string;
  fechalimite?: string;
  nota?: string;
};

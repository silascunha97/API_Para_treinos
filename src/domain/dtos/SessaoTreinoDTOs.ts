export interface IniciarSessaoTreinoDTO {
  idPessoa: number;
  idTreino?: number | null;
  dataHoraInicio?: Date;
  observacoes?: string;
}

export interface FinalizarSessaoTreinoDTO {
  idSessao: number;
  dataHoraFim?: Date;
  observacoes?: string;
}
// Semana de treino considerada de segunda a domingo.
export function inicioDaSemana(referencia: Date): Date {
  const data = new Date(referencia);
  const diaSemana = data.getDay(); // 0=domingo .. 6=sábado
  const diffParaSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  data.setDate(data.getDate() + diffParaSegunda);
  data.setHours(0, 0, 0, 0);
  return data;
}

export function somarDias(data: Date, dias: number): Date {
  const nova = new Date(data);
  nova.setDate(nova.getDate() + dias);
  return nova;
}

export function calcularVolumeTon(series: { cargaAdicional: number | null; repsRealizadas: number | null }[]): number {
  const volumeKg = series.reduce((total, serie) => total + (serie.cargaAdicional ?? 0) * (serie.repsRealizadas ?? 0), 0);
  return volumeKg / 1000;
}

export function formatarTextoRelativo(data: Date, agora: Date = new Date()): string {
  const diffMs = agora.getTime() - data.getTime();
  const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDias <= 0) return 'Hoje';
  if (diffDias === 1) return 'Ontem';
  if (diffDias < 7) return `Há ${diffDias} dias`;

  const diffSemanas = Math.floor(diffDias / 7);
  if (diffSemanas === 1) return 'Há 1 semana';
  return `Há ${diffSemanas} semanas`;
}
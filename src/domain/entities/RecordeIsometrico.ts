export interface IRecordeIsometricoProps {
  idRecorde?: number | undefined;
  idPessoa: number;
  idExercicio: number;
  maiorTempoSegundos: number;
  atingidoEm?: Date | undefined;
}

// Forma "de leitura" de um recorde isométrico (ex: retorno de repositório).
export interface IRecordeIsometrico {
  idRecorde: number | undefined;
  idPessoa: number;
  idExercicio: number;
  maiorTempoSegundos: number;
  atingidoEm: Date;
}

// Recorde consolidado enriquecido com os dados do exercício, usado na leitura da
// métrica (evita um segundo round-trip do resolver até o catálogo de exercícios).
export interface IRecordeIsometricoComExercicio extends IRecordeIsometrico {
  exercicioNome: string;
}

export class RecordeIsometrico {
  public readonly idRecorde: number | undefined;
  public readonly idPessoa: number;
  public readonly idExercicio: number;
  public readonly maiorTempoSegundos: number;
  public readonly atingidoEm: Date;

  constructor(props: IRecordeIsometricoProps) {
    // ⚠️ Guard Clause: um recorde só existe se houver um tempo positivo sustentado.
    if (!props.maiorTempoSegundos || props.maiorTempoSegundos <= 0) {
      throw new Error('O tempo do recorde isométrico deve ser maior que zero.');
    }

    this.idRecorde = props.idRecorde;
    this.idPessoa = props.idPessoa;
    this.idExercicio = props.idExercicio;
    this.maiorTempoSegundos = props.maiorTempoSegundos;
    this.atingidoEm = props.atingidoEm ?? new Date();
  }

  // Regra de negócio central: decide se um novo tempo sustentado supera este recorde.
  superadoPor(novoTempoSegundos: number): boolean {
    return novoTempoSegundos > this.maiorTempoSegundos;
  }
}

export interface IExercicioProps {
  idExercicio?: number;
  nomeExercicio: string;
  grupoMuscular: string;
  permiteCarga?: boolean;
  tipoExercicio?: 'DINAMICO' | 'ISOMETRICO';
}

// Forma "de leitura" de um exercício (ex: retorno de repositório), mais ampla que
// IExercicioProps: idExercicio pode estar ausente em memória, grupoMuscular pode ser
// nulo no banco, e tipoExercicio inclui valores (como HIBRIDO) que o schema Prisma
// já aceita mas que a entidade de domínio ainda não sabe validar/criar.
export interface IExercicio {
  idExercicio: number | undefined;
  nomeExercicio: string;
  grupoMuscular: string | null;
  musculosSecundarios?: string[];
  permiteCarga: boolean;
  tipoExercicio: 'DINAMICO' | 'ISOMETRICO' | 'HIBRIDO';
}

export class Exercicio {
  public readonly idExercicio: number | undefined;
  public readonly nomeExercicio: string;
  public readonly grupoMuscular: string;
  public readonly permiteCarga: boolean;
  public readonly tipoExercicio: 'DINAMICO' | 'ISOMETRICO';

  constructor(props: IExercicioProps) {
    // ⚠️ Guard Clause: Validação exigida pelo teste unitário
    if (!props.nomeExercicio || props.nomeExercicio.trim() === '') {
      throw new Error('O nome do exercício é obrigatório.');
    }

    this.idExercicio = props.idExercicio;
    this.nomeExercicio = props.nomeExercicio;
    this.grupoMuscular = props.grupoMuscular;
    this.permiteCarga = props.permiteCarga ?? true;
    this.tipoExercicio = props.tipoExercicio ?? 'DINAMICO';
  }
}
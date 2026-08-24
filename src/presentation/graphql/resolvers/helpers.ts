import { GraphQLContext } from '../context';
import { requireAuth } from '../guards/graph.guards';
import { makeObterOuCriarPessoaAtualUseCase } from '../../../main/factories/pessoaFactory';
import { IExercicio } from '../../../domain/entities/Exercicio';
import { IHistoricoCargaItem } from '../../../infrastructure/repositories/PrismaExercicioRepository';

// Resolve o id da Pessoa (dados físicos) do usuário autenticado, criando uma
// vazia na primeira vez que for necessário (ex: logo após o cadastro).
export async function resolverIdPessoa(context: GraphQLContext): Promise<number> {
  const payload = requireAuth(context);
  const pessoa = await makeObterOuCriarPessoaAtualUseCase().execute(payload.sub);
  return pessoa.id!;
}

export function mapExercicioParaGraphQL(
  exercicio: IExercicio,
  cargaMaximaKg: number | null = null,
  historicoCargas: IHistoricoCargaItem[] = []
) {
  return {
    id: exercicio.idExercicio,
    nome: exercicio.nomeExercicio,
    grupoMuscular: exercicio.grupoMuscular,
    musculosSecundarios: exercicio.musculosSecundarios ?? [],
    cargaMaximaKg,
    permiteCarga: exercicio.permiteCarga,
    tipoExercicio: exercicio.tipoExercicio,
    historicoCargas: historicoCargas.map((item) => ({
      data: item.data.toISOString(),
      pesoKg: item.pesoKg,
      repeticoes: item.repeticoes,
    })),
  };
}

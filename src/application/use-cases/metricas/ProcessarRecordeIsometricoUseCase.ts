import { IRecordeIsometricoRepository } from '../../../domain/repositories/IRecordeIsometricoRepository';
import { IExercicioRepository } from '../../../domain/repositories/IExercicioRepository';
import { ProcessarRecordeIsometricoDTO } from '../../../domain/dtos/RecordeIsometricoDTOs';
import { RecordeIsometrico } from '../../../domain/entities/RecordeIsometrico';

// Avalia se um tempo isométrico recém-registrado quebra (ou inaugura) o recorde
// pessoal do usuário para o exercício, e consolida o resultado via upsert. Chamado
// depois que a série já foi persistida (ver sessaoTreinoResolvers.registrarSerie) —
// nunca bloqueia o registro da série em si.
export class ProcessarRecordeIsometricoUseCase {
  constructor(
    private readonly recordeRepository: IRecordeIsometricoRepository,
    private readonly exercicioRepository: IExercicioRepository
  ) {}

  async execute(dto: ProcessarRecordeIsometricoDTO): Promise<RecordeIsometrico | null> {
    // 1. Validação de Métrica Mínima
    if (!dto.tempoSegundos || dto.tempoSegundos <= 0) {
      throw new Error('O tempo sustentado deve ser maior que zero.');
    }

    // 2. Validação de que o exercício aceita execução isométrica
    const exercicio = await this.exercicioRepository.findById(dto.idExercicio);
    if (!exercicio) {
      throw new Error('Exercício não encontrado.');
    }
    if (exercicio.tipoExercicio === 'DINAMICO') {
      throw new Error('Este exercício não é isométrico nem híbrido; não é possível registrar recorde de tempo.');
    }

    // 3. Avaliação de quebra de recorde (ou primeiro registro)
    const recordeAtual = await this.recordeRepository.findByPessoaEExercicio(dto.idPessoa, dto.idExercicio);
    if (recordeAtual && !new RecordeIsometrico(recordeAtual).superadoPor(dto.tempoSegundos)) {
      return null; // não superou o recorde vigente: nada a consolidar
    }

    // 4. Consolidação (upsert)
    const recordeAtualizado = await this.recordeRepository.upsertMaiorTempo(
      dto.idPessoa,
      dto.idExercicio,
      dto.tempoSegundos
    );

    return new RecordeIsometrico(recordeAtualizado);
  }
}

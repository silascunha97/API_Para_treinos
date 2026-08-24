import { TreinoResponseDTO } from '../dtos/TreinoDTOs';

export interface ITreinoRepository {
  buscarPorDiaSemana(idPessoa: number, diaSemana: number): Promise<TreinoResponseDTO | null>;
}

import { Pessoa } from '../entities/Pessoa';
import { CreatePessoaDTO, UpdatePessoaDTO } from '../dtos/PessoaDTOs';

export interface IPessoaRepository {
  findById(id: number): Promise<Pessoa | null>;
  create(data: CreatePessoaDTO): Promise<Pessoa>;
  update(data: UpdatePessoaDTO): Promise<Pessoa>;
  delete(id: number): Promise<boolean>;
}
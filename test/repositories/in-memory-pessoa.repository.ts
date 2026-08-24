import { IPessoaRepository } from '../../src/domain/repositories/IPessoaRepository';
import { Pessoa } from '../../src/domain/entities/Pessoa';
import { CreatePessoaDTO, UpdatePessoaDTO } from '../../src/domain/dtos/PessoaDTOs';

export class InMemoryPessoaRepository implements IPessoaRepository {
  public items: Pessoa[] = [];

  async findById(id: number): Promise<Pessoa | null> {
    const pessoa = this.items.find((item) => item.id === id);
    return pessoa ?? null;
  }

  async create(data: CreatePessoaDTO): Promise<Pessoa> {
    const novaPessoa: Pessoa = {
      id: this.items.length + 1,
      peso: data.peso ?? null,
      altura: data.altura ?? null,
      taxaMetabolicaBasal: data.taxaMetabolicaBasal ?? null,
      metaSemanalTreinos: data.metaSemanalTreinos ?? 3,
    };

    this.items.push(novaPessoa);
    return novaPessoa;
  }

  async update(data: UpdatePessoaDTO): Promise<Pessoa> {
    const { id, ...updateData } = data;
    const index = this.items.findIndex((item) => item.id === id);
    const pessoaAtual = this.items[index];

    if (index === -1 || !pessoaAtual) {
      throw new Error('Pessoa não encontrada.');
    }

    const pessoaAtualizada: Pessoa = {
      id: pessoaAtual.id,
      peso: updateData.peso ?? pessoaAtual.peso,
      altura: updateData.altura ?? pessoaAtual.altura,
      taxaMetabolicaBasal: updateData.taxaMetabolicaBasal ?? pessoaAtual.taxaMetabolicaBasal,
      metaSemanalTreinos: updateData.metaSemanalTreinos ?? pessoaAtual.metaSemanalTreinos,
    };

    this.items[index] = pessoaAtualizada;
    return pessoaAtualizada;
  }

  async delete(id: number): Promise<boolean> {
    const initialLength = this.items.length;
    this.items = this.items.filter((item) => item.id !== id);

    if (this.items.length < initialLength) {
      return true; // Item was found and deleted
    }
    return false; // Item was not found
  }
}
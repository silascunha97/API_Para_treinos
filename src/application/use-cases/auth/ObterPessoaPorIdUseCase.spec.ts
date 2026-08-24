import { UpdatePessoaDTO } from '@src/domain/dtos/PessoaDTOs';
import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { ObterPessoaPorIdUseCase } from '../pessoa/ObterPessoaPorIdUseCase';
import { Pessoa } from '../../../domain/entities/Pessoa';

class InMemoryPessoaRepository implements IPessoaRepository {
  update(data: UpdatePessoaDTO): Promise<Pessoa> { // Fix: IPessoa was not imported
    throw new Error('Method not implemented.');
  }
  delete(id: number): Promise<boolean> {
    throw new Error('Method not implemented.');
  }
  public pessoas: any[] = [];

  async create(data: Parameters<IPessoaRepository['create']>[0]) {
    const id = this.pessoas.length + 1;
    const pessoa = { id, ...data };
    this.pessoas.push(pessoa);
    return pessoa as unknown as Awaited<ReturnType<IPessoaRepository['create']>>;
  }

  async findById(id: number) {
    const pessoa = this.pessoas.find((p) => p.id === id);
    return pessoa ? (pessoa as unknown as Awaited<ReturnType<IPessoaRepository['findById']>>) : null;
  }
}

describe('ObterPessoaPorIdUseCase', () => {
  let pessoaRepository: InMemoryPessoaRepository;
  let useCase: ObterPessoaPorIdUseCase;

  beforeEach(() => {
    pessoaRepository = new InMemoryPessoaRepository();
    useCase = new ObterPessoaPorIdUseCase(pessoaRepository);
  });

  it('deve retornar os dados do perfil quando o ID existir no sistema', async () => {
    const pessoaCadastrada = await pessoaRepository.create({
      peso: 82.0,
      altura: 1.83,
    });

    const resultado = await useCase.execute(pessoaCadastrada.id!);

    expect(resultado).toBeDefined();
    expect(resultado?.id).toBe(pessoaCadastrada.id);
  });

  it('deve retornar null quando a pessoa não for encontrada', async () => {
    const resultado = await useCase.execute(999);
    expect(resultado).toBeNull();
  });
});
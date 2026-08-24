import { CriarPessoaUseCase } from './CriarPessoaUseCase';
import { IPessoaRepository } from '../../../domain/repositories/IPessoaRepository';
import { Pessoa } from '../../../domain/entities/Pessoa';
import { UpdatePessoaDTO } from '@src/domain/dtos/PessoaDTOs';

// Dublê de Teste (In-Memory Repository)
class InMemoryPessoaRepository implements IPessoaRepository {
  update(data: UpdatePessoaDTO): Promise<Pessoa> {
      throw new Error('Method not implemented.');
  }
  delete(id: number): Promise<boolean> {
      throw new Error('Method not implemented.');
  }
  public pessoas: Pessoa[] = [];

  async create(data: Parameters<IPessoaRepository['create']>[0]) {
    const id = this.pessoas.length + 1;
    const pessoa = new Pessoa({
      id,
      ...data,
    });

    this.pessoas.push(pessoa);
    return pessoa as unknown as Awaited<ReturnType<IPessoaRepository['create']>>;
  }

  async findById(id: number) {
    const pessoa = this.pessoas.find((p) => p.id === id);
    return pessoa ? (pessoa as unknown as Awaited<ReturnType<IPessoaRepository['findById']>>) : null;
  }
}

describe('CriarPessoaUseCase', () => {
  let pessoaRepository: InMemoryPessoaRepository;
  let useCase: CriarPessoaUseCase;

  beforeEach(() => {
    pessoaRepository = new InMemoryPessoaRepository();
    useCase = new CriarPessoaUseCase(pessoaRepository);
  });

  it('deve criar um perfil de pessoa com todas as métricas preenchidas', async () => {
    const input = {
      peso: 78.5,
      altura: 1.80,
      taxaMetabolicaBasal: 1850,
    };

    const resultado = await useCase.execute(input);

    expect(resultado).toHaveProperty('id');
    expect(resultado.peso).toBe(78.5);
    expect(resultado.altura).toBe(1.80);
    expect(resultado.taxaMetabolicaBasal).toBe(1850);
    expect(pessoaRepository.pessoas).toHaveLength(1);
  });

  it('deve permitir criar um perfil apenas com peso e altura (sem taxa metabólica)', async () => {
    const input = {
      peso: 70.0,
      altura: 1.75,
    };

    const resultado = await useCase.execute(input);

    expect(resultado).toHaveProperty('id');
    expect(resultado.peso).toBe(70.0);
    expect(resultado.taxaMetabolicaBasal).toBeNull();
  });

  it('deve lançar exceção se peso ou altura forem valores inválidos (negativos ou zero)', async () => {
    const inputInvalido = {
      peso: -50,
      altura: 1.75,
    };

    await expect(useCase.execute(inputInvalido)).rejects.toThrow(
      'Peso e altura devem ser valores positivos.'
    );
  });
});
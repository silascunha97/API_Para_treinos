import { CachedSessaoTreinoRepository } from './CachedSessaoTreinoRepository';
import { ISessaoTreinoRepository } from '../../domain/shared/repositories/ISessaoTreinoRepository';
import { ICacheProvider } from '../../domain/providers/ICacheProvider';
import { ISessaoTreino } from '../../domain/entities/SessaoTreino';
import { IniciarSessaoTreinoDTO, FinalizarSessaoTreinoDTO } from '../../domain/dtos/SessaoTreinoDTOs';

describe('CachedSessaoTreinoRepository', () => {
  let sut: CachedSessaoTreinoRepository;
  let decorateeMock: jest.Mocked<ISessaoTreinoRepository>;
  let cacheMock: jest.Mocked<ICacheProvider>;

  const idPessoa = 456;
  const idSessao = 123;
  const cachePrefix = `treinos:pessoa:${idPessoa}:`;

  const mockSessao: ISessaoTreino = {
    idSessao,
    idPessoa,
    dataHoraInicio: new Date('2026-01-01T10:00:00Z'),
    dataHoraFim: null,
    observacoes: null,
  };

  beforeEach(() => {
    decorateeMock = {
      findById: jest.fn(),
      findAll: jest.fn(),
      findPaginated: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findByPessoaId: jest.fn(),
      buscarSessaoAtiva: jest.fn(),
    } as any;

    cacheMock = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
      delByPrefix: jest.fn(),
    } as any;

    sut = new CachedSessaoTreinoRepository(decorateeMock, cacheMock);
  });

  describe('buscarSessaoAtiva', () => {
    it('deve retornar a sessão ativa do cache se estiver disponível (Cache Hit)', async () => {
      cacheMock.get.mockResolvedValue(mockSessao);

      const result = await sut.buscarSessaoAtiva(idPessoa);

      expect(result).toEqual(mockSessao);
      expect(cacheMock.get).toHaveBeenCalledWith(`${cachePrefix}ativa`);
      expect(decorateeMock.buscarSessaoAtiva).not.toHaveBeenCalled();
    });

    it('deve buscar no banco e salvar no cache caso não esteja em cache (Cache Miss)', async () => {
      cacheMock.get.mockResolvedValue(null);
      decorateeMock.buscarSessaoAtiva.mockResolvedValue(mockSessao);

      const result = await sut.buscarSessaoAtiva(idPessoa);

      expect(result).toEqual(mockSessao);
      expect(decorateeMock.buscarSessaoAtiva).toHaveBeenCalledWith(idPessoa);
      expect(cacheMock.set).toHaveBeenCalledWith(
        `${cachePrefix}ativa`,
        mockSessao,
        900,
      );
    });

    it('deve retornar null e não gravar cache quando não houver sessão ativa', async () => {
      cacheMock.get.mockResolvedValue(null);
      decorateeMock.buscarSessaoAtiva.mockResolvedValue(null);

      const result = await sut.buscarSessaoAtiva(idPessoa);

      expect(result).toBeNull();
      expect(cacheMock.set).not.toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('deve persistir no banco e invalidar as chaves de cache da pessoa', async () => {
      const dto: IniciarSessaoTreinoDTO = { idPessoa };
      decorateeMock.create.mockResolvedValue(mockSessao);

      const result = await sut.create(dto);

      expect(decorateeMock.create).toHaveBeenCalledWith(dto);
      expect(cacheMock.delByPrefix).toHaveBeenCalledWith(cachePrefix);
      expect(result).toEqual(mockSessao);
    });
  });

  describe('update', () => {
    it('deve atualizar o banco de dados e invalidar as chaves de cache da pessoa', async () => {
      const dto: FinalizarSessaoTreinoDTO = { idSessao };
      const sessaoFinalizada: ISessaoTreino = { ...mockSessao, dataHoraFim: new Date() };
      decorateeMock.update.mockResolvedValue(sessaoFinalizada);

      const result = await sut.update(dto);

      expect(decorateeMock.update).toHaveBeenCalledWith(dto);
      expect(cacheMock.delByPrefix).toHaveBeenCalledWith(cachePrefix);
      expect(result).toEqual(sessaoFinalizada);
    });
  });

  describe('métodos ainda não implementados', () => {
    // A implementação atual lança o erro de forma síncrona (embora a assinatura
    // declare um retorno Promise), então a asserção precisa envolver a chamada
    // numa função em vez de usar `.rejects`.
    it('findById deve lançar "Method not implemented."', () => {
      expect(() => sut.findById(idSessao)).toThrow('Method not implemented.');
    });

    it('findAll deve lançar "Method not implemented."', () => {
      expect(() => sut.findAll()).toThrow('Method not implemented.');
    });

    it('findPaginated deve lançar "Method not implemented."', () => {
      expect(() => sut.findPaginated({ pagina: 1, limite: 10 })).toThrow(
        'Method not implemented.',
      );
    });

    it('delete deve lançar "Method not implemented."', () => {
      expect(() => sut.delete(idSessao)).toThrow('Method not implemented.');
    });

    it('findByPessoaId deve lançar "Method not implemented."', () => {
      expect(() => sut.findByPessoaId(idPessoa)).toThrow('Method not implemented.');
    });
  });
});

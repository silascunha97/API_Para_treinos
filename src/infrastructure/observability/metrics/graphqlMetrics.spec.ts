import { parse, OperationDefinitionNode } from 'graphql';
import { extractOperationLabel } from './graphqlMetrics';

function parseOperation(source: string): OperationDefinitionNode {
  const document = parse(source);
  return document.definitions[0] as OperationDefinitionNode;
}

describe('extractOperationLabel', () => {
  it('usa o nome do campo raiz da seleção, não o operationName do cliente', () => {
    const operation = parseOperation(`
      mutation QualquerNomeQueOClienteEscolher {
        autenticarComSenha(email: "a@a.com", senha: "123") {
          accessToken
        }
      }
    `);

    // O cliente poderia enviar "QualquerNomeQueOClienteEscolher" como operationName (string
    // livre) — o label do Prometheus precisa vir do campo real do schema, não dessa string,
    // pra não permitir cardinalidade descontrolada.
    expect(extractOperationLabel(operation, 'QualquerNomeQueOClienteEscolher')).toBe('autenticarComSenha');
  });

  it('funciona igual para queries', () => {
    const operation = parseOperation(`query { treinoHoje { idSessao } }`);

    expect(extractOperationLabel(operation, undefined)).toBe('treinoHoje');
  });

  it('cai para "anonymous" quando não há operação nem nome disponíveis', () => {
    expect(extractOperationLabel(undefined, undefined)).toBe('anonymous');
  });

  it('cai para o operationName quando o primeiro item da seleção não é um campo (ex.: fragment spread)', () => {
    const operation = parseOperation(`
      query ComFragment {
        ...CamposDaSessao
      }

      fragment CamposDaSessao on Query {
        treinoHoje { idSessao }
      }
    `);

    expect(extractOperationLabel(operation, 'ComFragment')).toBe('ComFragment');
  });
});

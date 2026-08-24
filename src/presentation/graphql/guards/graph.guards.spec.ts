// Ajuste o nome da função importada de acordo com o que você exporta no seu graph.guards.ts
import { requireAuth } from './graph.guards'; 

describe('GraphQL Guards', () => {
  it('deve lançar um erro se o usuário não estiver autenticado no contexto', () => {
    const contextoSemUsuario = {}; // Contexto vazio (sem token/usuário)

    // Ajuste a assinatura da função se ela receber (parent, args, context, info)
    expect(() => requireAuth(contextoSemUsuario as any)).toThrow('Acesso não autorizado. Token ausente ou inválido.');
  });

  it('deve passar silenciosamente se o usuário estiver presente no contexto', () => {
    const contextoComUsuario = {
      usuario: { id: 1, email: 'augusto@teste.com' },
    };

    expect(() => requireAuth(contextoComUsuario as any)).not.toThrow();
  });
});
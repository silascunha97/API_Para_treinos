export interface CreatePessoaDTO {
  peso?: number;
  altura?: number;
  taxaMetabolicaBasal?: number;
  metaSemanalTreinos?: number;
}

export interface UpdatePessoaDTO {
  id: number;
  peso?: number;
  altura?: number;
  taxaMetabolicaBasal?: number;
  metaSemanalTreinos?: number;
}

// Dados de perfil que vivem no Usuário (identidade), não na Pessoa (dados físicos),
// mas que a mutation atualizarPessoa expõe como um único formulário de perfil no app.
export interface AtualizarPerfilDTO {
  idPessoa: number;
  idUsuario: number;
  nome?: string;
  email?: string;
  fotoUrl?: string;
  metaSemanalTreinos?: number;
  peso?: number;
  altura?: number;
  taxaMetabolicaBasal?: number;
}

export interface PerfilPessoaDTO {
  id: number;
  nome: string;
  email: string;
  fotoUrl: string | null;
  metaSemanalTreinos: number;
  peso: number | null;
  altura: number | null;
  taxaMetabolicaBasal: number | null;
}
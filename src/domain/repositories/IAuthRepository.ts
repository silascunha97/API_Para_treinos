import { Usuario } from '../entities/UsuarioEntity';

export interface IAuthRepository {
  findByEmail(email: string): Promise<Usuario | null>;
  findById(id: number): Promise<Usuario | null>;
  create(data: Omit<Usuario, 'id' | 'criadoEm' | 'atualizadoEm'>): Promise<Usuario>;
  updateRefreshToken?(id: number, refreshTokenHash: string | null): Promise<void>;
}
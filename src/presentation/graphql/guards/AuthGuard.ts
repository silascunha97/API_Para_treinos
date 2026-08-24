import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ITokenProvider } from '../../../domain/providers/ITokenProvider';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly tokenProvider: ITokenProvider) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'] || request.headers['Authorization'];

    // 1. Verifica se o header Authorization está presente
    if (!authHeader) {
      throw new UnauthorizedException('Token de acesso não fornecido.');
    }

    // 2. Extrai o esquema ("Bearer") e o token
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException(
        'Formato do token de autenticação é inválido. Esperado "Bearer <token>".'
      );
    }

    // 3. Valida e decodifica o token JWT
    const payload = this.tokenProvider.verifyAccessToken(token);

    if (!payload) {
      throw new UnauthorizedException('Token de acesso inválido ou expirado.');
    }

    // 4. Injeta o usuário decodificado na requisição
    request.user = payload;

    return true;
  }
}
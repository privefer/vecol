import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private jwtService: JwtService) {}

  async login(email: string, pass: string) {
    if (email !== 'admin@virgendelcarmen.edu.pe' || pass !== 'password') {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    const payload = { sub: 'user_uuid', role: 'DIRECTOR' };
    return {
      access_token: await this.jwtService.signAsync(payload),
    };
  }
}

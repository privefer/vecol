import { Body, Controller, Post, Res, Req, HttpCode, HttpStatus } from '@nestjs/common';
import { AuthService } from './auth.service';
import { Response, Request } from 'express';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(@Body() signInDto: Record<string, any>, @Req() req: Request, @Res() res: Response) {
    const { access_token } = await this.authService.login(signInDto.email, signInDto.password);
    
    const isMobile = req.headers['x-client-type'] === 'mobile';

    if (isMobile) {
      return res.json({ access_token });
    } else {
      res.cookie('jwt', access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 24 * 60 * 60 * 1000,
      });
      return res.json({ message: 'Login exitoso' });
    }
  }
}

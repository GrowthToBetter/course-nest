import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { TimeInterceptor } from '../common/time.interceptor';
import { ValidationPipe } from '../common/validation.pipe';
import { WebResponse } from '../common/web.response';
import { Auth, AuthRequired } from './auth.decorators';
import {
  AuthResponse,
  LoginDto,
  loginSchema,
  RegisterDto,
  registerSchema,
} from './auth.dto';
import { AuthService } from './auth.service';

@ApiTags('Auth')
@Controller('/api/auth')
@UseInterceptors(TimeInterceptor)
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('/register')
  @UsePipes(new ValidationPipe(registerSchema))
  async register(@Body() body: RegisterDto): Promise<WebResponse<AuthResponse>> {
    return { data: await this.authService.register(body) };
  }

  @Post('/login')
  @HttpCode(200)
  @UsePipes(new ValidationPipe(loginSchema))
  async login(@Body() body: LoginDto): Promise<WebResponse<AuthResponse>> {
    return { data: await this.authService.login(body) };
  }

  @Get('/me')
  @ApiBearerAuth()
  @AuthRequired(true)
  me(@Auth() user: User): WebResponse<AuthResponse> {
    return { data: this.authService.toResponse(user) };
  }
}

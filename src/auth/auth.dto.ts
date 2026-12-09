import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export class RegisterDto {
  @ApiProperty({ example: 'johndoe' })
  username: string;

  @ApiProperty({ example: 'secret123' })
  password: string;

  @ApiProperty({ example: 'John' })
  first_name: string;

  @ApiPropertyOptional({ example: 'Doe' })
  last_name?: string;

  @ApiPropertyOptional({
    example: 'member',
    enum: ['admin', 'operator', 'member'],
  })
  role?: string;
}

export class LoginDto {
  @ApiProperty({ example: 'johndoe' })
  username: string;

  @ApiProperty({ example: 'secret123' })
  password: string;
}

export class AuthResponse {
  id: number;
  username: string | null;
  first_name: string;
  last_name: string | null;
  role: string | null;
  access_token?: string;
}

export const registerSchema = z.object({
  username: z.string().min(3).max(100),
  password: z.string().min(6).max(100),
  first_name: z.string().min(1).max(100),
  last_name: z.string().max(100).optional(),
  role: z.enum(['admin', 'operator', 'member']).optional(),
});

export const loginSchema = z.object({
  username: z.string().min(1).max(100),
  password: z.string().min(1).max(100),
});

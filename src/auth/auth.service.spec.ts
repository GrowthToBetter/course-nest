import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  const prismaMock = {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  };
  const jwtMock = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: jwtMock },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('should register new user with hashed password', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) => ({ id: 1, ...data }),
    );

    const result = await service.register({
      username: 'johndoe',
      password: 'secret123',
      first_name: 'John',
      last_name: 'Doe',
      role: 'admin',
    });

    expect(result.id).toBe(1);
    expect(result.username).toBe('johndoe');
    const [[createArgs]] = prismaMock.user.create.mock.calls as Array<
      [{ data: { password: string } }]
    >;
    expect(await bcrypt.compare('secret123', createArgs.data.password)).toBe(
      true,
    );
  });

  it('should reject duplicate username on register', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 1, username: 'dup' });

    await expect(
      service.register({
        username: 'dup',
        password: 'secret123',
        first_name: 'Dup',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('should login and return JWT access token', async () => {
    const password = await bcrypt.hash('secret123', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 1,
      username: 'johndoe',
      password,
      first_name: 'John',
      last_name: 'Doe',
      role: 'admin',
    });
    jwtMock.signAsync.mockResolvedValue('signed-jwt-token');

    const result = await service.login({
      username: 'johndoe',
      password: 'secret123',
    });

    expect(result.access_token).toBe('signed-jwt-token');
  });

  it('should reject invalid password on login', async () => {
    const password = await bcrypt.hash('secret123', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 1,
      username: 'johndoe',
      password,
      first_name: 'John',
      last_name: 'Doe',
      role: 'admin',
    });

    await expect(
      service.login({ username: 'johndoe', password: 'wrongpassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});

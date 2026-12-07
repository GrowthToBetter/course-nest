import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from './user.service';
import { ValidationService } from '../../validation/validation/validation.service';

describe('UserService', () => {
  let service: UserService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [UserService, ValidationService],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  it('should be able to say hello', () => {
    const response = service.sayHello('Eko');
    expect(response).toBe('Hello Eko');
  });
});

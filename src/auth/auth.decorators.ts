import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { User } from '@prisma/client';
import { Request } from 'express';

export const AuthRequired = Reflector.createDecorator<boolean>();
export const Roles = Reflector.createDecorator<string[]>();

export const Auth = createParamDecorator(
  (data: unknown, context: ExecutionContext) => {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: User }>();
    return request.user;
  },
);

import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  HttpException,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Redirect,
  Req,
  Res,
  UseFilters,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { UserService } from './user.service';
import { Connection } from '../connection/connection';
import { MailService } from '../mail/mail.service';
import { UserRepository } from '../user-repository/user-repository';
import { MemberService } from '../member/member.service';
import { User } from '@prisma/client';
import { ValidationFilter } from '../../validation/validation.filter';
import {
  LoginUserRequest,
  loginUserRequestValidation,
} from '../../model/login.model';
import { ValidationPipe } from '../../validation/validation.pipe';
import { TimeInterceptor } from '../../time/time.interceptor';
import { Auth } from '../../auth/auth.decorator';
import { Roles } from '../../role/roles.decorator';

@Controller('/api/users')
export class UserController {
    constructor(
        private service: UserService,
        private connection: Connection,
        private mailService: MailService,
        @Inject('EmailService') private emailService: MailService,
        private userRepository: UserRepository,
        private memberService: MemberService,
    ) {}

    @Get('/current')
    @Roles(['admin', 'operator'])
    current(@Auth() user: User): Record<string, any> {
        return {
            data: `Hello ${user.first_name} ${user.last_name}`,
        };
    }

    @UsePipes(new ValidationPipe(loginUserRequestValidation))
    @UseFilters(ValidationFilter)
    @Post('/login')
    @Header('Content-Type', 'application/json')
    @UseInterceptors(TimeInterceptor)
    login(@Body() request: LoginUserRequest) {
        return {
            data: `Hello ${request.username}`,
        };
    }

    @Get('/connection')
    async getConnection(): Promise<string> {
        this.mailService.send();
        this.emailService.send();

        console.info(this.memberService.getConnectionName());
        this.memberService.sendEmail();

        return await Promise.resolve(this.connection.getName() ?? '');
    }

    @Get('/create')
    async create(
        @Query('first_name') firstName: string,
        @Query('last_name') lastName: string,
    ): Promise<User> {
        if (!firstName) {
            throw new HttpException(
                {
                    code: 400,
                    errors: 'first_name is required',
                },
                400,
            );
        }
        return this.userRepository.save(firstName, lastName);
    }

    @Get('/view/hello')
    viewHello(@Query('name') name: string, @Res() response: Response) {
        response.render('index.html', {
            title: 'Template Engine',
            name: name,
        });
    }

    @Get('/set-cookie')
    setCookie(@Query('name') name: string, @Res() response: Response) {
        response.cookie('name', name);
        response.status(200).send('Success Set Cookie');
    }

    @Get('/get-cookie')
    getCookie(@Req() request: Request): string {
        return request.cookies['name'] as string;
    }

    @Get('sample')
    @Header('Content-Type', 'application/json')
    @HttpCode(200)
    getSample(): Record<string, string> {
        return { message: "GET" };
    }

    @Get('redirect')
    @Redirect()
    redirect() {
        return { url: 'https://www.google.com', statusCode: 302 };
    }

    @Get('/hello')
    async sayHello(@Query('name') name: string): Promise<string> {
        return await Promise.resolve(this.service.sayHello(name));
    }

    @Get('/query')
    getByQuery(
        @Query('name') name: string,
        @Query('age') age: number,
    ) {
        return "GET BY name: " + (name ?? "undefined") + ", age: " + (age ?? "undefined");
    }

    @Get('/:id')
    getById(@Param('id', ParseIntPipe) id: number): string {
        return `GET BY ID: ${id}`;
    }

    @Post()
    post(): string {
        return "POST";
    }

    @Get()
    async get(): Promise<string> {
        return await Promise.resolve("GET");
    }
}

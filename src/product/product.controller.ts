import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseFilters,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ProductService } from './product.service';
import {
  CreateProductRequest,
  createProductValidation,
  Product,
  UpdateProductRequest,
  updateProductValidation,
} from '../model/product.model';
import { ValidationPipe } from '../validation/validation.pipe';
import { ValidationFilter } from '../validation/validation.filter';
import { TimeInterceptor } from '../time/time.interceptor';
import { Auth } from '../auth/auth.decorator';
import { Roles } from '../role/roles.decorator';
import { User } from '@prisma/client';

@Controller('/api/products')
@UseInterceptors(TimeInterceptor)
export class ProductController {
  constructor(private productService: ProductService) {}

  @Get()
  @Header('Content-Type', 'application/json')
  @HttpCode(200)
  findAll(): { data: Product[] } {
    return {
      data: this.productService.findAll(),
    };
  }

  @Get('/:id')
  @Header('Content-Type', 'application/json')
  @HttpCode(200)
  findById(@Param('id', ParseIntPipe) id: number): { data: Product } {
    return {
      data: this.productService.findById(id),
    };
  }

  @Post()
  @Roles(['admin', 'operator'])
  @UseFilters(ValidationFilter)
  @UsePipes(new ValidationPipe(createProductValidation))
  @Header('Content-Type', 'application/json')
  create(
    @Body() request: CreateProductRequest,
    @Auth() user: User,
  ): { data: Product } {
    return {
      data: this.productService.create(request, user.first_name),
    };
  }

  @Put('/:id')
  @Roles(['admin', 'operator'])
  @UseFilters(ValidationFilter)
  @UsePipes(new ValidationPipe(updateProductValidation))
  @Header('Content-Type', 'application/json')
  @HttpCode(200)
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() request: UpdateProductRequest,
  ): { data: Product } {
    return {
      data: this.productService.update(id, request),
    };
  }

  @Delete('/:id')
  @Roles(['admin'])
  @Header('Content-Type', 'application/json')
  @HttpCode(200)
  delete(@Param('id', ParseIntPipe) id: number): { data: boolean } {
    return {
      data: this.productService.delete(id),
    };
  }
}

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { Auth, Roles } from '../auth/auth.decorators';
import { TimeInterceptor } from '../common/time.interceptor';
import { ValidationPipe } from '../common/validation.pipe';
import { WebResponse } from '../common/web.response';
import {
  CreateProductDto,
  createProductSchema,
  ProductResponse,
  UpdateProductDto,
  updateProductSchema,
} from './product.dto';
import { ProductService } from './product.service';

@ApiTags('Products')
@Controller('/api/products')
@UseInterceptors(TimeInterceptor)
export class ProductController {
  constructor(private productService: ProductService) {}

  @Get()
  @ApiQuery({ name: 'name', required: false, type: String })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'size', required: false, type: Number })
  search(
    @Query() query: Record<string, unknown>,
  ): Promise<WebResponse<ProductResponse[]>> {
    return this.productService.search(query);
  }

  @Get('/:id')
  async findById(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WebResponse<ProductResponse>> {
    return { data: await this.productService.findById(id) };
  }

  @Post()
  @ApiBearerAuth()
  @Roles(['admin', 'operator'])
  @UsePipes(new ValidationPipe(createProductSchema))
  async create(
    @Body() body: CreateProductDto,
    @Auth() user: User,
  ): Promise<WebResponse<ProductResponse>> {
    return { data: await this.productService.create(body, user.id) };
  }

  @Put('/:id')
  @ApiBearerAuth()
  @Roles(['admin', 'operator'])
  @UsePipes(new ValidationPipe(updateProductSchema))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateProductDto,
  ): Promise<WebResponse<ProductResponse>> {
    return { data: await this.productService.update(id, body) };
  }

  @Delete('/:id')
  @ApiBearerAuth()
  @Roles(['admin'])
  async delete(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<WebResponse<boolean>> {
    return { data: await this.productService.delete(id) };
  }
}

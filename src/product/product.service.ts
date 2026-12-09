import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { WebResponse } from '../common/web.response';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProductDto,
  ProductResponse,
  searchProductSchema,
  UpdateProductDto,
} from './product.dto';

const userSelect = {
  id: true,
  username: true,
  first_name: true,
  last_name: true,
};

@Injectable()
export class ProductService {
  constructor(private prisma: PrismaService) {}

  async search(
    query: Record<string, unknown>,
  ): Promise<WebResponse<ProductResponse[]>> {
    const { name, minPrice, maxPrice, page, size } =
      searchProductSchema.parse(query);

    const where: Prisma.ProductWhereInput = {
      ...(name ? { name: { contains: name, mode: 'insensitive' } } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? { price: { gte: minPrice, lte: maxPrice } }
        : {}),
    };

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip: (page - 1) * size,
        take: size,
        orderBy: { id: 'desc' },
        include: { user: { select: userSelect } },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      paging: {
        current_page: page,
        size,
        total_page: Math.ceil(total / size),
      },
    };
  }

  async findById(id: number): Promise<ProductResponse> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { user: { select: userSelect } },
    });

    if (!product) {
      throw new NotFoundException('Product is not found');
    }

    return product;
  }

  async create(dto: CreateProductDto, userId: number): Promise<ProductResponse> {
    return this.prisma.product.create({
      data: { ...dto, user_id: userId },
      include: { user: { select: userSelect } },
    });
  }

  async update(id: number, dto: UpdateProductDto): Promise<ProductResponse> {
    await this.findById(id);
    return this.prisma.product.update({
      where: { id },
      data: dto,
      include: { user: { select: userSelect } },
    });
  }

  async delete(id: number): Promise<boolean> {
    await this.findById(id);
    await this.prisma.product.delete({ where: { id } });
    return true;
  }
}

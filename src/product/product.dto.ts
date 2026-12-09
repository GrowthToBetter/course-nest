import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export class ProductResponse {
  id: number;
  name: string;
  price: number;
  stock: number;
  user_id: number;
  created_at: Date;
  updated_at: Date;
  user?: {
    id: number;
    username: string | null;
    first_name: string;
    last_name: string | null;
  };
}

export class CreateProductDto {
  @ApiProperty({ example: 'Mechanical Keyboard' })
  name: string;

  @ApiProperty({ example: 750000 })
  price: number;

  @ApiProperty({ example: 10 })
  stock: number;
}

export class UpdateProductDto {
  @ApiPropertyOptional({ example: 'Mechanical Keyboard Pro' })
  name?: string;

  @ApiPropertyOptional({ example: 850000 })
  price?: number;

  @ApiPropertyOptional({ example: 15 })
  stock?: number;
}

export const createProductSchema = z.object({
  name: z.string().min(3).max(100),
  price: z.number().int().positive(),
  stock: z.number().int().min(0),
});

export const updateProductSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  price: z.number().int().positive().optional(),
  stock: z.number().int().min(0).optional(),
});

export const searchProductSchema = z.object({
  name: z.string().min(1).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(10),
});

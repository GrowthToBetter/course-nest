import { z } from 'zod';

export class Product {
  id: number;
  name: string;
  price: number;
  stock: number;
  createdBy?: string;
}

export class CreateProductRequest {
  name: string;
  price: number;
  stock: number;
}

export class UpdateProductRequest {
  name?: string;
  price?: number;
  stock?: number;
}

export const createProductValidation = z.object({
  name: z.string().min(3).max(100),
  price: z.number().positive(),
  stock: z.number().int().min(0),
});

export const updateProductValidation = z.object({
  name: z.string().min(3).max(100).optional(),
  price: z.number().positive().optional(),
  stock: z.number().int().min(0).optional(),
});

import { HttpException, Injectable } from '@nestjs/common';
import { ProductRepository } from './product.repository';
import {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from '../model/product.model';

@Injectable()
export class ProductService {
  constructor(private productRepository: ProductRepository) {}

  findAll(): Product[] {
    return this.productRepository.findAll();
  }

  findById(id: number): Product {
    const product = this.productRepository.findById(id);
    if (!product) {
      throw new HttpException(
        {
          code: 404,
          errors: 'Product is not found',
        },
        404,
      );
    }
    return product;
  }

  create(request: CreateProductRequest, createdBy?: string): Product {
    return this.productRepository.create(request, createdBy);
  }

  update(id: number, request: UpdateProductRequest): Product {
    const product = this.productRepository.update(id, request);
    if (!product) {
      throw new HttpException(
        {
          code: 404,
          errors: 'Product is not found',
        },
        404,
      );
    }
    return product;
  }

  delete(id: number): boolean {
    const deleted = this.productRepository.delete(id);
    if (!deleted) {
      throw new HttpException(
        {
          code: 404,
          errors: 'Product is not found',
        },
        404,
      );
    }
    return true;
  }
}

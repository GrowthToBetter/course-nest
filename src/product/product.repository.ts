import { Injectable } from '@nestjs/common';
import {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from '../model/product.model';

@Injectable()
export class ProductRepository {
  private products: Product[] = [];
  private currentId = 1;

  findAll(): Product[] {
    return this.products;
  }

  findById(id: number): Product | undefined {
    return this.products.find((product) => product.id === id);
  }

  create(data: CreateProductRequest, createdBy?: string): Product {
    const product: Product = {
      id: this.currentId++,
      name: data.name,
      price: data.price,
      stock: data.stock,
      createdBy,
    };
    this.products.push(product);
    return product;
  }

  update(id: number, data: UpdateProductRequest): Product | undefined {
    const product = this.findById(id);
    if (!product) {
      return undefined;
    }
    if (data.name !== undefined) {
      product.name = data.name;
    }
    if (data.price !== undefined) {
      product.price = data.price;
    }
    if (data.stock !== undefined) {
      product.stock = data.stock;
    }
    return product;
  }

  delete(id: number): boolean {
    const index = this.products.findIndex((product) => product.id === id);
    if (index === -1) {
      return false;
    }
    this.products.splice(index, 1);
    return true;
  }
}

import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

export interface CustomerJwtPayload {
  sub: number;
  email: string;
  type: 'customer';
}

export interface AdminJwtPayload {
  sub: number;
  email: string;
  role: 'super_admin' | 'manager' | 'inventory_staff';
  type: 'admin';
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signCustomerToken(payload: CustomerJwtPayload): string {
  const options: SignOptions = { expiresIn: env.jwt.expiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.jwt.secret, options);
}

export function verifyCustomerToken(token: string): CustomerJwtPayload {
  return jwt.verify(token, env.jwt.secret) as unknown as CustomerJwtPayload;
}

export function signAdminToken(payload: AdminJwtPayload): string {
  const options: SignOptions = { expiresIn: env.jwt.adminExpiresIn as SignOptions['expiresIn'] };
  return jwt.sign(payload, env.jwt.adminSecret, options);
}

export function verifyAdminToken(token: string): AdminJwtPayload {
  return jwt.verify(token, env.jwt.adminSecret) as unknown as AdminJwtPayload;
}

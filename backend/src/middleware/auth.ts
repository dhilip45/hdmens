import { NextFunction, Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import { getPool } from '../config/database';
import { verifyAdminToken, verifyCustomerToken } from '../utils/auth';
import { AppError } from '../utils/errors';

export interface AuthenticatedCustomer {
  id: number;
  customerCode: string;
  fullName: string;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
}

export interface AuthenticatedAdmin {
  id: number;
  fullName: string;
  email: string;
  role: 'super_admin' | 'manager' | 'inventory_staff';
}

declare global {
  namespace Express {
    interface Request {
      customer?: AuthenticatedCustomer;
      admin?: AuthenticatedAdmin;
    }
  }
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

export async function authenticateCustomer(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED'));
    }

    const decoded = verifyCustomerToken(token);
    if (decoded.type !== 'customer') {
      return next(new AppError('Invalid customer token.', 401, 'INVALID_TOKEN'));
    }

    const [rows] = await getPool().query<RowDataPacket[]>(
      'SELECT id, customer_code, full_name, email, phone, status FROM users WHERE id = ? LIMIT 1',
      [decoded.sub]
    );

    if (rows.length === 0) {
      return next(new AppError('Account not found.', 401, 'UNAUTHORIZED'));
    }

    const user = rows[0];
    if (user.status !== 'active') {
      return next(new AppError('Your account is currently deactivated. Please contact support.', 403, 'ACCOUNT_INACTIVE'));
    }

    req.customer = {
      id: user.id,
      customerCode: user.customer_code,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      status: user.status,
    };
    return next();
  } catch {
    return next(new AppError('Session expired or invalid token. Please log in again.', 401, 'INVALID_TOKEN'));
  }
}

export async function authenticateAdmin(req: Request, _res: Response, next: NextFunction) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Admin authentication required.', 401, 'ADMIN_UNAUTHORIZED'));
    }

    const decoded = verifyAdminToken(token);
    if (decoded.type !== 'admin') {
      return next(new AppError('Invalid admin credentials.', 403, 'FORBIDDEN'));
    }

    const [rows] = await getPool().query<RowDataPacket[]>(
      'SELECT id, full_name, email, role, is_active FROM admin_users WHERE id = ? LIMIT 1',
      [decoded.sub]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      return next(new AppError('Admin account is inactive or not found.', 403, 'ADMIN_FORBIDDEN'));
    }

    req.admin = {
      id: rows[0].id,
      fullName: rows[0].full_name,
      email: rows[0].email,
      role: rows[0].role,
    };
    return next();
  } catch {
    return next(new AppError('Admin session expired or invalid.', 401, 'ADMIN_TOKEN_INVALID'));
  }
}

export function requireAdminRoles(...roles: Array<AuthenticatedAdmin['role']>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.admin) {
      return next(new AppError('Admin authentication required.', 401, 'ADMIN_UNAUTHORIZED'));
    }
    if (roles.length > 0 && !roles.includes(req.admin.role)) {
      return next(new AppError('Insufficient permissions for this action.', 403, 'FORBIDDEN'));
    }
    return next();
  };
}

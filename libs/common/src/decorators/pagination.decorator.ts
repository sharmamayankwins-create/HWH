// common/decorators/pagination.decorator.ts
import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Interface for pagination parameters extracted from request body.
 */
export interface PaginationParams {
  /** Current page number (parsed as integer, or null if not provided) */
  page: number | null;
  /** Number of items per page (parsed as integer, or null if not provided) */
  limit: number | null;
  /** Field to sort by (default: 'createdAt') */
  sortField?: string;
  /** Sort order ('asc' or 'desc', default: 'desc') */
  sortOrder?: 'asc' | 'desc';
}

/**
 * Custom decorator to extract pagination parameters from request body.
 *
 * @returns PaginationParams object with page, limit, sortField, and sortOrder.
 */
export const Pagination = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): PaginationParams | {} => {
    const request = ctx.switchToHttp().getRequest();
    const { page, limit, sortField = "createdAt", sortOrder = 'desc' } = request.body;

    return {
      page: page ? parseInt(page as string) : null,
      limit: limit ? parseInt(limit as string) : null,
      sortField: sortField as string,
      sortOrder: sortOrder,
    };
  },
);

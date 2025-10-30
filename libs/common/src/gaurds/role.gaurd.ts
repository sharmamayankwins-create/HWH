import {
  Injectable,
  CanActivate,
  ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/role.decorator'; // Custom decorator to define roles
import { ErrorMessages, Roles, StatusCodeEnum } from '../enums';
import { RpcException } from '@nestjs/microservices';
import { IS_PUBLIC_KEY } from '../decorators/skip-auth.decorator';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

   canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
    ]);
    if (isPublic) return true; // skip guard

    const requiredRoles = this.reflector.getAllAndOverride<Roles[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) return true;

    // Use RPC context for microservices
    const rpcContext = context.switchToRpc().getContext();
    const user = rpcContext.user;

    const hasRole = requiredRoles.some(role => user.roleNames.includes(role));
    if (!hasRole) {
     throw new RpcException({
            statusCode: StatusCodeEnum.UNAUTHORIZED,
            message: ErrorMessages['en'].NO_PERMISSION,
    });
    }
    return true;
  }
}





import { BadRequestException, ForbiddenException, InternalServerErrorException, NotFoundException, UnauthorizedException } from "@nestjs/common";

export function handleRpcError(error: any): never {
    const defaultMessage = 'Something went wrong!';
    
    console.error('handleRpcError raw error:', JSON.stringify(error, null, 2));
  
    // If error has a nested "error" object (common in RpcException responses)
    const rpcError = error ? (error.error || error) : null;
  
    const code = rpcError?.code;
    const message = rpcError?.message || defaultMessage;
  
    switch (code) {
      case 'BAD_REQUEST':
        throw new BadRequestException({ status: false, message });
      case 'UNAUTHORIZED':
        throw new UnauthorizedException({ status: false, message });
      case 'NOT_FOUND':
        throw new NotFoundException({ status: false, message });
      case 'FORBIDDEN':
        throw new ForbiddenException({ status: false, message });
      default:
        throw new InternalServerErrorException({
          status: false,
          message,
          details: rpcError,
        });
    }
  }
  
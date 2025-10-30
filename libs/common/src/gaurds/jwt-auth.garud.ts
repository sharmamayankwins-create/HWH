import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Reflector } from '@nestjs/core';
import {
  ClientProxy,
  ClientProxyFactory,
  RpcException,
  Transport,
} from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { Common, ErrorMessages, StatusCodeEnum } from '../enums';
import { firstValueFrom } from 'rxjs';
import { IS_PUBLIC_KEY } from '../decorators/skip-auth.decorator';
 
@Injectable()
export class JwtAuthGuard implements CanActivate {
  private userClient: ClientProxy;
 
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
     private readonly reflector: Reflector,
  ) {
    // Initialize the client proxy for user microservice using env values
    this.userClient = ClientProxyFactory.create({
      transport: Transport.REDIS,
      options: {
        host: this.configService.get<string>('REDIS_HOST'),
        port: this.configService.get<number>('REDIS_PORT'),
      },
    });
  }
 
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
      if (isPublic) return true; // skip guard
      
    const rpcContext = context.switchToRpc().getContext();
    const data = context.switchToRpc().getData();
 
 
    const headers = data?.headers || {};
    const body = data?.body || {};
 
    // Step 1: Validate JWT Token
    const token = this.extractTokenFromHeader(headers);
 
    if (!token) {
      throw new RpcException({
        statusCode: StatusCodeEnum.UNAUTHORIZED,
        message: ErrorMessages[Common.DEFAULT_LANG]?.MISSING_AUTHENTICATION_TOKEN,
      });
    }
 
    let decodedUser: any;
    try {
      decodedUser = this.jwtService.verify(token);
    } catch (error) {
      throw new RpcException({
        statusCode: StatusCodeEnum.UNAUTHORIZED,
        message: ErrorMessages[Common.DEFAULT_LANG]?.INVALID_AUTHENTICATION_TOKEN,
      });
    }
 
    // Step 2: Fetch user details from the user microservice
    let userData: any;
    try {
      userData = await firstValueFrom(
        this.userClient.send('getAuthenticatedUserDetail', {
          id: decodedUser.userId,
        }),
      );
 
      if (!userData) {
        throw new RpcException({
          statusCode: StatusCodeEnum.UNAUTHORIZED,
          message: ErrorMessages[Common.DEFAULT_LANG].USER_NOT_FOUND,
        });
      }
    } catch (error) {
      throw new RpcException({
        statusCode: StatusCodeEnum.INTERNAL_SERVER_ERROR,
        message: ErrorMessages[Common.DEFAULT_LANG]?.USER_NOT_FOUND,
      });
    }
 
    // Step 2: Validate Accept-Language Header
    const language =
      headers['accept-language'] ||
      headers['Accept-Language'] ||
      Common.DEFAULT_LANG;
 
    if (!this.isValidLanguage(language)) {
      throw new RpcException({
        statusCode: StatusCodeEnum.UNAUTHORIZED,
        message: ErrorMessages[Common.DEFAULT_LANG].INVALID_ACCEPT_LANGUAGE_HEADER,
      });
    }
 
    // Attach user data and language to the RPC context
    rpcContext.user = {
      ...decodedUser, // JWT payload
      ...userData,
      lang: language,
      langCode:language // Adding language in context
    };
 
    return true;
  }
 
  private extractTokenFromHeader(headers: any): string | null {
    if (!headers) {
      throw new RpcException({
        statusCode: StatusCodeEnum.UNAUTHORIZED,
        message: ErrorMessages[Common.DEFAULT_LANG]?.MISSING_HEADER,
      });
    }
 
    const authHeader = headers.authorization || headers.Authorization;
 
    if (
      !authHeader ||
      typeof authHeader !== 'string' ||
      !authHeader.startsWith('Bearer ')
    ) {
      return null;
    }
 
    return authHeader.split(' ')[1];
  }
 
  private isValidLanguage(language: string): boolean {
    const allowedLanguages = ['en', 'es']; // extend as needed
    return allowedLanguages.includes(language.toLowerCase());
  }
}
import * as jwt from 'jsonwebtoken';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface SignJwtPayload {
  [key: string]: any;
}

@Injectable()
export class CustomJwtService {
  private readonly secret: string;
  private readonly tokenExpiresIn: string;
  private readonly refreshTokenExpiresIn: string;

  constructor(private readonly configService: ConfigService) {
    this.secret = this.configService.get<string>('JWT_SECRET', 'JWTSecretForHWH@12345!');
    this.tokenExpiresIn = this.configService.get<string>('TOKEN_EXPIRE_IN', '24h');
    this.refreshTokenExpiresIn = this.configService.get<string>('REFRESH_TOKEN_EXPIRE_IN', '7d');
  }

  // Generic Token Generator
  private async signToken(payload: SignJwtPayload, expiresIn: string): Promise<string> {
    try {
      return jwt.sign(payload, this.secret, { expiresIn });
    } catch (error) {
      throw new Error('Error generating JWT token', error);
    }
  }

  // Generate Access Token
  async generateToken(payload: SignJwtPayload): Promise<string> {
    return this.signToken(payload, this.tokenExpiresIn);
  }

  // Generate Refresh Token
  async generateRefreshToken(payload: SignJwtPayload): Promise<string> {
    return this.signToken(payload, this.refreshTokenExpiresIn);
  }

  // Generate User Token (Optional override of expiresIn)
  async generateUserToken(payload: SignJwtPayload, expiresIn: string = '1h'): Promise<string> {
    return this.signToken(payload, expiresIn);
  }

  // Verify Token
  async verifyToken(token: string): Promise<any> {
    try {
      return jwt.verify(token, this.secret);
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}

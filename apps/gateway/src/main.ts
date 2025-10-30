import { NestFactory } from '@nestjs/core';
import { ApiGatewayModule } from './gateway.module';
import { ConfigService } from '@nestjs/config';
import session from 'express-session';
import passport from 'passport';

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);
  const configService = app.get(ConfigService);

  const port = configService.get<number>('PORT') || 3000;
  const sessionSecret = configService.get<string>('SESSION_SECRET') || 'supersecret';

  if (!sessionSecret) {
    console.warn(
      '⚠️SESSION_SECRET is not properly set!',
    );
  }

  app.use(
    session({
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: configService.get<string>('NODE_ENV') === 'production', // only secure in prod
        httpOnly: true,
        maxAge: 1000 * 60 * 60, // 1 hour
      },
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());


  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true, // important if you're using cookies / sessions
  });

  await app.listen(`${port}`);
  console.log(`🚀 API Gateway is running on PORT: ${port}`);
}
void bootstrap();


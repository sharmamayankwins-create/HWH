import Stripe from 'stripe';
import { Injectable } from '@nestjs/common';
import { ILoginUserData } from '../interface';
import { RpcException } from '@nestjs/microservices';
import { StatusCodeEnum } from '../enums';

@Injectable()
export class StripeService {
  private stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
    apiVersion:'2023-10-16' as any, 
  });

  async chargeCustomer(
    loginUser: ILoginUserData,
    amount: number,
    currency: string,
    sourceToken: string,
    description: string,
  ) {
    try {
      const token = await this.stripe.tokens.retrieve(sourceToken);
      if (!token || !token.card) {
        throw new Error('Invalid token provided');
      }

      const { firstName, lastName, email, stripeCustomerId } = loginUser;
      let customerId = stripeCustomerId;

      if (!customerId) {
        // If no customer exists, create new one
        const customer = await this.stripe.customers.create({
          name: token.card.name || `${firstName} ${lastName}`,
          email,
          // source: sourceToken,
        });

        customerId = customer.id;
      }

      // Step 2: Create a payment method from the token
      const paymentMethod = await this.stripe.paymentMethods.create({
        type: 'card',
        card: { token: sourceToken },
        billing_details: {
          name: `${firstName} ${lastName}`,
          email,
        },
      });

      // Step 3: Attach payment method to customer
      await this.stripe.paymentMethods.attach(paymentMethod.id, {
        customer: customerId,
      });

      // Step 4: Set default payment method (optional but recommended)
      await this.stripe.customers.update(customerId, {
        invoice_settings: {
          default_payment_method: paymentMethod.id,
        },
      });

      // Step 5: Create a PaymentIntent using the PaymentMethod
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount,
        currency,
        customer: customerId,
        payment_method: paymentMethod.id,
        description,
        confirm: true,
        // confirmation_method: 'automatic',
        automatic_payment_methods: {
          enabled: true,
          allow_redirects: 'never',
        },
      });
      return {
        status: 'succeeded',
        paymentIntentData: paymentIntent,

      };

    } catch (error: any) {
      if (error.type === 'StripeCardError' || error.raw?.code) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          code: error.raw?.code || error.code,
          message: error.message || 'Payment failed due to card error.',
        });
      }
      if (error.raw?.code) {
        throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          code: error.raw.code,
          message: error.raw.message,
        });
      }
      throw new RpcException({
        statusCode: StatusCodeEnum.BAD_REQUEST,
        message: 'Payment failed. Please try again.',
      });
    }
  }
}

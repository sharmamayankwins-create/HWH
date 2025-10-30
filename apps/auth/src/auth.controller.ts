import { Controller, UsePipes } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import {
  ForgetPasswordDto,
  LoginUserDto,
  RefreshTokenDto,
  RegisterUserDto,
  ResetPasswordDto,
  socialLoginDto,
  VerifyEmailDto,
} from './dto/auth.dto';
import {
  sendResponse,
  ResponseMessages,
  JoiValidationPipe,
  Common,
} from '@app/common';
import {
  forgotPassword,
  loginUser,
  refreshToken,
  registerUser,
  resetPassword,
  socialLoginSchema,
  verifyEmail,
} from './validation/auth.validation';

/**
 * AuthController - Handles authentication-related operations for the microservice.
 * This controller does not handle HTTP requests directly.
 * Instead, it listens for messages from the Redis message broker
 * and communicates with the API Gateway.
 */
@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Listens to the `register` event for user registration.
   * @param registerUserDto - User registration details received from the API Gateway.
   * @returns A structured response with success or failure message.s
   */
  @MessagePattern('register')
  @UsePipes(new JoiValidationPipe(registerUser))
  async register(@Payload() registerUserDto: RegisterUserDto) {
    await this.authService.register(registerUserDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.REGISTER_SUCCESS,
    );
  }

  /**
   * Listens to the `verify email` event for verification of email`
   * @param verifyEmailDto - User verifyEmail.
   * @returns A structured response with success or failure message.
   */
  @MessagePattern('verify-email')
  @UsePipes(new JoiValidationPipe(verifyEmail))
  async verifyEmail(@Payload() verifyEmailDto: VerifyEmailDto) {
    await this.authService.verifyEmail(verifyEmailDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.EMAIL_VERIFIED_SUCCESSFULLY,
    );
  }

  /**
   * Listens to the `login` event for user login.
   * @param loginUserDto - User login cred.
   * @returns A structured response with success or failure message.
   */
  @MessagePattern('login')
  @UsePipes(new JoiValidationPipe(loginUser))
  async login(@Payload() loginUserDto: LoginUserDto) {
    const responseData = await this.authService.login(loginUserDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.LOGIN_SUCCESS,
      responseData,
    );
  }

  /**
   * Listens to the `forgetPassword` event .
   * @param forgetPasswordDto - User forget password cred.
   * @returns A structured response with success or failure message.
   */
  @MessagePattern('forgot-password')
  @UsePipes(new JoiValidationPipe(forgotPassword))
  async forgetPassword(@Payload() forgetPasswordDto: ForgetPasswordDto) {
    await this.authService.forgotPassword(forgetPasswordDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.FORGOT_EMAIL_SEND_SUCCESS,
    );
  }
  /**
   * Listens to the `resetPassword` event for reset password.
   * @param resetPasswordDto - User resetPassword cred.
   * @returns A structured response with success or failure message.
   */
  @MessagePattern('reset-password')
  @UsePipes(new JoiValidationPipe(resetPassword))
  async resetPassword(@Payload() resetPasswordDto: ResetPasswordDto) {
    await this.authService.resetPassword(resetPasswordDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.PASSWORD_RESET_SUCCESSFULLY,
    );
  }

  /**
   * Listens to the `refresh token` event to refresh token`
   * @param refreshTokenDto -Refresh token.
   * @returns A structured response with success or failure message.
   */
  @MessagePattern('refresh-token')
  @UsePipes(new JoiValidationPipe(refreshToken))
  async refreshToken(@Payload() refreshTokenDto: RefreshTokenDto) {
    const responseData = await this.authService.refreshToken(refreshTokenDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.TOKEN_VERIFIED_SUCCESSFULLY,
      responseData,
    );
  }
  
  /**
   * Listens to the `social-login` event for social media login.
   * This method is used to handle check if token provided in the request is valid or not if valid returns user data.
   * @param socialLoginDto - token
   * @returns A structured response with success or failure message.
   */
  @MessagePattern('social-login')
  @UsePipes(new JoiValidationPipe(socialLoginSchema))
  async socialLogin(@Payload() socialLoginDto: socialLoginDto) {
    const responseData = await this.authService.socialLoginTokenValidate(socialLoginDto);
    return sendResponse(
      true,
      ResponseMessages[Common.DEFAULT_LANG]?.LOGIN_SUCCESS,
      responseData,
    );
  }

  // @MessagePattern('validate-invitaion-link') // validate the invite link
  //   async validateInvitaitonLink(
  //     @Payload() validateInviteDto: ValidateInviteDto,
  //   ) {
  //     const result = await this.assessmentService.validateInvitationLink(
  //       validateInviteDto,
  //     );
  //     return sendResponse(
  //       true,
  //       ResponseMessages["en"]?.INVITAION_FETCHED_SUCCESS,
  //       result,
  //     );
  // }
}

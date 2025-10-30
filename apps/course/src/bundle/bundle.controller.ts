import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { BundleService } from './bundle.service';
import { 
  CreateBundleDto, 
  DeleteBundleDto, 
  GetBundleDetailDto, 
  ListBundleDto, 
  UpdateBundleDto, 
  UpdateBundleStatusDto
} from './dto/bundle.dto';
import { 
  createBundle, 
  updateBundle, 
  deleteBundle, 
  getBundleDetail, 
  listBundle, 
  updateBundleStatus
} from './validations/bundle.validation';
import { 
  BundleStatus,
  HasRoles, 
  IContext, 
  JoiValidationPipe, 
  JwtAuthGuard, 
  Pagination, 
  PaginationParams, 
  ResponseMessages, 
  RoleGuard, 
  Roles, 
  sendResponse 
} from '@app/common';

@Controller('bundle')
@UseGuards(JwtAuthGuard, RoleGuard)
export class BundleController {
  constructor(private readonly bundleService: BundleService) {}

  @HasRoles(Roles.ADMIN,Roles.COACH,Roles.CLIENT)
  @MessagePattern('bundle-list')
  @UsePipes(new JoiValidationPipe(listBundle))
  async getBundleList(
    @Payload() getBundleListDto: ListBundleDto,
    @Pagination() pagination: PaginationParams,
    @Ctx() context: IContext
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.bundleService.bundleList(
      getBundleListDto,
      pagination,
      context?.user
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.BUNDLE_LIST_FOUND,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-bundle')
  @UsePipes(new JoiValidationPipe(createBundle))
  async createBundle(
    @Payload() createBundleDto: CreateBundleDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.bundleService.createBundle(createBundleDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.BUNDLE_CREATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-bundle-detail')
  @UsePipes(new JoiValidationPipe(getBundleDetail))
  async getBundleDetailById(
    @Payload() getBundleDetailDto: GetBundleDetailDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.bundleService.getBundleDetailById(
      getBundleDetailDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.BUNDLE_FOUND_SUCCESS,
      result,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-bundle')
  @UsePipes(new JoiValidationPipe(updateBundle))
  async updateBundle(
    @Payload() updateBundleDto: UpdateBundleDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.bundleService.updateBundle(updateBundleDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.BUNDLE_UPDATED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-bundle')
  @UsePipes(new JoiValidationPipe(deleteBundle))
  async deleteBundle(
    @Payload() deleteBundleDto: DeleteBundleDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.bundleService.deleteBundle(deleteBundleDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.BUNDLE_DELETED_SUCCESS,
    );
  }

  @HasRoles(Roles.ADMIN)
      @MessagePattern('update-bundle-status')
      @UsePipes(new JoiValidationPipe(updateBundleStatus))
      async toggleStatus(
        @Payload() updateBundleStatusDto: UpdateBundleStatusDto,
        @Ctx() context: IContext,
      ) {
        const langCode = context?.user?.langCode;
        const { status } = updateBundleStatusDto;
        await this.bundleService.updateStatus(updateBundleStatusDto, context?.user);
        let result = ResponseMessages[langCode]?.STATUS_UPDATED_SUCCESS;
            if (status == BundleStatus.DRAFT) {
              result = ResponseMessages[langCode]?.BUNDLE_SAVED_AS_DRAFT;
            } else if (status == BundleStatus.PUBLISHED) {
              result = ResponseMessages[langCode]?.BUNDLE_PUBLISHED_SUCCESS;
            }
            return sendResponse(true, result);
          }


}
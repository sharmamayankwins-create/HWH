import { Controller, UsePipes, UseGuards } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { CategoryService } from './category.service';
import { CreateCategoryDto, CreateDimensionDto, DeleteCategoryDto, DeleteDimensionDto, GetCategoryDetailDto, GetCategoryListDto, GetDimensionDetailDto, GetDimensionsListDto, UpdateCategoryDto, UpdateDimensionDto } from './dto/category.dto';
import { createCategory, deleteCategory, deleteDimension, getCategoryDetail, getCategoryList, getDimensionDetail, getDimensionsList, updateCategory, updateDimension } from './validations/category.validation';
import { HasRoles, IContext, JoiValidationPipe, JwtAuthGuard, Pagination, PaginationParams, ResponseMessages, RoleGuard, Roles, sendResponse } from '@app/common';
import { createDimension } from '../validation/assessment-catgeory.validation';

@Controller('category')
@UseGuards(JwtAuthGuard, RoleGuard)

export class CategoryController {
  constructor(private readonly categoryService: CategoryService) { }

  /**
   * Handles the 'category' message pattern.
   * This function retrieves a list of assessment categories by calling the
   * category service. It extracts the preferred language code from the
   * message context (defaults to Comman.DEFAULT_LANG if not provided) and returns a
   * standardized response with a localized message.
   *
   * @param context - The message context, which contain metadata from JwtAuthGaurd.
   * @returns A structured response.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('category-list')
  @UsePipes(new JoiValidationPipe(getCategoryList))
  async getCategoryList(@Payload() getCategoryListDto: GetCategoryListDto, @Pagination() pagination: PaginationParams, @Ctx() context: IContext) {
    const langCode = context?.user?.langCode;
    let result = await this.categoryService.getCategoryList(getCategoryListDto, pagination, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASESSMENT_CATEGORY_LIST_FOUND,
      result,
    );
  }

  /**
   * Listens to the `get-category` event to retrieve a category by its ID.
   * @param id - The ID of the category to retrieve.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with the category details or an error message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-category-detail')
  @UsePipes(new JoiValidationPipe(getCategoryDetail))
  async getCategoryDetailById(
    @Payload() getCategoryDetailDto: GetCategoryDetailDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.categoryService.getCategoryDetailById(
      getCategoryDetailDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASESSMENT_CATEGORY_FOUND_SUCCESS,
      result,
    );
  }
  
  /**
   * Listens to the `create-category` event to create a new assessment category.
   * @param createCategoryDto - Data transfer object for creating a category.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-category')
  @UsePipes(new JoiValidationPipe(createCategory))
  async createCategory(
    @Payload() createCategoryDto: CreateCategoryDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.categoryService.createCategory(createCategoryDto, context?.user);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASESSMENT_CATEGORY_CREATED_SUCCESS,
    );
  }

  /**
   * Listens to the `update-category` event to update an existing assessment category.
   * @param UpdateCategoryDto - Data transfer object for updating a category.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-category')
  @UsePipes(new JoiValidationPipe(updateCategory))
  async updateCategory(
    @Payload() updateCategoryDto: UpdateCategoryDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.categoryService.updateCategory(updateCategoryDto, context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASESSMENT_CATEGORY_UPDATED_SUCCESS,
    );
  }

  /**
   * Listens to the `delete-category` event to delete an existing assessment category.
   * @param deleteAssessmentCategoryDto - Data transfer object for deleting a category.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-category')
  @UsePipes(new JoiValidationPipe(deleteCategory))
  async deleteCategory(
    @Payload() deleteCategoryDto: DeleteCategoryDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.categoryService.deleteCategory(
      deleteCategoryDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.ASESSMENT_CATEGORY_DELETED_SUCCESS,
    );
  }

  /**
   * Handles the 'listing-dimension' message pattern.
   * This function retrieves a list of dimensions
   * @param getDimensionsListDto - Data transfer object containing search criteria for dimensions.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with the list of dimensions.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('all-dimensions')
  @UsePipes(new JoiValidationPipe(getDimensionsList))
  async getAllDimensions(
    @Payload() getDimensionsListDto: GetDimensionsListDto ,@Pagination() pagination: PaginationParams,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.categoryService.getDimensionList(
      getDimensionsListDto,
      pagination,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.CATEGORY_DIMENSION_FETCHED_SUCCESS,
      result,
    );
  }

  /**
   * Listens to the 'get-dimension' event to reterive a new dimension.
   * @param getDimensionDto - Data transfer object for reterive a dimension.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('get-dimension')
  @UsePipes(new JoiValidationPipe(getDimensionDetail))
  async getDimension(
    @Payload() getDimensionDetailDto: GetDimensionDetailDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    const result = await this.categoryService.getDimensionDetail(getDimensionDetailDto,context?.user,);
    return sendResponse(
      true,
      ResponseMessages[langCode]?.DIMENSION_FOUND_SUCCESS,
      result,
    );
  }

  /**
   * Listens to the 'create-dimension' event to create a new dimension.
   * @param createDimensionDto - Data transfer object for creating a dimension.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('create-dimension')
  @UsePipes(new JoiValidationPipe(createDimension))
  async createDimension(
    @Payload() createDimensionDto: CreateDimensionDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.categoryService.createDimension(
      createDimensionDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.DIMENSIONS_CREATED_SUCCESS,
    );
  }

  /**
   * Listens to the 'update-dimension' event to update a new dimension.
   * @param updateeDimensionDto - Data transfer object for updating a dimension.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('update-dimension')
  @UsePipes(new JoiValidationPipe(updateDimension))
  async updateDimension(
    @Payload() updatDimensionDto: UpdateDimensionDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.categoryService.updateDimension(
      updatDimensionDto,
      context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.DIMENSIONS_UPDATED_SUCCESS,
    );
  }



  /**
   * Listens to the 'delete-dimension' event to create a new dimension.
   * @param deleteDimensionDto - Data transfer object for deleteing of the category a dimension.
   * @param context - The message context, which contains metadata from JwtAuthGuard.
   * @returns A structured response with success or failure message.
   */
  @HasRoles(Roles.ADMIN)
  @MessagePattern('delete-dimension')
  @UsePipes(new JoiValidationPipe(deleteDimension))
  async deleteDimension(
    @Payload() deleteDimensionDto: DeleteDimensionDto,
    @Ctx() context: IContext,
  ) {
    const langCode = context?.user?.langCode;
    await this.categoryService.deleteDimension(deleteDimensionDto,context?.user,
    );
    return sendResponse(
      true,
      ResponseMessages[langCode]?.DIMENSION_DELETED_SUCCESS,
    );
  }
}

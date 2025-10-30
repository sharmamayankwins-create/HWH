import { IsInt, IsOptional } from "class-validator";

//DTOs for get report data 
export class GetReportGraphDataDto {
    @IsOptional()
    @IsInt()
    year?: number;
}
//DTOs for the get revenue 
export class GetRevenueGraphDataDto {
    @IsOptional()
    @IsInt()
    year?: number;
}

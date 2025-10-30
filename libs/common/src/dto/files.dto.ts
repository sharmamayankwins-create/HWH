/**
 * DTO representing an uploaded file.
 */
export class FileDto {
  /** Original file name as uploaded by the user */
  originalname: string;
  /** MIME type of the file (e.g., 'image/png') */
  mimetype: string;
  /** File data as a base64-encoded string */
  buffer: string;
  /** Size of the file in bytes */
  size: number;
}
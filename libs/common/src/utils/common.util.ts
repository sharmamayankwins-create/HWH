import * as bcrypt from 'bcryptjs';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { Common, ErrorMessages, StatusCodeEnum } from '../enums';
import moment from 'moment-timezone';
import { RpcException } from '@nestjs/microservices';

/**
 * Generates a random dummy password containing letters, numbers, and special characters.
 *
 * @returns A Promise that resolves to a randomly generated 8-character password.
 */
export async function generateDummyPassword(): Promise<string> {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
  let password = '';
  for (let i = 0; i < 8; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    password += chars[randomIndex];
  }
  return password;
}

/**
 * Regular expression pattern to validate a MongoDB ObjectId.
 *
 * A valid ObjectId is a 24-character hexadecimal string.
 */
export const objectIdPattern = /^[0-9a-fA-F]{24}$/;

/**
 * Regular expression pattern for date
 */
export const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

export const timePattern = /^([0-1]\d|2[0-3]):([0-5]\d)$/


/**
 * Hashes a plain text password using bcrypt.
 *
 * @param password - The plain text password to be hashed.
 * @returns A Promise that resolves to the hashed password string.
 * @throws An error if hashing fails.
 */
export async function hashPassword(password: string): Promise<string> {
  try {
    const saltRounds = 10;
    return await bcrypt.hash(password, saltRounds);
  } catch (error) {
      throw new RpcException({
          statusCode: StatusCodeEnum.BAD_REQUEST,
          message: ErrorMessages[Common.DEFAULT_LANG]?.HASHING_FAILED,
      });
  }
}

/**
 * Reads and parses a CSV file from base64-encoded buffer data.
 *
 * @param fileData - The incoming file data containing base64 encoded buffers.
 * @returns A Promise that resolves to an array of parsed CSV records.
 * @throws An error if the file is invalid or parsing fails.
 */
export async function readCSV(file: Buffer | string | { buffer: Buffer | string }): Promise<Record<string, string>[]> {
  try {
    let buffer: Buffer;

    if (file && typeof file === 'object' && 'buffer' in file) {
      const buf = file.buffer as any;

        // Case 1: Already a Buffer
        if (Buffer.isBuffer(buf)) {
          buffer = buf;
        }
        // Case 2: Serialized Buffer object { type: 'Buffer', data: [...] }
        else if (buf && typeof buf === 'object' && 'type' in buf && buf.type === 'Buffer' && Array.isArray(buf.data)) {
          buffer = Buffer.from(buf.data);
        }
        // Case 3: Uint8Array
        else if (buf instanceof Uint8Array) {
          buffer = Buffer.from(buf);
        }
        // Case 4: Base64 string
        else if (typeof buf === 'string') {
          buffer = Buffer.from(buf, 'base64');
        }
        else {
          throw new Error('Invalid type for file.buffer');
        }
      }
      // Case 5: file itself is a Buffer
      else if (Buffer.isBuffer(file)) {
        buffer = file;
      } 
      // Case 6: file itself is a base64 or utf-8 string
      else if (typeof file === 'string') {
        try {
          buffer = Buffer.from(file, 'base64');
        } catch {
          buffer = Buffer.from(file, 'utf-8');
        }
      } 
      else {
        throw new Error('Invalid input type for CSV data');
      }

    const csvString = buffer.toString('utf-8');

    const bufferStream = new Readable();
    bufferStream.push(csvString);
    bufferStream.push(null);

    const results: Record<string, string>[] = [];

    await new Promise<void>((resolve, reject) => {
      bufferStream
        .pipe(csvParser({ separator: ',', headers: true }))
        .on('data', (data: Record<string, string>) => results.push(data))
        .on('end', () => resolve())
        .on('error', (error: Error) => reject(error));
    });
    return results;
  } catch (error: any) {
    throw new Error(`Error reading CSV file: ${error.message}`);
  }
}

/**
 * Converts a date string in "DD/MM/YYYY" format to an ISO 8601 string.
 *
 * @param dateString - The date string in "DD/MM/YYYY" format.
 * @returns A Promise that resolves to the ISO 8601 formatted date string, or null if input is invalid.
 * @throws An error if the conversion fails.
 */
export async function convertToISO(dateString) {
  try {
    if (!dateString) return null; // Handle null or empty values

    const [day, month, year] = dateString.split('/').map(Number);

    // Create a Date object in UTC format
    const date = new Date(Date.UTC(year, month - 1, day));

    return date.toISOString(); // Convert to ISO 8601 format
  } catch (error) {
    throw error;
  }
}

/**
 * Retrieves the language code from the user object or returns a default value.
 *
 * @param user - The user object containing language information.
 * @returns The language code or a default value if not found.
 */
export async function getLanguageCode(user) {
  return user?.lang || Common.DEFAULT_LANG;
}

/**
 * Format a given date in a specified format, optionally converting it to local time zone.
 *
 * @param date - Date or string to format (defaults to current date/time)
 * @param format - Desired date format (e.g. 'MM/DD/YYYY', 'YYYY-MM-DD HH:mm:ss')
 * @param convertToLocal - Whether to convert from UTC to local timezone
 * @returns Formatted date string
 */
export const formatDate = (
  date: Date | string = new Date(),
  format: string = 'MM/DD/YYYY',
  convertToLocal: boolean = true,
): string => {
  const utcMoment = moment.utc(date); // Treat input as UTC

  if (convertToLocal) {
    const deviceTimeZone =
      moment.tz.guess() || Intl.DateTimeFormat().resolvedOptions().timeZone;

    if (!deviceTimeZone) {
      console.warn(
        'Could not determine device time zone, falling back to UTC.',
      );
      return utcMoment.format(format);
    }

    const localMoment = utcMoment.clone().tz(deviceTimeZone);
    return localMoment.format(format);
  } else {
    return utcMoment.format(format);
  }
};

/**
 * Formats a string to camel case.
 * @param input - The input string to format.
 */
export const formatCamelCase = (input: string): string => {
  return input
    .replace(/([A-Z])/g, ' $1') // Add space before capital letters
    .replace(/^./, (str) => str.toUpperCase()); // Capitalize first letter
};

/**
 * Escapes special characters in a string for use in a regular expression.
 * @param input - The input string to escape.
 * @returns The escaped string.
 */
export const escapeRegex = (input: string): string => {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

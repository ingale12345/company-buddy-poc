import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DocumentsService } from './documents.service';
import { isSupported, SUPPORTED_EXTENSIONS } from './parse';

const MAX_FILE_BYTES = 20 * 1024 * 1024;

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list() {
    return this.documents.list();
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_FILE_BYTES } }),
  )
  upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Choose a file to upload.');

    // Multer reads file names as Latin-1, which garbles Marathi and Hindi names.
    const name = Buffer.from(file.originalname, 'latin1').toString('utf8');
    if (!isSupported(name)) {
      throw new BadRequestException(
        `This file type is not supported. Use ${SUPPORTED_EXTENSIONS.join(', ')}.`,
      );
    }
    return this.documents.upload(name, file.buffer);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.documents.remove(id);
  }
}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { OpenAiService } from './ai/openai.service';
import { ChatController } from './chat/chat.controller';
import { ChatService } from './chat/chat.service';
import { PrismaService } from './database/prisma.service';
import { DocumentsController } from './documents/documents.controller';
import { DocumentsService } from './documents/documents.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [DocumentsController, ChatController],
  providers: [PrismaService, OpenAiService, DocumentsService, ChatService],
})
export class AppModule {}

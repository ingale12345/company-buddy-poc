import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { ChatService } from './chat.service';

class AskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(1000)
  question: string;
}

@Controller('ask')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Post()
  @HttpCode(200)
  ask(@Body() { question }: AskDto) {
    return this.chat.ask(question);
  }
}

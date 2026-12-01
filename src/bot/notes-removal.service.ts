import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { decryptRecord } from '../utils/crypto';
import { MODE_NOTE_FIELDS, MODE_NOTE_SCHEMA } from './notes.service';
import { removeFromMyList } from './notes-my-list';
import {
  caseContributionFields,
  isFilledText,
  noteColumns,
} from './notes-partial';

// Удаление карточек схем/режимов: строка + id в списке профиля («Мои записи»),
// чтобы архив и терапевт не видели удалённое (правило №31, undo-parity).
@Injectable()
export class NotesRemovalService {
  constructor(private readonly prisma: PrismaService) {}

  async deleteSchemaNote(userId: bigint, schemaId: string) {
    await this.prisma.userSchemaNote.deleteMany({
      where: { userId, schemaId },
    });
    await removeFromMyList(this.prisma, userId, 'mySchemaIds', schemaId);
  }

  async deleteModeNote(userId: bigint, modeId: string) {
    await this.prisma.userModeNote.deleteMany({ where: { userId, modeId } });
    await removeFromMyList(this.prisma, userId, 'myModeIds', modeId);
  }

  /**
   * Запись «Что случилось» удалена — её вклад (триггеры/чувства/поведение,
   * записанные в пустое место) уходит из карточки режима. Переписанное позже
   * поле не трогаем; карточка без текста удаляется целиком.
   */
  async withdrawCaseContribution(
    userId: bigint,
    modeId: string,
    entry: {
      situation?: string;
      bodyFeelings?: string | null;
      actions?: string | null;
    },
  ) {
    const where = { userId_modeId: { userId, modeId } };
    const emptied = await this.prisma.$transaction(async (tx) => {
      const row = await tx.userModeNote.findUnique({ where });
      if (!row) return false;
      const saved = decryptRecord(row, MODE_NOTE_SCHEMA) as Record<
        string,
        unknown
      >;
      const clear = caseContributionFields(saved, entry);
      if (clear.length === 0) return false;
      const upd = await tx.userModeNote.update({
        where,
        data: noteColumns({}, MODE_NOTE_SCHEMA, clear),
      });
      const left = decryptRecord(upd, MODE_NOTE_SCHEMA) as Record<
        string,
        unknown
      >;
      return MODE_NOTE_FIELDS.every((f) => !isFilledText(left[f]));
    });
    if (emptied) await this.deleteModeNote(userId, modeId);
  }
}

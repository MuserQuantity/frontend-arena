import { z } from 'zod'
import { CATEGORIES, LEGACY_CATEGORY_MAP } from '@/lib/constants'

// Multipart forms send CRLF, but the editor and its character limit count LF.
export const promptBodySchema = z
  .string()
  .overwrite((body) => body.replace(/\r\n?/g, '\n'))
  .trim()
  .min(10, '提示词正文太短')
  .max(20000, '提示词正文过长')

export const promptCategorySchema = z.preprocess(
  (value) => (typeof value === 'string' ? (LEGACY_CATEGORY_MAP[value] ?? value) : value),
  z.enum(CATEGORIES, { message: '请选择分类' }),
)

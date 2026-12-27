import { z } from 'zod'

/** What a model called a tool with; null when the call broke off before its end. */
export const ToolArgumentsSchema = z.record(z.string(), z.unknown()).nullable()

export type ToolArguments = z.infer<typeof ToolArgumentsSchema>

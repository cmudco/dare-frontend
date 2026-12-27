import {
  AlignmentType,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import type {
  DocxBlock,
  DocxDocumentConfig,
  DocxHeadingBlock,
} from '@/redux/types/dareToolResults'

type DocxAlignment = 'left' | 'center' | 'right'

const paragraphAlignmentMap: Record<
  DocxAlignment,
  (typeof AlignmentType)[keyof typeof AlignmentType]
> = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
}

const headingLevelMap: Record<
  DocxHeadingBlock['level'],
  (typeof HeadingLevel)[keyof typeof HeadingLevel]
> = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
}

const blocksToDocxChildren = (blocks: DocxBlock[]) => {
  const children: Array<Paragraph | Table> = []

  blocks.forEach((block) => {
    if (block.type === 'heading') {
      children.push(
        new Paragraph({
          text: block.text,
          heading: headingLevelMap[block.level],
          spacing: { after: 200 },
        })
      )
      return
    }

    if (block.type === 'paragraph') {
      children.push(
        new Paragraph({
          text: block.text,
          alignment: paragraphAlignmentMap[block.alignment || 'left'],
          spacing: { after: 200 },
        })
      )
      return
    }

    if (block.type === 'code') {
      children.push(
        new Paragraph({
          children: block.text.split('\n').map(
            (line, lineIndex) =>
              new TextRun({
                text: line,
                font: 'Courier New',
                size: 20,
                break: lineIndex > 0 ? 1 : undefined,
              })
          ),
          spacing: { after: 200 },
        })
      )
      return
    }

    if (block.type === 'blockquote') {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: block.text,
              italics: true,
            }),
          ],
          indent: { left: 720 },
          spacing: { after: 200 },
        })
      )
      return
    }

    if (block.type === 'list') {
      block.items.forEach((item) => {
        children.push(
          new Paragraph(
            block.ordered
              ? {
                  text: item,
                  numbering: {
                    reference: 'docx-ordered-list',
                    level: 0,
                  },
                  spacing: { after: 100 },
                }
              : {
                  text: item,
                  bullet: {
                    level: 0,
                  },
                  spacing: { after: 100 },
                }
          )
        )
      })
      return
    }

    children.push(
      new Table({
        width: {
          size: 100,
          type: WidthType.PERCENTAGE,
        },
        rows: [
          new TableRow({
            children: block.headers.map(
              (header) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: header,
                          bold: true,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          }),
          ...block.rows.map(
            (row) =>
              new TableRow({
                children: row.map(
                  (cell) =>
                    new TableCell({
                      children: [new Paragraph({ text: cell })],
                    })
                ),
              })
          ),
        ],
      })
    )
  })

  return children
}

export const generateDocxBlob = async (
  config: DocxDocumentConfig
): Promise<Blob> => {
  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'docx-ordered-list',
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: '%1.',
              alignment: AlignmentType.LEFT,
            },
          ],
        },
      ],
    },
    sections: [
      {
        children: [
          new Paragraph({
            text: config.title,
            heading: HeadingLevel.TITLE,
            spacing: { after: 300 },
          }),
          ...blocksToDocxChildren(config.blocks),
        ],
      },
    ],
  })

  return Packer.toBlob(doc)
}

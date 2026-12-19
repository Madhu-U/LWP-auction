import writeXlsxFile, {
  type Row,
  type Sheet,
  type FileContent,
} from 'write-excel-file/browser'
import { budget, standings, type Game } from './auction.ts'

function worksheet(
  sheet: string,
  title: string,
  subtitle: string,
  columns: [string, number][],
  rows: (string | number)[][],
): Sheet<FileContent> {
  const banner = (value: string, heading: boolean): Row => [
    {
      value,
      columnSpan: columns.length,
      height: heading ? 34 : 26,
      fontSize: heading ? 16 : 11,
      fontWeight: 'bold',
      textColor: heading ? '#FFFFFF' : '#10563E',
      backgroundColor: heading ? '#0B4339' : '#E5F1E9',
      alignVertical: 'center',
      indent: 1,
    },
    ...Array(columns.length - 1).fill(null),
  ]
  return {
    sheet,
    showGridLines: false,
    stickyRowsCount: 3,
    columns: columns.map(([, width]) => ({ width })),
    autoFilter: rows.length
      ? {
          from: { row: 3, column: 1 },
          to: { row: 3 + rows.length, column: columns.length },
        }
      : false,
    data: [
      banner(title, true),
      banner(subtitle, false),
      columns.map(([value]) => ({
        value,
        height: 25,
        fontWeight: 'bold',
        alignVertical: 'center',
        backgroundColor: '#106047',
        textColor: '#FFFFFF',
        indent: 1,
      })),
      ...rows.map((row, i): Row =>
        row.map((value) => ({
          value,
          alignVertical: 'center',
          wrap: true,
          indent: 1,
          textColor: '#172F29',
          backgroundColor: i % 2 ? '#F0F6F2' : '#FAFBF8',
          ...(typeof value === 'number'
            ? { align: 'right', format: '#,##0' }
            : { align: 'left' }),
        })),
      ),
    ],
  }
}

function teamTab(index: number, name: string) {
  const label = name.replace(/[\\/:?*\[\]]/g, ' ')
  let tab = `${index + 1}. `
  for (const char of label) {
    if (tab.length + char.length > 31) break
    tab += char
  }
  return tab.replace(/['\s]+$/, '')
}

export function teamWorkbook(game: Game) {
  const teams = standings(game)
  const unsold = game.history.filter((p) => !p.bid)
  const sheets = [
    worksheet(
      'Summary',
      'LWP Christmas Auction',
      `${teams.length} teams   ·   ${game.history.length - unsold.length} sold   ·   ${unsold.length} unsold`,
      [
        ['Team', 36],
        ['Captain', 34],
        ['Players', 14],
        ['Points spent', 19],
        ['Points left', 18],
      ],
      teams.map((t) => [
        t.name,
        t.captain,
        t.players.length,
        budget - t.left,
        t.left,
      ]),
    ),
    ...teams.map((team, index) =>
      worksheet(
        teamTab(index, team.name),
        team.name,
        `Captain: ${team.captain}   ·   ${team.players.length} ${team.players.length === 1 ? 'player' : 'players'}   ·   ${team.left} points left`,
        [
          ['Player', 40],
          ['Department', 38],
          ['Winning bid', 19],
        ],
        team.players.map((p) => [
          p.name,
          game.departments[p.dept],
          p.bid!.price,
        ]),
      ),
    ),
  ]
  if (unsold.length)
    sheets.push(
      worksheet(
        'Unsold',
        'Unsold players',
        'These players were not assigned to a team.',
        [
          ['Player', 40],
          ['Department', 38],
        ],
        unsold.map((p) => [p.name, game.departments[p.dept]]),
      ),
    )
  return writeXlsxFile(sheets, { worker: false })
}

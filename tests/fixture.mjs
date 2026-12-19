import { eventGame, newGame } from '../src/auction.ts'

const sizes = [8, 9, 5, 8, 23, 14, 3, 27]

export function rosterGame() {
  const { teams, departments } = eventGame()
  const queue = sizes.flatMap((size, dept) =>
    Array.from({ length: size }, (_, i) => ({
      name: `Player ${dept + 1}.${i + 1}`,
      dept,
    })),
  )
  return newGame(teams, queue, departments)
}

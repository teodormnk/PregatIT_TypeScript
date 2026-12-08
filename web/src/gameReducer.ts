import { pinsLeft } from "../../src/scoresheet/scoresheet.ts"

export interface PlayerGame {
    id: number;
    name: string;
    rolls: number[];
}

export interface GameState {
    players: PlayerGame[];
}

export type GameAction = | { type: "roll"; playerId: number; pins: number }
                         | { type: "undo"; playerId: number; }
                         | { type: "rename"; playerId: number; name: string }
                         | { type: "newGame"; playerId: number; }

const INITIAL_NAMES: string[] = [ "Boris", "Nyo", "Akara", "Marian", "Gicu" ]

export function createInitialGameState(): GameState {
    return {
        players: INITIAL_NAMES.map((name: string, id: number): { id: number, name: string, rolls: number[] } => ({ id: id, name: name, rolls: [] })),
    };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
    const player: PlayerGame | undefined = state.players.find(({ id }: PlayerGame): boolean => id === action.playerId);
    if (!player) {
        throw new Error(`Player ${action.playerId} does not exist!`);
    }

    switch (action.type) {
        case "roll": {
            const standing: number | null = pinsLeft(player.rolls);

            if( standing === null || !Number.isInteger(action.pins) || action.pins < 0 || action.pins > standing){
                throw new Error(`The roll must be between 0 and the standing pins (${standing} pins left)!`);
            }

            return {...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, rolls: [...current.rolls, action.pins] } : current, ),}
        }

        case "undo": {
            return { ...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, rolls: current.rolls.slice(0, -1) } : current, ), };
        }

        case "rename": {
            return {...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, name: action.name} : current, ), };
        }

        case "newGame": {
            return { ...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, rolls: [] } : current, ), };
        }
    }
}
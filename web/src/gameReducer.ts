import { pinsLeft, type Roll } from "../../src/scoresheet/scoresheet.ts"

export interface PlayerGame {
    id: number;
    name: string;
    rolls: Roll[];
}

export interface GameState {
    players: PlayerGame[];
}

function isRoll(value: number): value is Roll {
    return Number.isInteger(value) && value >= 0 && value <= 10;
}

export type GameAction = | { type: "roll"; playerId: number; pins: number }
                         | { type: "undo"; playerId: number; }
                         | { type: "rename"; playerId: number; name: string }
                         | { type: "newGame"; playerId: number; }
                         | { type: "addPlayer"; name: string; }
                         | { type: "removePlayer"; playerId: number; }

const INITIAL_NAMES: string[] = [ "Boris", "Nyo", "Akara", "Marian", "Gicu" ]

export function createInitialGameState(): GameState {
    return {
        players: INITIAL_NAMES.map((name: string, id: number): { id: number, name: string, rolls: Roll[] } => ({ id: id, name: name, rolls: [] })),
    };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
    if(action.type === "addPlayer") {
        const playerName: string = action.name.trim();
        if(!playerName) {
            throw new Error("Player name cannot be empty!");
        }
        const id: number = Math.max(-1, ...state.players.map((player: PlayerGame) : number => player.id)) + 1;
        return { ...state, players: [...state.players, { id, name: playerName, rolls: [] }], };
    }

    const player: PlayerGame | undefined = state.players.find(({ id }: PlayerGame): boolean => id === action.playerId);
    if (!player) {
        throw new Error(`Player ${action.playerId} does not exist!`);
    }

    switch (action.type) {
        case "roll": {
            const standing: number | null = pinsLeft(player.rolls);

            if(standing === null || !isRoll(action.pins) || action.pins < 0 || action.pins > standing){
                throw new Error(`The roll must be between 0 and the standing pins (${standing} pins left)!`);
            }
            const pins: Roll = action.pins;
            return {...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, rolls: [...current.rolls, pins] } : current, ),}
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

        case "removePlayer": {
            if(state.players.length <= 1) {
                return state;
            }
            return { ...state, players: state.players.filter((current: PlayerGame): boolean => current.id !== player.id), };
        }
    }
}
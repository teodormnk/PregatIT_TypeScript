import { pinsLeft, type Roll } from "../../src/scoresheet/scoresheet.ts"

export interface PlayerGame {
    id: number;
    name: string;
    rolls: Roll[];
    framesCompleted: number;
    rollsInFrame: number;
}

export interface GameState {
    players: PlayerGame[];
    activePlayerId: number | null;
    started: boolean;
}

function isRoll(value: number): value is Roll {
    return Number.isInteger(value) && value >= 0 && value <= 10;
}

export type GameAction = | { type: "roll"; playerId: number; pins: number }
                         | { type: "undo"; playerId: number; }
                         | { type: "rename"; playerId: number; name: string }
                         | { type: "addPlayer"; name: string; }
                         | { type: "removePlayer"; playerId: number; }
                         | { type: "newMatch" }

const INITIAL_NAMES: string[] = [ "Boris", "Nyo", "Akara", "Marian", "Gicu" ]

export function createInitialGameState(): GameState {
    const players: PlayerGame[] = INITIAL_NAMES.map((name: string, id: number): PlayerGame => ({ id: id, name: name, rolls: [], framesCompleted: 0, rollsInFrame: 0 }));
    return { players, activePlayerId: players[0]?.id ?? null, started: false };
}

function nextEligiblePlayer(players: PlayerGame[], startIndex: number): PlayerGame | undefined {
    if(players.length === 0)
    {
        return undefined;
    }

    for(let offset: number = 0; offset < players.length; ++offset)
    {
        const player: PlayerGame = players[(startIndex + offset) % players.length];
        if(player && player.framesCompleted < 10)
        {
            return player;
        }
    }
    return undefined;
}
export function gameReducer(state: GameState, action: GameAction): GameState {
    if(action.type === "addPlayer") {
        const playerName: string = action.name.trim();
        if(!playerName) {
            throw new Error("Player name cannot be empty!");
        }
        if(state.started) {
            throw new Error("Players can only be added before the match starts!");
        }
        const id: number = Math.max(-1, ...state.players.map((player: PlayerGame) : number => player.id)) + 1;
       const newPlayer: PlayerGame = {id: id, name: playerName, rolls: [], framesCompleted: 0, rollsInFrame: 0, };

       return{...state, players: [...state.players, newPlayer], activePlayerId: state.activePlayerId ?? id,};
    }

    if(action.type === "newMatch") {
        const players: PlayerGame[] = state.players.map((player: PlayerGame): PlayerGame => ({...player, rolls: [], framesCompleted: 0, rollsInFrame: 0, }));
        return {players, activePlayerId: players[0]?.id ?? null, started: false,};
    }

    const player: PlayerGame | undefined = state.players.find(({ id }: PlayerGame): boolean => id === action.playerId);
    if (!player) {
        throw new Error(`Player ${action.playerId} does not exist!`);
    }

    switch (action.type) {
        case "roll": {
            if (state.activePlayerId !== player.id) {
                throw new Error("Only the player whose turn it is can roll.");
            }

            const standing: number | null = pinsLeft(player.rolls);
            if (standing === null || !isRoll(action.pins) || action.pins > standing) {
                throw new Error("Roll must be between 0 and the standing pins.");
            }

            const pins: Roll = action.pins;
            const rolls: Roll[] = [...player.rolls, pins];
            const frameComplete: boolean = player.framesCompleted < 9 ? (player.rollsInFrame === 0 && pins === 10) || player.rollsInFrame === 1 : pinsLeft(rolls) === null;

            const players: PlayerGame[] = state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? {...current, rolls, framesCompleted: current.framesCompleted + (frameComplete ? 1 : 0), rollsInFrame: frameComplete ? 0 : current.rollsInFrame + 1,} : current,);

            if (!frameComplete) {
                return { ...state, players, started: true };
            }

            const currentIndex: number = players.findIndex((current: PlayerGame): boolean => current.id === player.id);
            const next: PlayerGame | undefined = nextEligiblePlayer(players, (currentIndex + 1) % players.length);

            return {...state, players, activePlayerId: next?.id ?? null, started: true,};
        }

        case "undo": {
            if(state.activePlayerId !== player.id) {
                throw new Error('You can only undo a roll during your turn!');
            }
            if(player.rolls.length === 0) {
                return state;
            }
            return { ...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, rolls: current.rolls.slice(0, -1), rollsInFrame: current.rollsInFrame - 1, } : current, ), };
        }

        case "rename": {
            return {...state, players: state.players.map((current: PlayerGame): PlayerGame => current.id === player.id ? { ...current, name: action.name} : current, ), };
        }

        case "removePlayer": {
            if(state.players.length <= 1) {
                return state;
            }

            const removedIndex: number = state.players.findIndex((current: PlayerGame): boolean => current.id === player.id,);
            const players: PlayerGame[] = state.players.filter((current: PlayerGame): boolean => current.id !== player.id,);
            if(state.activePlayerId !== player.id) {
                return { ...state, players };
            }
            const next: PlayerGame | undefined = nextEligiblePlayer(players, removedIndex % players.length);
            return { ...state, players, activePlayerId: next?.id ?? null,};
        }
    }
}
import {type Dispatch, type RefObject, useEffect, useRef} from "react";
import { pinsLeft } from "../../src/scoresheet/scoresheet.ts";
import {type GameAction, type GameState, type PlayerGame} from "./gameReducer.ts";

export function useGameSimulation(
    simulation: boolean,
    game: GameState,
    dispatch: Dispatch<GameAction>
): void {
    const simulationStarted: RefObject<boolean> = useRef(false);

    useEffect((): void => {
        if(!simulation) {
            simulationStarted.current = false;
            return;
        }
        if(!simulationStarted.current) {
            simulationStarted.current = true;
            dispatch({ type: "newMatch" });
        }
    }, [simulation, dispatch]);

    useEffect((): (() => void) | void => {
        if(!simulation || game.activePlayerId === null) {
            return;
        }

        const player: PlayerGame | undefined = game.players.find(({ id }) => id === game.activePlayerId);
        if(!player) {
            return;
        }

        const standing: number | null = pinsLeft(player.rolls);
        if(standing === null) {
            return;
        }

        const timeout: number = window.setTimeout((): void => {
            dispatch({ type: "roll", playerId: player.id, pins: Math.floor(Math.random() * (standing + 1)) });
        }, 300);

        return (): void => window.clearTimeout(timeout);
    }, [simulation, game, dispatch]);
}
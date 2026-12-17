import assert from "node:assert/strict";
import { test } from "node:test";
import {createInitialGameState, type GameAction, gameReducer, type GameState, type PlayerGame,} from "./gameReducer.ts";
import type {Roll} from "../../src/scoresheet/scoresheet.ts";

function getPlayer(id: number, overrides: Partial<PlayerGame> = {}): PlayerGame {
    return {id, name: `Player ${id}`, rolls: [], framesCompleted: 0, rollsInFrame: 0, ...overrides,};
}

function getGameState(players: PlayerGame[], activePlayerId: number | null = players[0]?.id ?? null, started: boolean = false): GameState {
    return { players, activePlayerId, started };
}

test("creates the default players and selects the first player", (): void => {
    const state: GameState = createInitialGameState();
    assert.deepEqual(state.players.map(({ name }: PlayerGame): string => name), ["Boris", "Nyo", "Akara", "Marian", "Gicu",]);
    assert.equal(state.activePlayerId, 0);
    assert.equal(state.started, false);
    assert.ok(state.players.every(
        ({  rolls, framesCompleted, rollsInFrame }: PlayerGame): boolean => rolls.length === 0 && framesCompleted === 0 && rollsInFrame === 0,
    ));
});

test("addPlayer trims the name and assigns the next ID", (): void => {
    const state: GameState = getGameState([getPlayer(2), getPlayer(8)]);
    const result: GameState = gameReducer(state, { type: "addPlayer", name: "  Alex  " });
    assert.equal(result.players.at(-1)?.id, 9);
    assert.equal(result.players.at(-1)?.name, "Alex");
    assert.equal(result.activePlayerId, 2);
});

test("addPlayer makes the new player active when there are no players", (): void => {
    const result: GameState = gameReducer(getGameState([]), {type: "addPlayer", name: "Alex"});
    assert.equal(result.players[0]?.id, 0);
    assert.equal(result.activePlayerId, 0);
});

test("addPlayer rejects an empty or whitespace-only name", (): void => {
    assert.throws((): GameState => gameReducer(getGameState([]), {type: "addPlayer", name: "   "}), /Player name cannot be empty/,);
});

test("addPlayer does not add a player after the game has started", (): void => {
    const state: GameState = getGameState([getPlayer(0)], 0, true);
    assert.strictEqual(gameReducer(state, { type: "addPlayer", name: "Alex" }), state, );
});

test("newMatch resets scores and selects the first player", (): void => {
    const state: GameState = getGameState([
        getPlayer(4, { rolls: [10, 3], framesCompleted: 1, rollsInFrame: 1 }),
        getPlayer(9, { rolls: [5], rollsInFrame: 1 }),
    ], 9, true);
    const result = gameReducer(state, { type: "newMatch" });
    assert.deepEqual(result.players, [getPlayer(4), getPlayer(9)]);
    assert.equal(result.activePlayerId, 4);
    assert.equal(result.started, false);
});

test("newMatch handles a game with no players", (): void => {
    assert.deepEqual(gameReducer(getGameState([]), { type: "newMatch" }), {
        players: [],
        activePlayerId: null,
        started: false,
    });
});

test("roll records the first roll and keeps the player's turn", (): void => {
    const state: GameState = getGameState([getPlayer(0), getPlayer(1)]);
    const result: GameState = gameReducer(state, { type: "roll", playerId: 0, pins: 4, });
    assert.deepEqual(result.players[0], getPlayer(0, { rolls: [4], rollsInFrame: 1, }));
    assert.equal(result.activePlayerId, 0);
    assert.equal(result.started, true);
});

test("roll completes an open frame after the second roll and advances the turn", (): void => {
    const state: GameState = getGameState([
        getPlayer(0, { rolls: [4], rollsInFrame: 1 }),
        getPlayer(1),
    ]);

    const result: GameState = gameReducer(state, { type: "roll", playerId: 0, pins: 3 });
    assert.deepEqual(result.players[0], getPlayer(0, {
        rolls: [4, 3],
        framesCompleted: 1,
        rollsInFrame: 0,
    }));
    assert.equal(result.activePlayerId, 1);
});

test("roll completes a frame imediately on a strike", (): void => {
    const state: GameState = getGameState([getPlayer(0), getPlayer(1)]);
    const result: GameState = gameReducer(state, { type: "roll", playerId: 0, pins: 10 });
    assert.deepEqual(result.players[0], getPlayer(0, { rolls: [10], framesCompleted: 1, rollsInFrame: 0,}));
    assert.equal(result.activePlayerId, 1);
});

test("roll completes the tenth frame and advances to the next eligible player", (): void => {
    const state: GameState = getGameState([
        getPlayer(0, { rolls: Array.from({ length: 11 }, (): Roll => 10),
        framesCompleted: 9,
        rollsInFrame: 2,
        }),
        getPlayer(1),
    ])
    const result: GameState = gameReducer(state, {
        type: "roll",
        playerId: 0,
        pins: 10,
    });
    assert.equal(result.players[0]?.framesCompleted, 10);
    assert.equal(result.players[0]?.rollsInFrame, 0);
    assert.equal(result.activePlayerId, 1);
});

test("roll sets active player to null when everyone has finished", (): void => {
    const state: GameState = getGameState([
        getPlayer(0, {
            rolls: Array.from({ length: 11}, (): Roll => 10),
            framesCompleted: 9,
            rollsInFrame: 2,
        }),
    ]);
    const result: GameState = gameReducer(state, {
        type: "roll",
        playerId: 0,
        pins: 10,
    });
    assert.equal(result.players[0]?.framesCompleted, 10);
    assert.equal(result.activePlayerId, null);
});

test("roll rejects a roll from a player whose turn it is not", (): void => {
    assert.throws((): GameState => gameReducer(getGameState([getPlayer(0), getPlayer(1)]), {
        type: "roll",
        playerId: 1,
        pins: 3,
    }), /Only the player whose turn it is can roll/,);
});

test("roll rejects negative, excessive, fractional, and over-standing-pin values", (): void => {
    const state: GameState = getGameState([
        getPlayer(0, { rolls: [6], rollsInFrame: 1 }),
    ]);
    for(const pins of [-1, 11, 1.5, 5]) {
        assert.throws((): GameState => gameReducer(state, { type: "roll", playerId: 0, pins }), /Roll must be between 0 and the standing pins/,)
    }
});

test("undo removes last roll during the player's turn", (): void => {
    const state: GameState = getGameState([getPlayer(0, { rolls: [4], rollsInFrame: 1}), ], 0, true);
    const result: GameState = gameReducer(state, { type: "undo", playerId: 0 });
    assert.deepEqual(result.players[0], getPlayer(0));
    assert.equal(result.started, true);
});

test("undo does nothing when there are no rolls", (): void => {
    const state: GameState = getGameState([getPlayer(0)]);
    assert.strictEqual(gameReducer(state, { type: "undo", playerId: 0 }), state,);
});

test("undo rejects undoing outside the player's turn", (): void => {
    assert.throws((): GameState => gameReducer(getGameState([getPlayer(0), getPlayer(1)]), { type: "undo", playerId: 1,}), /You can only undo a roll during your turn/,);
});

test("rename changes the selected player's name only", (): void => {
    const state: GameState = getGameState([getPlayer(0), getPlayer(1)]);
    const result: GameState = gameReducer(state, { type: "rename", playerId: 1, name: "Alex", });
    assert.equal(result.players[0]?.name, "Player 0");
    assert.equal(result.players[1]?.name, "Alex");
});

test("removePlayer removes a non-active player without changing the active player", (): void => {
    const state: GameState = getGameState([getPlayer(0), getPlayer(1)], 0);
    const result: GameState = gameReducer(state, { type: "removePlayer", playerId: 1 });
    assert.deepEqual(result.players.map(({ id }: PlayerGame): number => id), [0]);
    assert.equal(result.activePlayerId, 0);
});

test("removePlayer advances to the next eligible player when removing the active player", (): void => {
    const state: GameState = getGameState([
        getPlayer(0, { framesCompleted: 10 }),
        getPlayer(1),
        getPlayer(2, { framesCompleted: 10 }),
        getPlayer(3),
    ], 1);
    const result: GameState = gameReducer(state, { type: "removePlayer", playerId: 1, });
    assert.deepEqual(result.players.map(({ id }: PlayerGame): number => id), [0, 2, 3]);
    assert.equal(result.activePlayerId, 3);
});

test("removePlayer sets the active player to null when no remaining player is eligible", (): void => {
    const state: GameState = getGameState([
        getPlayer(0),
        getPlayer(1, { framesCompleted: 10 }),
    ], 0);
    const result: GameState = gameReducer(state, { type: "removePlayer", playerId: 0, });
    assert.deepEqual(result.players.map(({ id }: PlayerGame): number => id), [1]);
    assert.equal(result.activePlayerId, null);
});

test("removePlayer does not remove the only player", (): void => {
    const state: GameState = getGameState([getPlayer(0)]);
    assert.strictEqual(gameReducer(state, { type: "removePlayer", playerId: 0 }), state);
});

test("player-specific actions throw when player ID doesn't exist", (): void => {
    const actions: GameAction[] = [
        { type: "roll", playerId: 99, pins: 1 },
        { type: "undo", playerId: 99 },
        { type: "rename", playerId: 99, name: "Alex" },
        { type: "removePlayer", playerId: 99 },
    ] as const;

    for(const action of actions) {
        assert.throws((): GameState => gameReducer(getGameState([getPlayer(0)]), action), /Player 99 does not exist/,);
    }
});
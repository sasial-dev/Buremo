import type { Serializer } from "@rbxts/flamework-binary-serializer";
import { RunService } from "@rbxts/services";

import type { ToClientRemote, ToServerRemote } from "../structures";

export function createUnreliableToClient<T extends Array<unknown>>(
	remote: UnreliableRemoteEvent,
	serializer: Serializer<unknown>,
): ToClientRemote<T> {
	if (RunService.IsServer()) {
		return {
			Fire: (player: Player, ...args) => {
				const result = serializer.serialize(args);
				remote.FireClient(player, result.buffer, result.blobs);
			},
			SetCallback: () => error("SetCallback can only be called from the client!"),
		};
	} else {
		let storedCallback: ((...args: never) => void) | undefined;

		remote.OnClientEvent.Connect((buf, blobs) => {
			assert(typeIs(buf, "buffer") && typeIs(blobs, "table"), "types are not validated!");

			const args = serializer.deserialize(buf, blobs as Array<defined>);

			storedCallback?.(...(args as never));
		});

		return {
			Fire: () => error("Fire can only be called from the server!"),
			SetCallback: (callback) => {
				storedCallback = callback;
			},
		};
	}
}

export function createUnreliableToServer<T extends Array<unknown>>(
	remote: UnreliableRemoteEvent,
	serializer: Serializer<unknown>,
): ToServerRemote<T> {
	if (RunService.IsClient()) {
		return {
			Fire: (...args) => {
				const result = serializer.serialize(args);
				remote.FireServer(result.buffer, result.blobs);
			},
			SetCallback: () => error("SetCallback can only be called from the server!"),
		};
	} else {
		let storedCallback: ((player: Player, ...args: never) => void) | undefined;

		remote.OnServerEvent.Connect((player, buf, blobs) => {
			assert(typeIs(buf, "buffer") && typeIs(blobs, "table"), "types are not validated!");

			const args = serializer.deserialize(buf, blobs as Array<defined>);

			storedCallback?.(player, ...(args as never));
		});

		return {
			Fire: () => error("Fire can only be called from the client!"),
			SetCallback: (callback) => {
				storedCallback = callback;
			},
		};
	}
}

export function createReliableToClient<T extends Array<unknown>>(
	scope: string,
	queuedEvents: Array<[scope: string, data: never]>,
	callbacks: Map<string, (...args: never) => void>,
): ToClientRemote<T> {
	if (RunService.IsServer()) {
		return {
			Fire: (player: Player, ...args) => {
				queuedEvents.push([scope, [player, ...args] as never]);
			},
			SetCallback: () => error("SetCallback can only be called from the client!"),
		};
	} else {
		return {
			Fire: () => error("Fire can only be called from the server!"),
			SetCallback: (callback) => {
				callbacks.set(scope, callback);
			},
		};
	}
}

export function createReliableToServer<T extends Array<unknown>>(
	scope: string,
	queuedEvents: Array<[scope: string, data: never]>,
	callbacks: Map<string, (...args: never) => void>,
): ToServerRemote<T> {
	if (RunService.IsClient()) {
		return {
			Fire: (...args) => {
				queuedEvents.push([scope, args as never]);
			},
			SetCallback: () => error("SetCallback can only be called from the server!"),
		};
	} else {
		return {
			Fire: () => error("Fire can only be called from the client!"),
			SetCallback: (callback) => {
				callbacks.set(scope, callback);
			},
		};
	}
}

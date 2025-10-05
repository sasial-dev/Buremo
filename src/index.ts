import type { Modding } from "@flamework/core";
import { createBinarySerializer } from "@rbxts/flamework-binary-serializer";
import { ReplicatedStorage, RunService } from "@rbxts/services";

import { fillFromSchema } from "./schema";
import type {
	AllEvents,
	FindFreeName,
	Reliable,
	RemoteDataTypes,
	Remotes,
	ToClient,
	ToServer,
} from "./structures";
import { getOrCreate } from "./util";

export type { ToClient, ToServer, Reliable, Unreliable, Remote } from "./structures";

/** @metadata macro */
// eslint-disable-next-line better-max-params/better-max-params -- flamework
export function createRemotes<T>(
	scope?: Modding.Obfuscate<"REMOTES"> | string,
	reliableName?: Modding.Obfuscate<FindFreeName<T, "Reliable">> | string,
	schema?: Modding.Many<AllEvents<T>>,
	toClientReliableData?: Modding.Many<RemoteDataTypes<T, Reliable, ToClient>>,
	toServerReliableData?: Modding.Many<RemoteDataTypes<T, Reliable, ToServer>>,
): Remotes<T> {
	if (scope === undefined || reliableName === undefined || schema === undefined) {
		error("Required arguments missing!");
	}

	const remotes: AllEvents<T> = table.clone(schema);

	const folder = getOrCreate(scope, "Folder", ReplicatedStorage);
	const reliable = getOrCreate(reliableName, "RemoteEvent", folder);

	const toClientReliableSerializer =
		toClientReliableData && createBinarySerializer(toClientReliableData as never);
	const toServerReliableSerializer =
		toServerReliableData && createBinarySerializer(toServerReliableData as never);

	const reliableWaiting = new Array<[scope: string, data: never]>();
	const reliableCallbacks = new Map<string, (...args: never) => void>();

	fillFromSchema(remotes, folder, reliableWaiting, reliableCallbacks);

	// TODO: move into function
	if (RunService.IsClient() && toClientReliableSerializer) {
		reliable.OnClientEvent.Connect((buf, blobs) => {
			assert(typeIs(buf, "buffer") && typeIs(blobs, "table"), "types are not validated!");

			const events = toClientReliableSerializer.deserialize(
				buf,
				blobs as Array<defined>,
			) as Array<[scope: string, data: never]>;

			for (const [event, data] of events) {
				reliableCallbacks.get(event)?.(...data);
			}
		});
	} else if (RunService.IsServer() && toServerReliableSerializer) {
		reliable.OnServerEvent.Connect((player, buf, blobs) => {
			assert(typeIs(buf, "buffer") && typeIs(blobs, "table"), "types are not validated!");

			const events = toServerReliableSerializer.deserialize(
				buf,
				blobs as Array<defined>,
			) as Array<[scope: string, data: never]>;

			for (const [event, data] of events) {
				reliableCallbacks.get(event)?.(player, ...data);
			}
		});
	}

	return remotes as never as Remotes<T>;
}

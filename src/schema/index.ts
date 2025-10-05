import { createBinarySerializer } from "@rbxts/flamework-binary-serializer";

import type { AllEvents } from "../structures";
import { getOrCreate } from "../util";
import {
	createReliableToClient,
	createReliableToServer,
	createUnreliableToClient,
	createUnreliableToServer,
} from "./events";

// as you can't seem to be able to *just* create an iterator type...
type Iterate<T> = (() => never) & IterableFunction<[keyof T, T[keyof T]]>;

export function fillFromSchema<T>(
	remotes: AllEvents<T>,
	folder: Folder,
	reliableWaiting: Array<[scope: string, data: never]>,
	reliableCallbacks: Map<string, (...args: never) => void>,
): void {
	for (const [key, value] of remotes as Iterate<AllEvents<T>>) {
		// we validate at runtime because if it's *not* a string, we consider it
		// a namespace
		if ("type" in value && type(value.type) === "string") {
			if (value.type === "Unreliable") {
				const remote = getOrCreate(value.name, "UnreliableRemoteEvent", folder);
				const serializer = createBinarySerializer(value.args as never);

				remotes[key] = (
					value.direction === "ToClient"
						? createUnreliableToClient(remote, serializer)
						: createUnreliableToServer(remote, serializer)
				) as never;
			} else {
				remotes[key] = (
					value.direction === "ToClient"
						? createReliableToClient(value.scope, reliableWaiting, reliableCallbacks)
						: createReliableToServer(value.scope, reliableWaiting, reliableCallbacks)
				) as never;
			}
		} else {
			fillFromSchema(
				value as AllEvents<T[typeof key]>,
				folder,
				reliableWaiting,
				reliableCallbacks,
			);
		}
	}
}

import type { Modding } from "@flamework/core";
import type { DataType, SerializerMetadata } from "@rbxts/flamework-binary-serializer";

export interface ToClientRemote<T extends Array<unknown>> {
	/** @server */
	Fire: (player: Player, ...args: T) => void;
	/** @client */
	SetCallback: (callback: (...args: T) => void) => void;
}

export interface ToServerRemote<T extends Array<unknown>> {
	/** @client */
	Fire: (...args: T) => void;
	/** @server */
	SetCallback: (callback: (player: Player, ...args: T) => void) => void;
}

export interface ToClient {
	/** @deprecated */
	readonly __destination: unique symbol;
}

export interface ToServer {
	/** @deprecated */
	readonly __destination: unique symbol;
}

export type RemoteDestination = ToClient | ToServer;

export interface Reliable {
	/** @deprecated */
	readonly __remoteType: unique symbol;
}

export interface Unreliable {
	/** @deprecated */
	readonly __remoteType: unique symbol;
}

export type RemoteType = Reliable | Unreliable;

export interface Remote<
	Mode extends RemoteDestination,
	Args extends Array<unknown> = [],
	Type extends RemoteType = Reliable,
> {
	arguments: Args;
	reliable: Type;
	toServer: Mode;
}

export type Remotes<T> = {
	[K in keyof T]: T[K] extends Remote<infer D, infer A, infer _T>
		? D extends ToServer
			? ToServerRemote<A>
			: ToClientRemote<A>
		: Remotes<T[K]>;
};

export type AllEvents<Builders, Scope extends string = ""> = {
	[K in keyof Builders]: Builders[K] extends Remote<infer D, infer A, infer T>
		? (T extends Reliable
				? { scope: `${Scope}${K & string}`; type: "Reliable" }
				: {
						args: SerializerMetadata<DataType.Packed<A>>;
						name: Modding.Obfuscate<`${Scope}${K & string}`>;
						type: "Unreliable";
					}) & {
				direction: D extends ToServer ? "ToServer" : "ToClient";
			}
		: AllEvents<Builders[K], `${Scope}${K & string}__`>;
};

type Serialize<Builders, Type, Direction, Scope extends string = ""> = {
	[K in keyof Builders]: Builders[K] extends Remote<infer D, infer A, infer T>
		? T extends Type
			? D extends Direction
				? A extends []
					? { 0: `${Scope}${K & string}` }
					: { 0: `${Scope}${K & string}`; 1: A }
				: never
			: never
		: Serialize<Builders[K], Type, Direction, `${Scope}${K & string}__`>;
}[keyof Builders];

export type RemoteDataTypes<Builders, Type, Direction> =
	Serialize<Builders, Type, Direction> extends never
		? undefined
		: SerializerMetadata<DataType.Packed<Array<Serialize<Builders, Type, Direction>>>>;

export type FindFreeName<T, N extends string> = T extends {
	[K in N]: Remote<infer _D, infer _A, Unreliable>;
}
	? FindFreeName<T, `_${N}`>
	: N;

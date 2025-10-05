import { RunService } from "@rbxts/services";

export function getOrCreate<T extends keyof CreatableInstances>(
	name: string,
	instanceType: T,
	parent: Instance,
): CreatableInstances[T] {
	if (RunService.IsServer()) {
		if (parent.FindFirstChild(name)) error(`${name} already exists!`);

		const instance = new Instance(instanceType);
		instance.Name = name;
		instance.Parent = parent;

		return instance;
	} else {
		return parent.WaitForChild(name) as CreatableInstances[T];
	}
}

export type SneakerMaterial = {
  readonly color: string;
  readonly roughness: number;
  readonly metalness: number;
};

export const materials: Readonly<Record<string, SneakerMaterial>> = {};

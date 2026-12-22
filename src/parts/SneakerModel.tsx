import { useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { CanvasTexture, Mesh, MeshStandardMaterial, Texture } from 'three';

type PartColors = {
  upper: string;
  sole: string;
  laces: string;
};

type SneakerModelProps = { colors: PartColors };

const materialGroups: Record<keyof PartColors, ReadonlySet<string>> = {
  upper: new Set(['Knit', 'Knit_Dark', 'Film', 'Film_Dark', 'Shell', 'Accent']),
  sole: new Set(['Foam', 'Rubber_Tread']),
  laces: new Set(['Lace', 'Aglet']),
};

function makeNeutralTexture(texture: Texture): CanvasTexture | Texture {
  const image = texture.image as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number } & CanvasImageSource;
  const width = image.naturalWidth ?? image.width ?? 0;
  const height = image.naturalHeight ?? image.height ?? 0;
  if (!width || !height) return texture;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return texture;

  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const luminance = Math.round(
      pixels.data[index] * 0.2126 + pixels.data[index + 1] * 0.7152 + pixels.data[index + 2] * 0.0722,
    );
    pixels.data[index] = luminance;
    pixels.data[index + 1] = luminance;
    pixels.data[index + 2] = luminance;
  }
  context.putImageData(pixels, 0, 0);

  const neutralTexture = new CanvasTexture(canvas);
  neutralTexture.copy(texture);
  neutralTexture.image = canvas;
  neutralTexture.needsUpdate = true;
  return neutralTexture;
}

export function SneakerModel({ colors }: SneakerModelProps) {
  const { scene } = useGLTF('/models/running-shoe.glb');

  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const recolorableNames = new Set(Object.values(materialGroups).flatMap((names) => [...names]));
      const cloneMaterial = (source: MeshStandardMaterial) => {
        const material = source.clone();
        if (material.map && recolorableNames.has(material.name)) {
          material.map = makeNeutralTexture(material.map);
        }
        return material;
      };
      object.material = Array.isArray(object.material)
        ? object.material.map((material) => cloneMaterial(material as MeshStandardMaterial))
        : cloneMaterial(object.material as MeshStandardMaterial);
    });

    const otherShoe = clone.getObjectByName('Left_Shoe');
    if (otherShoe) otherShoe.visible = false;
    const selectedShoe = clone.getObjectByName('Right_Shoe');
    if (selectedShoe) selectedShoe.position.x = 0;

    return clone;
  }, [scene]);

  useEffect(() => {
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        const standardMaterial = material as MeshStandardMaterial;
        for (const [part, names] of Object.entries(materialGroups) as [keyof PartColors, ReadonlySet<string>][]) {
          if (names.has(standardMaterial.name)) {
            standardMaterial.color.set(colors[part]);
            standardMaterial.needsUpdate = true;
            break;
          }
        }
      }
    });
  }, [colors, model]);

  return <primitive object={model} scale={1000} />;
}

useGLTF.preload('/models/running-shoe.glb');

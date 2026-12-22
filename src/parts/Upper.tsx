import { useMemo } from 'react';
import { Shape } from 'three';

type UpperProps = { color: string };

export function Upper({ color }: UpperProps) {
  const silhouette = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-128, 28);
    shape.lineTo(-126, 67);
    shape.bezierCurveTo(-125, 91, -112, 101, -98, 96);
    shape.bezierCurveTo(-78, 89, -76, 72, -58, 65);
    shape.bezierCurveTo(-35, 57, -14, 57, 8, 53);
    shape.bezierCurveTo(47, 48, 83, 49, 112, 39);
    shape.bezierCurveTo(128, 34, 134, 29, 128, 25);
    shape.lineTo(-112, 25);
    shape.bezierCurveTo(-121, 25, -127, 26, -128, 28);
    shape.closePath();
    return shape;
  }, []);

  return (
    <mesh position={[45, 0, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow>
      <extrudeGeometry args={[silhouette, { depth: 90, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 3, bevelThickness: 3, curveSegments: 12 }]} />
      <meshStandardMaterial color={color} roughness={0.76} metalness={0.01} />
    </mesh>
  );
}

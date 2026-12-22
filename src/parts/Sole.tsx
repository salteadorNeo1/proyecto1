import { useMemo } from 'react';
import { Shape } from 'three';

type SoleProps = { color: string };

export function Sole({ color }: SoleProps) {
  const outline = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-28, -132);
    shape.bezierCurveTo(-41, -128, -48, -111, -47, -91);
    shape.lineTo(-43, 61);
    shape.bezierCurveTo(-42, 97, -35, 121, -17, 132);
    shape.bezierCurveTo(-7, 138, 12, 138, 22, 132);
    shape.bezierCurveTo(39, 121, 45, 97, 44, 63);
    shape.lineTo(42, -89);
    shape.bezierCurveTo(42, -113, 34, -128, 22, -132);
    shape.bezierCurveTo(8, -138, -14, -138, -28, -132);
    shape.closePath();
    return shape;
  }, []);

  return (
    <mesh position={[0, 29, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
      <extrudeGeometry args={[outline, { depth: 28, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 4, bevelThickness: 3, curveSegments: 16 }]} />
      <meshStandardMaterial color={color} roughness={0.55} metalness={0} />
    </mesh>
  );
}

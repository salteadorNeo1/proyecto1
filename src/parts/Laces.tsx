import { RoundedBox } from '@react-three/drei';

type LacesProps = { color: string };

export function Laces({ color }: LacesProps) {
  const rows = [-39, -20, -1, 18, 37];

  return (
    <group>
      <RoundedBox position={[0, 75, -52]} rotation={[0.08, 0, 0]} args={[48, 17, 54]} radius={7} smoothness={4} castShadow>
        <meshStandardMaterial color={color} roughness={0.82} />
      </RoundedBox>
      {rows.map((z, index) => (
        <group key={z} position={[0, 73 - index * 2.2, z]} rotation={[0, 0, index % 2 === 0 ? 0.035 : -0.035]}>
          <RoundedBox args={[55, 3.2, 7]} radius={1.5} smoothness={3} castShadow>
            <meshStandardMaterial color={color} roughness={0.74} />
          </RoundedBox>
          <mesh position={[0, 2.1, 0]}>
            <boxGeometry args={[13, 1.5, 3]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

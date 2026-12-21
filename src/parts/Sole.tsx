export function Sole() {
  return (
    <mesh position={[0, 15, 0]} castShadow receiveShadow>
      <boxGeometry args={[112, 30, 270]} />
      <meshStandardMaterial color="#f8f7f3" roughness={0.64} />
    </mesh>
  );
}

export function Laces() {
  return (
    <mesh position={[0, 101, 15]} castShadow>
      <boxGeometry args={[62, 4, 76]} />
      <meshStandardMaterial color="#eee9df" roughness={0.8} />
    </mesh>
  );
}

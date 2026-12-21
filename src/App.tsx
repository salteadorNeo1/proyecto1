import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Sole } from './parts/Sole';
import { Upper } from './parts/Upper';

export default function App() {
  return (
    <main
      style={{
        width: '100vw',
        height: '100vh',
        background: '#f4f1eb',
        color: '#26231f',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      <header style={{ position: 'absolute', zIndex: 1, padding: '1.5rem 2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem' }}>CustomSneakers</h1>
        <p style={{ margin: '0.25rem 0', fontSize: '0.85rem' }}>
          Configurador 3D · medidas en milímetros
        </p>
      </header>
      <Canvas camera={{ position: [180, 190, 360], fov: 40 }}>
        <color attach="background" args={['#f4f1eb']} />
        <ambientLight intensity={1.7} />
        <directionalLight position={[180, 260, 120]} intensity={2.2} castShadow />
        <group>
          <Sole />
          <Upper />
        </group>
        <OrbitControls target={[0, 55, 0]} />
      </Canvas>
    </main>
  );
}
